"""Synthetic fixture and tests; no copyrighted learning content."""
import copy, json, os, sys, unittest
from pathlib import Path
from import_content import compile_pair, encode, Invalid, apply_fixture, canonical, read_pair

def fixture():
    source={'book':'DEV_FIXTURE','volume':1,'page':1,'activity':'synthetic','citation':'DEV_FIXTURE'}
    unit=dict(code='DEV-TEST',volume=1,unit_type='UNIT',number=1,title='Synthetic importer test',sort_order=1,is_published=False)
    lesson=dict(code='DEV-TEST-GS',unit_code=unit['code'],lesson_type='GS',title='Synthetic lesson',page_from=1,page_to=1,sort_order=1)
    content=dict(format_version='2.1.0-staging',dataset_id='dev-fixture-test',status='STAGING_ONLY',source_format='2.0.0',unit=unit,lesson_code_map=[dict(dataset_code=lesson['code'],database_code=lesson['code'],lesson_type='GS')],lessons=[lesson],activities=[],questions=[],resources=[],can_do_items=[dict(can_do_code='DEV-CD1',unit_code=unit['code'],sort_order=1,statement='Synthetic goal',source_ref='DEV_FIXTURE')],vocabulary=[dict(vocab_code='DEV-V1',unit_code=unit['code'],word='fixture',meaning_vi='Test only',part_of_speech='noun',phonetic=None,example=None,audio_code=None,source_ref='DEV_FIXTURE',status='DEV_FIXTURE')],policy={},deferred_auto_activities=[])
    private=dict(format_version=content['format_version'],dataset_id=content['dataset_id'],status='PRIVATE_STAGING_ONLY',answers=[],self_references=[],media_internal=[],sources=[dict(source_ref='DEV_FIXTURE')],open_issues=[],activity_notes=[])
    for j,mode in enumerate(['AUTO','SELF','NONE'],1):
        ac=f'DEV-TEST-GS-A{j:02}';cj=dict(required=True,published=False,verification_status='PENDING',source_ref=source,teacher_source_ref='DEV_FIXTURE',widget='TEST',blocks=[],checklist=[],media_refs=[],completion={})
        if mode=='SELF':cj['self_items']=[dict(code=ac+'-S01',input={'type':'TEXT'},prompt='Test only')]
        row=dict(code=ac,lesson_code=lesson['code'],sort_order=j,skill='VOCAB',grading_mode=mode,activity_type='MCQ' if mode=='AUTO' else 'READ_ONLY' if mode=='NONE' else 'FREE_TEXT',instruction='Synthetic fixture',content_json=cj,audio_id=None,max_score=4 if mode=='AUTO' else None)
        content['activities'].append(dict(row=row,source_activity_type=row['activity_type'],source_lesson_code=lesson['code'],source_review_status='DEV_FIXTURE',media_manifest=[],missing_required_media=[],pending_decisions=[],blockers=[],import_eligible=False))
    ac=content['activities'][0]['row']['code'];choices=[{'id':'A','label':'Alpha'},{'id':'B','label':'Beta'}]
    cases=[('SINGLE_CHOICE','EXACT_ID',{'choices':choices},'A','A','EXACT'),('TEXT','NORMALIZED_TEXT',{'max_length':100},'  CAFÉ  ','  CAFÉ  ','NORMALIZED'),('MULTI_CHOICE','UNORDERED_ID_SET',{'choices':choices,'min_selected':1},['B','A'],None,None),('MULTI_FIELD','NORMALIZED_FIELDS',{'fields':[{'id':'F01'},{'id':'F02'}]}, {'F02':'  B ','F01':'Á'},None,None)]
    for j,(typ,rule,opts,value,old_value,old_match) in enumerate(cases,1):
        ic=f'{ac}-Q{j:02}';inp={'type':typ,**opts};row=dict(code=ic,activity_code=ac,sort_order=j,prompt=f'Synthetic item {j}',points=1,options_json={'input':inp,'source_ref':source,'verification_status':'PENDING'})
        content['questions'].append(dict(row=row,input_type=typ,source_match_rule=rule,target_match_rule=old_match,activity_group_deferred=old_match is None,import_eligible=False))
        private['answers'].append(dict(question_code=ic,source_value=value,source_match_rule=rule,accepted_value=old_value,match_rule=old_match,is_primary=True,source_ref='DEV_FIXTURE',enabled=True,review_status='DEV_FIXTURE',activity_group_deferred=old_match is None,import_eligible=False))
    private['self_references']=[dict(item_code='DEV-TEST-GS-A02-S01',activity_code='DEV-TEST-GS-A02',model='Test only')]
    return content,private

