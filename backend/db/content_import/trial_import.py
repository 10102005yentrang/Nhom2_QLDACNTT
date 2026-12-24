"""Import a real staging pair into the marked trial database, then publish it there.

Only for local try-outs of content that has no approval yet. Every guard below must hold, in this
order, before anything is written: action flag, IMPORT_TRIAL_DB=YES, database name, host, marker row.
Nothing here changes verification_status or license_status.
"""
import argparse
import copy
import hashlib
import json
import os
import re
import sys
from pathlib import Path

from import_content import Invalid, compile_pair, open_db, read_pair, require, run_locked, strict_pairs, write_plan

TRIAL_DB = 'english6_trial'
LOCAL_HOSTS = {'127.0.0.1', 'localhost', '::1'}
STACK_HOST = 'db'  # Compose service name; accepted only inside a container.
# Written by scripts/create-trial-db.sh. It contains the server UUID, so a dump restored on
# another server is no longer accepted as a trial database.
MARKER_FILE = 'trial-database-marker'
MARKER_SQL = f"SHA2(CONCAT('{TRIAL_DB}:', @@server_uuid), 256)"


def in_container():
    return Path('/.dockerenv').exists()


def check_environment():
    """Guards that need no connection."""
    require(os.environ.get('IMPORT_TRIAL_DB') == 'YES', 'trial database acknowledgement required (IMPORT_TRIAL_DB=YES)')
    require(os.environ.get('DB_NAME') == TRIAL_DB, f'only database {TRIAL_DB} is allowed')
    host = os.environ.get('DB_HOST')
    require(host in LOCAL_HOSTS or (host == STACK_HOST and in_container()), 'only a local database host is allowed')


def open_trial_db():
    check_environment()
    conn = open_db()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute('SELECT DATABASE() AS name')
        require(cur.fetchone()['name'] == TRIAL_DB, f'only database {TRIAL_DB} is allowed')
        cur.execute(f'SELECT COUNT(*) AS n FROM content_import_log WHERE file_name = %s AND checksum = {MARKER_SQL}', (MARKER_FILE,))
        require(cur.fetchone()['n'] > 0, 'database is not marked as a trial database; create it with scripts/create-trial-db.sh')
        cur.close()
        conn.rollback()
    except Exception:
        conn.close()
        raise
    return conn


MEDIA_FILE = {'AUDIO': r'\.mp3', 'IMAGE': r'\.(png|jpg|webp)'}


def read_trial_media(content, folder):
    """Rows for the unapproved files listed in FOLDER/manifest.json: {media_code: {file, sha256, duration_sec}}.

    The files are served by the local backend (TRIAL_MEDIA_DIR), never uploaded. license_status stays
    PENDING, so these rows are not approved media. No manifest means no trial media; entries of
    other Units are skipped.
    """
    root = Path(folder) if folder else None
    if root is None or not (root / 'manifest.json').is_file():
        return {}
    manifest = json.loads((root / 'manifest.json').read_bytes(), object_pairs_hook=strict_pairs)
    resources = {r['media_code']: r for r in content['resources']}
    rows = {}
    unit = content['unit']['code'] + '-'
    for code, item in manifest.items():
        if code not in resources and not code.startswith(unit):
            continue  # one folder can hold the media of several Units
        require(code in resources, 'trial media has an unknown media code')
        kind = resources[code]['media_type']
        name, seconds = item.get('file'), item.get('duration_sec')
        require(isinstance(name, str) and re.fullmatch(re.escape(code) + MEDIA_FILE[kind], name), 'invalid trial media file name')
        require((root / name).is_file() and hashlib.sha256((root / name).read_bytes()).hexdigest() == item.get('sha256'), 'trial media file missing or changed')
        audio_ok = isinstance(seconds, (int, float)) and not isinstance(seconds, bool) and seconds > 0
        require(audio_ok if kind == 'AUDIO' else seconds is None, 'invalid trial media duration')
        if resources[code]['status'] != 'READY':
            rows[code] = {**resources[code], 'url': f'/api/trial-media/{name}', 'public_id': f'trial/{code}', 'duration_sec': seconds}
    return rows


def trial_plan(plan):
    """Plan without references to media that has no file yet. Returns (plan, dropped image blocks)."""
    plan = copy.deepcopy(plan)
    ready = {m['media_code'] for m in plan['media']}
    dropped = 0
    require(plan['unit']['is_published'] is False, 'unit must not be published')
    for item in plan['activities']:
        content = item['row']['content_json']
        require(content['published'] is False and content['verification_status'] == 'PENDING', 'activity must be unpublished and PENDING')
        kept = [b for b in content['blocks'] if b.get('media_ref') is None or b['media_ref'] in ready]
        dropped += len(content['blocks']) - len(kept)
        content['blocks'] = kept
    for question in plan['questions']:
        options = question['options_json']
        if options.get('pending_media_code') not in ready:
            options.pop('pending_media_code', None)
    return plan, dropped


def held_activities(plan):
    """{activity code: reasons} for activities that must stay unpublished."""
    held = {code: {'missing_media': media} for code, media in plan['required_blocked'].items()}
    refs = {a['row']['code']: [b['activity_code'] for b in a['row']['content_json']['blocks'] if b.get('type') == 'CONTEXT_REF']
            for a in plan['activities']}
    # A held activity can hold others that show its text, so repeat until nothing changes.
    changed = True
    while changed:
        changed = False
        for code, targets in refs.items():
            blocked = sorted({t for t in targets if t in held})
            if blocked and held.get(code, {}).get('context_ref') != blocked:
                held.setdefault(code, {})['context_ref'] = blocked
                changed = True
    return held


