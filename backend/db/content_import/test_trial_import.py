"""trial_import: chặn sai database, giữ bài thiếu media, nhập, xuất bản, hoàn tác. Dữ liệu tự viết.

Phần cần MySQL chạy khi có đủ RUN_MYSQL_TRIAL_TEST=1, IMPORT_DISPOSABLE_DB=YES và DB_HOST, DB_PORT,
DB_USER, DB_PASSWORD trỏ tới MySQL dùng một lần đã có database english6_trial (nạp từ schema.sql).
Test xóa dữ liệu trong english6_trial, nên từ chối chạy nếu thấy Unit không phải DEV-.
"""
import contextlib, copy, hashlib, io, json, os, tempfile, unittest
from pathlib import Path
from unittest import mock

import trial_import
from import_content import Invalid, compile_pair, open_db
from test_import_content import image_fixture

LESSON = 'DEV-TEST-GS'
A01, A02, A03, A04, A05 = (f'{LESSON}-A{n:02}' for n in range(1, 6))
SECRET = 'zebra-dap-an-bi-mat'  # đáp án của câu 2; không được xuất hiện trong thông báo nào
TRIAL_ENV = {'IMPORT_TRIAL_DB': 'YES', 'DB_NAME': 'english6_trial', 'DB_HOST': '127.0.0.1'}


def trial_pair():
    """Năm hoạt động: A01 thiếu hình bắt buộc; A03 dẫn A02, A02 dẫn A01 nên cũng bị giữ;
    A04 có hình minh họa không bắt buộc chưa duyệt; A05 dẫn A04. Chỉ A04, A05 xuất bản được."""
    content, private = image_fixture()
    text = {'type': 'TEXT', 'text': 'Synthetic text'}
    activities = {a['row']['code']: a for a in content['activities']}
    for n, code in ((4, A04), (5, A05)):
        extra = copy.deepcopy(activities[A03])
        extra['row'].update(code=code, sort_order=n)
        content['activities'].append(extra)
        activities[code] = extra
    blocks = {
        A02: [{'type': 'CONTEXT_REF', 'activity_code': A01}],
        A03: [text, {'type': 'CONTEXT_REF', 'activity_code': A02}],
        A04: [text, {'type': 'IMAGE', 'media_ref': 'DEV-IMG02', 'caption': 'Synthetic picture'}],
        A05: [{'type': 'CONTEXT_REF', 'activity_code': A04}],
    }
    for code, value in blocks.items():
        activities[code]['row']['content_json']['blocks'] = copy.deepcopy(value)
    content['resources'].append(dict(content['resources'][0], media_code='DEV-IMG02'))
    private['media_internal'].append(dict(private['media_internal'][0], media_code='DEV-IMG02'))
    activities[A04]['media_manifest'] = [dict(media_code='DEV-IMG02', required=False, visibility='BEFORE_SUBMIT', role='ILLUSTRATION')]
    private['answers'][1].update(source_value=SECRET, accepted_value=SECRET)
    return content, private


def trial_fixture_plan():
    return compile_pair(*trial_pair())


def run_main(pair, *args, **env):
    """Chạy như dòng lệnh. Trả (mã thoát, stdout, stderr)."""
    out, err = io.StringIO(), io.StringIO()
    with tempfile.TemporaryDirectory() as folder:
        paths = [Path(folder) / name for name in ('content.json', 'server_only.json')]
        for path, value in zip(paths, pair):
            path.write_text(json.dumps(value, ensure_ascii=False), encoding='utf-8')
        with mock.patch.dict(os.environ, env), mock.patch('sys.argv', ['trial_import.py', *map(str, paths), *args]):
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                code = trial_import.main()
    return code, out.getvalue(), err.getvalue()


class FakeConnection:
    """Kết nối giả cho open_trial_db: database đang mở và số dòng marker."""
    def __init__(self, name='english6_trial', markers=1):
        self.rows, self.sql = [{'name': name}, {'n': markers}], []
    def cursor(self, **_): return self
    def execute(self, sql, params=()): self.sql.append(sql)
    def fetchone(self): return self.rows.pop(0)
    def rollback(self): pass
    def close(self): pass