class TestContract(unittest.TestCase):
    def test_four_codecs(self):
        c,p=fixture();plan=compile_pair(c,p);self.assertTrue(plan['fixture_eligible']);self.assertEqual(plan['stats']['questions'],4);self.assertEqual(plan['stats']['self_items'],1)
        values=[v[0] for v in plan['answers'].values()];self.assertEqual([a['accepted_value'] for a in values],['A','café','["A","B"]','{"F01":"á","F02":"b"}']);self.assertEqual([a['match_rule'] for a in values],['EXACT','NORMALIZED','EXACT','EXACT']);self.assertEqual(c['questions'][0]['row']['options_json'].get('grading_codec'),None)
        self.assertEqual(encode('NORMALIZED_TEXT','  CAFE\u0301  ',{'type':'TEXT','max_length':100})[0],'café')
    def test_duplicate_set(self):
        c,p=fixture();p['answers'][2]['source_value']=['A','A'];self.assertRaises(Invalid,compile_pair,c,p)
    def test_missing_field(self):
        c,p=fixture();p['answers'][3]['source_value']={'F01':'A'};self.assertRaises(Invalid,compile_pair,c,p)
    def test_no_key(self):
        c,p=fixture();p['answers'].pop();self.assertRaises(Invalid,compile_pair,c,p)
    def test_wrong_parent(self):
        c,p=fixture();c['questions'][0]['row']['activity_code']='DEV-MISSING';self.assertRaises(Invalid,compile_pair,c,p)
    def test_no_publish(self):
        c,p=fixture();c['unit']['is_published']=True;self.assertRaises(Invalid,compile_pair,c,p)
    def test_no_private(self):
        c,p=fixture();c['activities'][0]['row']['content_json']['accepted_value']='secret';self.assertRaises(Invalid,compile_pair,c,p)
    def test_no_real_apply(self):
        c,p=fixture();c['dataset_id']=p['dataset_id']='real-data';plan=compile_pair(c,p);self.assertFalse(plan['fixture_eligible']);self.assertRaises(Invalid,apply_fixture,plan,'0'*64)
    def test_disabled_variant(self):
        c,p=fixture();v=copy.deepcopy(p['answers'][0]);v.update(enabled=False,is_primary=False,source_value='B',accepted_value='B',review_status='PENDING');p['answers'].append(v);plan=compile_pair(c,p);self.assertEqual(plan['stats']['disabled_answers'],1);self.assertEqual(plan['stats']['enabled_answers'],4)

@unittest.skipUnless(os.environ.get('RUN_MYSQL_TEST')=='1','requires disposable MySQL')
class TestMySQL(unittest.TestCase):
    def test_transaction_idempotency_rollback(self):
        import mysql.connector
        c,p=fixture();plan=compile_pair(c,p);first=apply_fixture(plan,'1'*64);self.assertEqual(first['question_inserted'],4);self.assertEqual(first['answer_key_inserted'],4);second=apply_fixture(plan,'1'*64);self.assertEqual(second['question_unchanged'],4);self.assertEqual(second['answer_key_unchanged'],4);self.assertFalse(any(k.endswith('_inserted') for k in second))
        bad=copy.deepcopy(plan);bad['unit']['title']='Conflicting title';self.assertRaises(Invalid,apply_fixture,bad,'2'*64)
        # Conflict occurs after a new Unit/lesson are inserted; entire transaction must roll back.
        late=copy.deepcopy(plan);late['unit'].update(code='DEV-NEW',sort_order=2);late['lessons'][0].update(code='DEV-NEW-GS',unit_code='DEV-NEW');
        for x in late['activities']:x['row']['lesson_code']='DEV-NEW-GS'
        self.assertRaises(Invalid,apply_fixture,late,'3'*64)
        conn=mysql.connector.connect(host=os.environ['DB_HOST'],port=int(os.environ['DB_PORT']),user=os.environ['DB_USER'],password=os.environ['DB_PASSWORD'],database=os.environ['DB_NAME']);cur=conn.cursor()
        for sql,expected in [('SELECT COUNT(*) FROM unit',1),('SELECT COUNT(*) FROM lesson',1),('SELECT COUNT(*) FROM activity',3),('SELECT COUNT(*) FROM question',4),('SELECT COUNT(*) FROM answer_key',4),('SELECT COUNT(*) FROM vocabulary',1),('SELECT COUNT(*) FROM can_do_item',1),("SELECT COUNT(*) FROM content_import_log WHERE status='OK'",2),("SELECT COUNT(*) FROM content_import_log WHERE status='ERROR'",2),('SELECT SUM(is_published) FROM unit',0)]:
            cur.execute(sql);self.assertEqual(cur.fetchone()[0],expected)
        cur.close();conn.close()

if __name__=='__main__':unittest.main(verbosity=2)