UNIT_LEARNER_ROWS = '''
SELECT (SELECT COUNT(*) FROM attempt t JOIN activity a USING (activity_id) JOIN lesson l USING (lesson_id) WHERE l.unit_id = u.unit_id)
     + (SELECT COUNT(*) FROM self_assessment s JOIN activity a USING (activity_id) JOIN lesson l USING (lesson_id) WHERE l.unit_id = u.unit_id)
     + (SELECT COUNT(*) FROM lesson_progress p JOIN lesson l USING (lesson_id) WHERE l.unit_id = u.unit_id)
     + (SELECT COUNT(*) FROM student_can_do d JOIN can_do_item c USING (can_do_id) WHERE c.unit_id = u.unit_id) AS n
  FROM unit u WHERE u.code = %s'''
UNIT_ROWS = '''
SELECT (SELECT COUNT(*) FROM lesson l WHERE l.unit_id = u.unit_id) AS lessons,
       (SELECT COUNT(*) FROM activity a JOIN lesson l USING (lesson_id) WHERE l.unit_id = u.unit_id) AS activities,
       (SELECT COUNT(*) FROM question q JOIN activity a USING (activity_id) JOIN lesson l USING (lesson_id) WHERE l.unit_id = u.unit_id) AS questions,
       (SELECT COUNT(*) FROM vocabulary v WHERE v.unit_id = u.unit_id) AS vocabulary,
       (SELECT COUNT(*) FROM can_do_item c WHERE c.unit_id = u.unit_id) AS can_do
  FROM unit u WHERE u.code = %s'''


def write_unit(cur, plan):
    """write_plan, plus: the Unit holds nothing else, and a Unit in use by students is not extended."""
    changes = write_plan(cur, plan, ignore_publication=True)
    unit = plan['unit']['code']
    if any(name.endswith('_inserted') for name in changes):
        cur.execute(UNIT_LEARNER_ROWS, (unit,))
        require(cur.fetchone()['n'] == 0, 'students already use this Unit; recreate the trial database')
    cur.execute(UNIT_ROWS, (unit,))
    wanted = {name: len(plan[name]) for name in ('lessons', 'activities', 'questions', 'vocabulary', 'can_do')}
    require(cur.fetchone() == wanted, 'Unit has rows that are not in this pair; recreate the trial database')
    return changes


def apply_trial(plan, digest):
    trial, dropped = trial_plan(plan)
    changes = run_locked(open_trial_db(), digest, f"trial-import:{plan['unit']['code']}", lambda cur: write_unit(cur, trial))
    return {'changes': changes, 'dropped_image_blocks': dropped}


def publish_trial(plan, digest):
    """Publish exactly what was imported from this pair, except the held activities."""
    trial, _ = trial_plan(plan)
    held = held_activities(plan)
    codes = [a['row']['code'] for a in plan['activities']]
    require(set(codes) - set(held), 'no activity can be published')

    def work(cur):
        changes = write_unit(cur, trial)
        require(not any(name.endswith('_inserted') for name in changes), 'pair is not imported yet; run --apply-trial first')
        for code in codes:
            cur.execute("UPDATE activity SET content_json = JSON_SET(content_json, '$.published', CAST(%s AS JSON)) WHERE code = %s",
                        ('false' if code in held else 'true', code))
        cur.execute('UPDATE unit SET is_published = TRUE WHERE code = %s', (plan['unit']['code'],))

    run_locked(open_trial_db(), digest, f"trial-publish:{plan['unit']['code']}", work)
    return publication_report(plan)


def publication_report(plan):
    held = held_activities(plan)
    open_lessons = {a['row']['lesson_code'] for a in plan['activities'] if a['row']['code'] not in held}
    return {
        'publishable_activities': len(plan['activities']) - len(held),
        'held_activities': [{'code': a['row']['code'], **held[a['row']['code']]} for a in plan['activities'] if a['row']['code'] in held],
        'lessons_without_activity': [x['code'] for x in plan['lessons'] if x['code'] not in open_lessons],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('content')
    parser.add_argument('server_only')
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--apply-trial', action='store_true', help='import the pair, unpublished')
    action.add_argument('--publish-trial', action='store_true', help='publish a pair that is already imported')
    parser.add_argument('--resource-review')
    parser.add_argument('--media-root')
    parser.add_argument('--trial-media', help='folder with manifest.json and unapproved local files')
    args = parser.parse_args()
    try:
        content, private, digest = read_pair(args.content, args.server_only)
        review = json.loads(Path(args.resource_review).read_bytes(), object_pairs_hook=strict_pairs) if args.resource_review else None
        plan = compile_pair(content, private, review, args.media_root, read_trial_media(content, args.trial_media))
        report = {'status': 'PASS_DRY_RUN', 'unit': plan['unit']['code'], 'checksum': digest, 'unapproved_media': sum(m['license_status'] != 'APPROVED' for m in plan['media'])}
        if args.apply_trial:
            report.update(status='PASS_TRIAL_IMPORT', **apply_trial(plan, digest))
        elif args.publish_trial:
            report.update(status='PASS_TRIAL_PUBLISH', **publish_trial(plan, digest))
        else:
            report.update(publication_report(plan))
        print(json.dumps(report))
        return 0
    except Exception as e:
        # Invalid messages are static. Database errors can quote content, so print only type and number.
        errno = getattr(e, 'errno', None)
        reason = str(e) if isinstance(e, Invalid) else type(e).__name__ + (f' {errno}' if isinstance(errno, int) else '')
        print('TRIAL_REJECTED: ' + reason, file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