class TestTrialGuards(unittest.TestCase):
    def check(self, message, in_container=False, **changes):
        env = {**TRIAL_ENV, **changes}
        opened = mock.Mock(side_effect=AssertionError('không được mở kết nối'))
        with mock.patch.dict(os.environ, {k: v for k, v in env.items() if v is not None}):
            for key, value in env.items():
                if value is None: os.environ.pop(key, None)
            with mock.patch.object(trial_import, 'open_db', opened), mock.patch.object(trial_import, 'in_container', return_value=in_container):
                with self.assertRaises(Invalid) as caught: trial_import.open_trial_db()
        self.assertIn(message, str(caught.exception))

    def test_acknowledgement_first(self):
        for value in (None, '', 'yes', '1', 'YES '):
            with self.subTest(value=value): self.check('acknowledgement', IMPORT_TRIAL_DB=value, DB_NAME='english6', DB_HOST='example.invalid')

    def test_database_name_before_host(self):
        for value in (None, 'english6', 'english6_trial2', 'ENGLISH6_TRIAL', 'english6_test_x'):
            with self.subTest(value=value): self.check('only database english6_trial', DB_NAME=value, DB_HOST='example.invalid')

    def test_host(self):
        for value in (None, '', 'example.invalid', '10.0.0.5', '127.0.0.1.example.invalid', 'localhost.example.invalid', 'mysql'):
            for inside in (False, True):
                with self.subTest(value=value, inside=inside): self.check('local database host', in_container=inside, DB_HOST=value)

    def test_compose_host_only_inside_container(self):
        self.check('local database host', DB_HOST='db')
        with mock.patch.dict(os.environ, {**TRIAL_ENV, 'DB_HOST': 'db'}), mock.patch.object(trial_import, 'in_container', return_value=True):
            trial_import.check_environment()

    def test_connected_database_and_marker(self):
        for fake, message in ((FakeConnection(name='english6'), 'only database'), (FakeConnection(name=None), 'only database'), (FakeConnection(markers=0), 'not marked')):
            with self.subTest(message=message), mock.patch.dict(os.environ, TRIAL_ENV), mock.patch.object(trial_import, 'open_db', return_value=fake):
                with mock.patch.object(fake, 'close') as close, self.assertRaises(Invalid) as caught: trial_import.open_trial_db()
                self.assertIn(message, str(caught.exception))
                close.assert_called_once()
                self.assertFalse([sql for sql in fake.sql if not sql.startswith('SELECT')], 'chưa qua đủ lớp chặn thì không được ghi')

    def test_actions_are_exclusive_and_default_is_dry_run(self):
        with mock.patch.object(trial_import, 'open_db', side_effect=AssertionError('không được mở kết nối')):
            code, out, err = run_main(trial_pair())
            self.assertEqual((code, err, json.loads(out)['status']), (0, '', 'PASS_DRY_RUN'))
            with self.assertRaises(SystemExit): run_main(trial_pair(), '--apply-trial', '--publish-trial')


class TestTrialPlan(unittest.TestCase):
    def test_drops_only_images_that_are_not_ready(self):
        plan = trial_fixture_plan()
        original = copy.deepcopy(plan)
        trial, dropped = trial_import.trial_plan(plan)
        self.assertEqual(plan, original, 'không được sửa plan gốc')
        self.assertEqual(dropped, 1)
        blocks = {a['row']['code']: a['row']['content_json']['blocks'] for a in trial['activities']}
        self.assertEqual(blocks[A04], [{'type': 'TEXT', 'text': 'Synthetic text'}])
        for item in plan['activities']:
            if item['row']['code'] != A04: self.assertEqual(blocks[item['row']['code']], item['row']['content_json']['blocks'])
        self.assertFalse([q for q in trial['questions'] if 'pending_media_code' in q['options_json']])

    def test_keeps_ready_media(self):
        plan = trial_fixture_plan()
        plan['media'] = [{'media_code': 'DEV-IMG01'}, {'media_code': 'DEV-IMG02'}]
        trial, dropped = trial_import.trial_plan(plan)
        self.assertEqual((dropped, trial), (0, plan))

    def test_only_unpublished_pending_content(self):
        changes = [
            lambda p: p['unit'].update(is_published=True),
            lambda p: p['activities'][2]['row']['content_json'].update(published=True),
            lambda p: p['activities'][2]['row']['content_json'].update(verification_status='VERIFIED'),
        ]
        for change in changes:
            plan = trial_fixture_plan()
            change(plan)
            self.assertRaises(Invalid, trial_import.trial_plan, plan)

    def test_held_activities_follow_references(self):
        plan = trial_fixture_plan()
        expected = {A01: {'missing_media': ['DEV-IMG01']}, A02: {'context_ref': [A01]}, A03: {'context_ref': [A02]}}
        self.assertEqual(trial_import.held_activities(plan), expected)
        plan['activities'].reverse()  # kết quả không phụ thuộc thứ tự
        self.assertEqual(trial_import.held_activities(plan), expected)
        self.assertEqual(plan['required_blocked'], {A01: ['DEV-IMG01']}, 'không được sửa plan gốc')

    def test_reference_loop_ends(self):
        plan = trial_fixture_plan()
        blocks = {a['row']['code']: a['row']['content_json']['blocks'] for a in plan['activities']}
        blocks[A04].append({'type': 'CONTEXT_REF', 'activity_code': A05})
        self.assertNotIn(A04, trial_import.held_activities(plan))
        blocks[A05].append({'type': 'CONTEXT_REF', 'activity_code': A03})
        held = trial_import.held_activities(plan)
        self.assertEqual((held[A04], held[A05]), ({'context_ref': [A05]}, {'context_ref': [A03, A04]}))

    def test_dry_run_report(self):
        report = json.loads(run_main(trial_pair())[1])
        self.assertEqual((report['publishable_activities'], [x['code'] for x in report['held_activities']], report['lessons_without_activity']), (2, [A01, A02, A03], []))

    def test_nothing_to_publish(self):
        plan = compile_pair(*image_fixture())
        plan['required_blocked'] = {a['row']['code']: ['DEV-IMG01'] for a in plan['activities']}
        with mock.patch.object(trial_import, 'open_db', side_effect=AssertionError('không được mở kết nối')):
            with self.assertRaisesRegex(Invalid, 'no activity can be published'): trial_import.publish_trial(plan, '0' * 64)


class TestTrialMedia(unittest.TestCase):
    """Hình, audio chưa duyệt lấy từ thư mục riêng."""
    def plan(self, change=lambda item: None, name='DEV-IMG01.png', only=('DEV-IMG01', 'DEV-IMG02')):
        content, private = trial_pair()
        with tempfile.TemporaryDirectory() as folder:
            manifest = {}
            for r in content['resources']:
                if r['media_code'] in only:
                    file = r['media_code'] + '.png'
                    Path(folder, file).write_bytes(b'synthetic')
                    manifest[r['media_code']] = {'file': file, 'sha256': hashlib.sha256(b'synthetic').hexdigest(), 'duration_sec': None}
            change(manifest)
            Path(folder, 'manifest.json').write_text(json.dumps(manifest), encoding='utf-8')
            return compile_pair(content, private, trial_media=trial_import.read_trial_media(content, folder))

    def test_opens_held_activities_without_approving_media(self):
        plan = self.plan()
        self.assertEqual(trial_import.held_activities(plan), {})
        self.assertFalse(plan['fixture_eligible'])
        for m in plan['media']:
            self.assertEqual((m['license_status'], m['url'], m['public_id']),
                             ('PENDING', f"/api/trial-media/{m['media_code']}.png", f"trial/{m['media_code']}"))

    def test_only_the_files_present(self):
        plan = self.plan(only=('DEV-IMG02',))
        self.assertIn(A01, trial_import.held_activities(plan))
        self.assertEqual([m['media_code'] for m in plan['media']], ['DEV-IMG02'])

    def test_no_folder_or_manifest(self):
        with tempfile.TemporaryDirectory() as folder:
            for value in (None, folder, folder + '/none'):
                self.assertEqual(trial_import.read_trial_media(trial_pair()[0], value), {})

    def test_bad_manifest(self):
        def edit(**values): return lambda m: m['DEV-IMG01'].update(values)
        for change in (edit(sha256='0' * 64), edit(file='../DEV-IMG01.png'), edit(file='DEV-IMG02.png'), edit(file='DEV-IMG01.svg'),
                       edit(duration_sec=3), lambda m: m.update({'DEV-TEST-IMG09': m['DEV-IMG01']})):
            with self.assertRaises(Invalid):
                self.plan(change)


class TestTrialMessages(unittest.TestCase):
    def rejected(self, pair, *args, **env):
        code, out, err = run_main(pair, *args, **env)
        self.assertEqual((code, out), (1, ''))
        self.assertTrue(err.startswith('TRIAL_REJECTED: ') and err.count('\n') == 1, err)
        self.assertNotIn(SECRET, err)
        return err

    def test_database_error_shows_only_type_and_number(self):
        class DatabaseError(Exception): errno = 1062
        error = DatabaseError(f"Duplicate entry '{SECRET}' for user pass-that")
        with mock.patch.object(trial_import, 'open_db', side_effect=error):
            self.assertEqual(self.rejected(trial_pair(), '--apply-trial', **TRIAL_ENV), 'TRIAL_REJECTED: DatabaseError 1062\n')

    def test_bad_pair_does_not_quote_content(self):
        content, private = trial_pair()
        private['answers'][1]['source_value'] = SECRET * 20  # quá dài
        self.rejected((content, private))
        content, private = trial_pair()
        content['questions'][1]['row']['prompt'] = {'accepted_value': SECRET}
        self.rejected((content, private))


TABLES = ('unit', 'lesson', 'activity', 'question', 'answer_key', 'media_asset', 'vocabulary', 'can_do_item')
LEARNER_TABLES = ('attempt_answer', 'attempt', 'self_assessment', 'student_can_do', 'lesson_progress', 'student')


@unittest.skipUnless(os.environ.get('RUN_MYSQL_TRIAL_TEST') == '1' and os.environ.get('IMPORT_DISPOSABLE_DB') == 'YES', 'requires disposable MySQL with database english6_trial')
class TestTrialMySQL(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        env = mock.patch.dict(os.environ, {'IMPORT_TRIAL_DB': 'YES', 'DB_NAME': 'english6_trial'})
        env.start()
        cls.addClassCleanup(env.stop)
        if cls.query("SELECT COUNT(*) AS n FROM unit WHERE code NOT LIKE 'DEV-%'")[0]['n']:
            raise AssertionError('english6_trial có Unit thật; test này chỉ chạy trên MySQL dùng một lần')

    @staticmethod
    def query(*statements):
        """Chạy các câu lệnh trong một transaction, trả kết quả câu cuối."""
        conn = open_db()
        try:
            cur = conn.cursor(dictionary=True)
            rows = []
            for sql in statements:
                cur.execute(sql)
                rows = cur.fetchall() if cur.with_rows else []
            conn.commit()
            return rows
        finally:
            conn.close()

    def setUp(self):
        self.query(*[f'DELETE FROM {table}' for table in (*LEARNER_TABLES, 'answer_key', 'question', 'activity', 'vocabulary', 'can_do_item', 'media_asset', 'lesson', 'unit', 'content_import_log')],
                   f"INSERT INTO content_import_log (file_name, checksum, status) SELECT '{trial_import.MARKER_FILE}', {trial_import.MARKER_SQL}, 'OK'")

    def snapshot(self, tables=TABLES):
        return {table: self.query(f'SELECT * FROM {table} ORDER BY 1') for table in tables}

    def log(self):
        return [(x['file_name'], x['status']) for x in self.query(f"SELECT * FROM content_import_log WHERE file_name <> '{trial_import.MARKER_FILE}' ORDER BY import_id")]

    def published(self):
        rows = self.query("SELECT code, content_json FROM activity ORDER BY code")
        return [x['code'] for x in rows if json.loads(x['content_json'])['published'] is True]

    def ok(self, pair, *args):
        code, out, err = run_main(pair, *args)
        self.assertEqual((code, err), (0, ''))
        self.assertNotIn(SECRET, out)
        return json.loads(out)

    def rejected(self, pair, *args, message, **env):
        """Bị từ chối với đúng thông báo, và không đổi dòng học liệu hay bài làm nào."""
        before = self.snapshot(TABLES + LEARNER_TABLES)
        code, out, err = run_main(pair, *args, **env)
        self.assertEqual((code, out), (1, ''))
        self.assertIn(message, err)
        self.assertNotIn(SECRET, err)
        self.assertEqual(self.snapshot(TABLES + LEARNER_TABLES), before)
        return err

    def test_import_then_import_again(self):
        report = self.ok(trial_pair(), '--apply-trial')
        self.assertEqual((report['status'], report['dropped_image_blocks']), ('PASS_TRIAL_IMPORT', 1))
        self.assertEqual(report['changes'], dict(unit_inserted=1, lesson_inserted=1, activity_inserted=5, question_inserted=4, answer_key_inserted=4, vocabulary_inserted=1, can_do_item_inserted=1))
        rows = self.snapshot()
        self.assertEqual([len(rows[table]) for table in TABLES], [1, 1, 5, 4, 4, 0, 1, 1])
        self.assertEqual((rows['unit'][0]['is_published'], self.published()), (0, []))
        for item in rows['activity']:
            content = json.loads(item['content_json'])
            self.assertEqual(content['verification_status'], 'PENDING')
            self.assertFalse([b for b in content['blocks'] if b['type'] == 'IMAGE'])
        self.assertFalse([q for q in rows['question'] if 'pending_media_code' in json.loads(q['options_json'])])
        again = self.ok(trial_pair(), '--apply-trial')
        self.assertFalse([name for name in again['changes'] if name.endswith('_inserted')])
        self.assertEqual(self.snapshot(), rows)
        self.assertEqual(self.log(), [('trial-import:DEV-TEST', 'OK')] * 2)

    def test_publish_needs_import_first(self):
        self.rejected(trial_pair(), '--publish-trial', message='not imported yet')
        self.assertEqual(self.query('SELECT COUNT(*) AS n FROM unit')[0]['n'], 0)
        self.assertEqual(self.log(), [('trial-publish:DEV-TEST', 'ERROR')])

    def test_publish_only_what_can_be_done(self):
        self.ok(trial_pair(), '--apply-trial')
        before = self.snapshot()
        report = self.ok(trial_pair(), '--publish-trial')
        self.assertEqual((report['status'], report['publishable_activities'], [x['code'] for x in report['held_activities']]), ('PASS_TRIAL_PUBLISH', 2, [A01, A02, A03]))
        after = self.snapshot()
        self.assertEqual((after['unit'][0]['is_published'], self.published()), (1, [A04, A05]))
        for old, new in zip(before['activity'], after['activity']):
            unpublished = {**json.loads(new['content_json']), 'published': False}
            self.assertEqual(unpublished, json.loads(old['content_json']), 'chỉ được đổi published')
        # Xuất bản lại và nhập lại sau khi xuất bản đều không đổi gì.
        self.ok(trial_pair(), '--publish-trial')
        self.assertFalse([name for name in self.ok(trial_pair(), '--apply-trial')['changes'] if name.endswith('_inserted')])
        self.assertEqual(self.snapshot(), after)

    def test_conflict_changes_nothing(self):
        self.ok(trial_pair(), '--apply-trial')
        def answer(c, p): p['answers'][1].update(source_value='khac', accepted_value='khac')
        cases = [
            ('content conflict in unit', lambda c, p: c['unit'].update(title='Other title')),
            ('content conflict in activity', lambda c, p: c['activities'][3]['row'].update(instruction='Other text')),
            ('content conflict in question', lambda c, p: c['questions'][0]['row'].update(prompt='Other prompt')),
            ('answer set conflict', answer),
            ('content conflict in can_do_item', lambda c, p: c['can_do_items'][0].update(statement='Other goal')),
        ]
        for message, change in cases:
            for action in ('--apply-trial', '--publish-trial'):
                with self.subTest(message=message, action=action):
                    pair = trial_pair()
                    change(*pair)
                    self.rejected(pair, action, message=message)

    def test_late_failure_rolls_everything_back(self):
        # Xung đột ở bước ghi cuối cùng, sau khi đã thêm hoạt động và từ mới trong cùng transaction.
        self.ok(trial_pair(), '--apply-trial')
        content, private = trial_pair()
        extra = copy.deepcopy(content['activities'][4])
        extra['row'].update(code=f'{LESSON}-A06', sort_order=6)
        content['activities'].append(extra)
        content['vocabulary'].append(dict(content['vocabulary'][0], vocab_code='DEV-V2', word='second'))
        content['can_do_items'][0]['statement'] = 'Other goal'
        self.rejected((content, private), '--apply-trial', message='content conflict in can_do_item')
        self.assertEqual(self.log()[-1], ('trial-import:DEV-TEST', 'ERROR'))

    def test_failure_while_publishing_rolls_back(self):
        self.ok(trial_pair(), '--apply-trial')
        class Broken(dict):
            def __contains__(self, code):
                if code == A05: raise RuntimeError(SECRET)
                return super().__contains__(code)
        held = Broken(trial_import.held_activities(trial_fixture_plan()))
        with mock.patch.object(trial_import, 'held_activities', return_value=held):
            self.rejected(trial_pair(), '--publish-trial', message='RuntimeError')
        self.assertEqual(self.published(), [])

    def test_unit_with_other_rows(self):
        self.ok(trial_pair(), '--apply-trial')
        self.query("INSERT INTO vocabulary (unit_id, word, meaning_vi) SELECT unit_id, 'stray', 'Test only' FROM unit")
        for action in ('--apply-trial', '--publish-trial'): self.rejected(trial_pair(), action, message='not in this pair')

    def test_student_data_is_kept_and_blocks_new_rows(self):
        self.ok(trial_pair(), '--apply-trial')
        self.ok(trial_pair(), '--publish-trial')
        content, private = trial_pair()
        content['vocabulary'].append(dict(content['vocabulary'][0], vocab_code='DEV-V2', word='second'))
        student = "INSERT INTO student (username, password_hash, full_name) VALUES ('dev', 'x', 'Dev')"
        learner_rows = {
            'attempt': 'INSERT INTO attempt (student_id, activity_id) SELECT student_id, activity_id FROM student JOIN activity LIMIT 1',
            'self_assessment': 'INSERT INTO self_assessment (student_id, activity_id) SELECT student_id, activity_id FROM student JOIN activity LIMIT 1',
            'lesson_progress': 'INSERT INTO lesson_progress (student_id, lesson_id) SELECT student_id, lesson_id FROM student JOIN lesson LIMIT 1',
            'student_can_do': 'INSERT INTO student_can_do (student_id, can_do_id) SELECT student_id, can_do_id FROM student JOIN can_do_item LIMIT 1',
        }
        for table, sql in learner_rows.items():
            with self.subTest(table=table):
                self.query(*[f'DELETE FROM {name}' for name in LEARNER_TABLES], student, sql)
                before = self.snapshot(TABLES + LEARNER_TABLES)
                for action in ('--apply-trial', '--publish-trial'): self.ok(trial_pair(), action)
                self.assertEqual(self.snapshot(TABLES + LEARNER_TABLES), before, 'chạy lại cùng cặp file phải giữ nguyên bài làm')
                self.rejected((content, private), '--apply-trial', message='students already use this Unit')

    def test_database_without_valid_marker(self):
        for checksum in (None, "SHA2('english6_trial:other-server', 256)"):
            self.query('DELETE FROM content_import_log')
            if checksum: self.query(f"INSERT INTO content_import_log (file_name, checksum, status) SELECT '{trial_import.MARKER_FILE}', {checksum}, 'OK'")
            for action in ('--apply-trial', '--publish-trial'): self.rejected(trial_pair(), action, message='not marked')

    def test_wrong_password_is_not_shown(self):
        err = self.rejected(trial_pair(), '--apply-trial', message='1045', DB_PASSWORD='mat-khau-sai-zebra')
        self.assertNotIn('zebra', err)
        self.assertNotIn(os.environ['DB_USER'], err)


if __name__ == '__main__':
    unittest.main(verbosity=2)
