"""Offline compile + fixture-only transactional import. This command never imports real staged content;
see trial_import.py for the marked trial database."""
import argparse, copy, hashlib, json, os, re, sys, unicodedata
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path
from resource_review import validate_links, ready_media
from jsonschema import Draft202012Validator

HERE=Path(__file__).resolve().parent
CODE=re.compile(r'^[A-Z0-9][A-Z0-9-]*$')
TYPE_TO_RULE={'SINGLE_CHOICE':'EXACT_ID','TEXT':'NORMALIZED_TEXT','MULTI_CHOICE':'UNORDERED_ID_SET','MULTI_FIELD':'NORMALIZED_FIELDS'}
class Invalid(ValueError): pass

def require(ok, message):
    if not ok: raise Invalid(message)
def unique(rows,key):
    d={r[key]:r for r in rows};require(len(d)==len(rows),f'duplicate {key}');return d
def code(x): require(isinstance(x,str) and CODE.fullmatch(x) is not None,'invalid code')
def canonical(x): return json.dumps(x, ensure_ascii=False, separators=(',',':'), sort_keys=True, allow_nan=False)
def strict_pairs(pairs):
    d={};
    for k,v in pairs:
        require(k not in d,'duplicate JSON property');d[k]=v
    return d
def read_pair(content_path,private_path):
    raw=[Path(p).read_bytes() for p in (content_path,private_path)]
    require(all(len(x)<=32*1024*1024 for x in raw),'input too large')
    objs=[json.loads(x,object_pairs_hook=strict_pairs,parse_constant=lambda _: (_ for _ in ()).throw(Invalid('invalid JSON number'))) for x in raw]
    digest=hashlib.sha256(hashlib.sha256(raw[0]).digest()+hashlib.sha256(raw[1]).digest()).hexdigest()
    return *objs,digest

def norm(x):
    require(isinstance(x,str) and x.strip(),'empty/non-text answer');return ' '.join(unicodedata.normalize('NFC',x).split()).lower()
def encode(rule,value,inp):
    require(rule==TYPE_TO_RULE.get(inp['type']),'input/codec mismatch')
    choices=unique(inp.get('choices',[]),'id')
    if rule=='EXACT_ID':
        require(isinstance(value,str) and value in choices,'invalid choice ID');return value,'EXACT'
    if rule=='NORMALIZED_TEXT':
        require(isinstance(value,str) and len(value)<=inp.get('max_length',100000),'invalid text length');return norm(value),'NORMALIZED'
    if rule=='UNORDERED_ID_SET':
        require(isinstance(value,list) and all(isinstance(x,str) and x in choices for x in value),'invalid set ID')
        require(len(value)==len(set(value)) and len(value)>=inp.get('min_selected',1),'invalid set cardinality');return canonical(sorted(value)),'EXACT'
    fields=unique(inp.get('fields',[]),'id');require(isinstance(value,dict) and set(fields)==set(value) and fields,'wrong field set')
    return canonical({k:norm(v) for k,v in value.items()}),'EXACT'

def display_form(rule,value):
    """Answer text as the student will see it; the backend ignores letter case when it compares."""
    tidy=lambda x:' '.join(unicodedata.normalize('NFC',x).split())
    if rule=='NORMALIZED_TEXT':return tidy(value)
    return canonical({k:tidy(v) for k,v in value.items()})

def validate_schema(data,name):
    validator=Draft202012Validator(json.loads((HERE/name).read_text(encoding='utf-8')))
    # Avoid printing offending value (might be a key or private text).
    errors=list(validator.iter_errors(data));require(not errors,f'schema rejected: {name}')

def assert_no_private(node):
    forbidden={'answers','answer_keys','accepted_value','variants','internal_script','self_references','self_samples','model','media_internal','source_value'}
    if isinstance(node,dict):
        require(not (set(node)&forbidden),'private field inside content');
        for v in node.values():assert_no_private(v)
    elif isinstance(node,list):
        for v in node:assert_no_private(v)

def compile_pair(c,p,review=None,media_root=None,trial_media=None):
    """trial_media: {media_code: row} of unapproved local files; only trial_import.py passes it."""
    validate_schema(c,'mysql-staging-content.schema.json');validate_schema(p,'mysql-staging-server-only.schema.json');c=copy.deepcopy(c);p=copy.deepcopy(p)
    require(c['dataset_id']==p['dataset_id'],'dataset mismatch');assert_no_private(c)
    unit=copy.deepcopy(c['unit']);code(unit['code']);require(unit['sort_order']>0,'invalid unit order')
    lessons=unique(c['lessons'],'code');acts=unique([x['row'] for x in c['activities']],'code');questions=unique([x['row'] for x in c['questions']],'code')
    resources=unique(c['resources'],'media_code'); amap={x['row']['code']:x for x in c['activities']}
    qmap={x['row']['code']:x for x in c['questions']};unique(c['lesson_code_map'],'dataset_code');target=unique(c['lesson_code_map'],'database_code');require(set(target)==set(lessons),'lesson mapping mismatch')
    for k in [*lessons,*acts,*questions,*resources]:code(k)
    for l in lessons.values():require(l['unit_code']==unit['code'] and l['page_from']<=l['page_to'],'bad lesson parent/pages')
    for rows,parents,fk in [(lessons,{unit['code']:unit},'unit_code'),(acts,lessons,'lesson_code'),(questions,acts,'activity_code')]:
        seen=set()
        for x in rows.values():
            pair=(x[fk],x['sort_order']);require(pair not in seen and x[fk] in parents,'parent/order conflict');seen.add(pair)
    media_internal=unique(p['media_internal'],'media_code'); require(set(media_internal)==set(resources),'resource metadata mismatch')
    links=validate_links(c,resources,acts,questions,require)
    approved=ready_media(c,require,review,media_root);ready={**(trial_media or {}),**approved};require(set(ready)<=set(resources),'unknown trial media');missing=sorted(set(resources)-set(ready))
    qa=defaultdict(list)
    for x in questions.values():qa[x['activity_code']].append(x)
    grouped=defaultdict(list);seen_values=defaultdict(set);enabled=0
    for a in p['answers']:
        q=questions.get(a['question_code']);require(q is not None,'orphan answer')
        if not a['enabled']:require(not a['is_primary'],'disabled primary');continue
        inp=q['options_json']['input'];rule=a['source_match_rule'];require(rule==qmap[q['code']]['source_match_rule'],'answer codec mismatch')
        value,match=encode(rule,a['source_value'],inp)
        require(a['review_status'] in ('SGV_KEY','DEV_FIXTURE') or a['review_status']==('TEAM_CORRECTION' if a['is_primary'] else 'TEAM_VARIANT'),'enabled unverified key')
        q['options_json']['grading_codec']=rule
        row={'accepted_value':value,'match_rule':match,'is_primary':a['is_primary'],'source_ref':a['source_ref']}
        require(value not in seen_values[q['code']],'duplicate canonical answer');seen_values[q['code']].add(value)
        if rule in ('NORMALIZED_TEXT','NORMALIZED_FIELDS'):row['accepted_value']=display_form(rule,a['source_value'])
        grouped[q['code']].append(row);enabled+=1
    require(set(grouped)==set(questions),'missing enabled key')
    for q in questions.values():require('strict_article' not in q['options_json'] or q['options_json']['input']['type'] in ('TEXT','MULTI_FIELD'),'strict_article on a choice question')
    for q,keys in grouped.items():require(sum(k['is_primary'] for k in keys)==1,'wrong primary count')
    samples=defaultdict(dict)
    for x in p['self_references']:
        require(isinstance(x.get('model'),str) and x['model'].strip() and x['item_code'] not in samples[x['activity_code']],'empty/duplicate SELF model');samples[x['activity_code']][x['item_code']]=x['model']
    self_codes=set(); required_blocked={};activity_rows=[]
    for ac,a in acts.items():
        data=copy.deepcopy(a);meta=amap[ac];mode=a['grading_mode'];cj=data['content_json'];items=cj.get('self_items',[])
        for i in items:code(i['code']);require(i['code'] not in self_codes and i['code'] not in questions,'duplicate self item');self_codes.add(i['code'])
        if mode=='AUTO':require(qa[ac] and not items and a['max_score']==sum(q['points'] for q in qa[ac]),'invalid AUTO weights/shape')
        else:require(not qa[ac] and a['max_score'] is None,'non-AUTO has points/questions')
        require(mode=='SELF' or not items,'unexpected SELF items')
        # Shown only after the student confirms; the backend never copies this key into activity content.
        shown=[{'item_code':i['code'],'text':samples[ac][i['code']]} for i in items if i['code'] in samples[ac]]
        require(len(shown)==len(samples[ac]),'orphan SELF model')
        if shown:cj['self_samples']=shown
        refs=links[ac]
        unresolved={rid for rid,r in refs.items() if r['required'] and rid not in approved}
        require(set(meta['missing_required_media'])==unresolved and len(meta['missing_required_media'])==len(unresolved),'stale activity resource blockers')
        if unresolved-set(ready):required_blocked[ac]=sorted(unresolved-set(ready))
        maps=[{**r,'media_code':rid} for rid,r in refs.items() if rid in ready]
        activity_rows.append({'row':data,'resolved_resources':maps})
        for b in cj['blocks']:
            if b.get('type')=='CONTEXT_REF':
                ref=acts.get(b.get('activity_code'));require(ref is not None and (lessons[ref['lesson_code']]['sort_order'],ref['sort_order'])<(lessons[a['lesson_code']]['sort_order'],a['sort_order']),'invalid context ref')
    for x in p['self_references']:require(x['item_code'] in self_codes and x['activity_code'] in acts,'orphan SELF model')
    for x in c['can_do_items']+c['vocabulary']:require(x['unit_code']==unit['code'],'wrong metadata unit')
    unique(c['can_do_items'],'can_do_code');unique(c['vocabulary'],'vocab_code')
    require(len({x['sort_order'] for x in c['can_do_items']})==len(c['can_do_items']),'duplicate Can Do order')
    require(len({(x['word'].casefold(),(x['part_of_speech'] or '').casefold()) for x in c['vocabulary']})==len(c['vocabulary']),'duplicate vocabulary natural key')
    stats={'lessons':len(lessons),'activities':len(acts),'questions':len(questions),'enabled_answers':enabled,'disabled_answers':len(p['answers'])-enabled,'codecs':dict(Counter(x['source_match_rule'] for x in c['questions'])),'resources':len(resources),'ready_resources':len(ready),'missing_resources':len(missing),'required_media_blocked_activities':len(required_blocked),'resource_links':sum(len(x) for x in links.values()),'required_resources':len({rid for x in links.values() for rid,r in x.items() if r['required']} | {v['audio_code'] for v in c['vocabulary'] if v.get('audio_code')}),'question_media_links':sum('pending_media_code' in q['options_json'] for q in questions.values()),'self_items':len(self_codes),'can_do':len(c['can_do_items']),'vocabulary':len(c['vocabulary'])}
    fixture=c['dataset_id'].startswith('dev-fixture-') and unit['code'].startswith('DEV-') and all(a['review_status']=='DEV_FIXTURE' and a['source_ref']=='DEV_FIXTURE' for a in p['answers']) and bool(p['sources']) and all(x.get('source_ref')=='DEV_FIXTURE' for x in p['sources']) and all(x['content_json']['source_ref']['book']=='DEV_FIXTURE' for x in acts.values()) and all(x['options_json']['source_ref']['book']=='DEV_FIXTURE' for x in questions.values()) and not required_blocked and not missing and not trial_media
    plan={'unit':unit,'lessons':list(lessons.values()),'activities':activity_rows,'questions':list(questions.values()),'answers':dict(grouped),'media':list(ready.values()),'vocabulary':c['vocabulary'],'can_do':c['can_do_items'],'fixture_eligible':fixture,'required_blocked':required_blocked,'stats':stats}
    return plan

# All identifiers below come from constant table/column names, never a JSON key.
JSON_COLUMNS={'content_json','options_json'}
def compare_val(col,v):
    if col in JSON_COLUMNS and v is not None:return json.loads(v) if isinstance(v,str) else v
    return v

def open_db():
    import mysql.connector
    return mysql.connector.connect(host=os.environ['DB_HOST'],port=int(os.environ.get('DB_PORT','3306')),user=os.environ['DB_USER'],password=os.environ['DB_PASSWORD'],database=os.environ['DB_NAME'],autocommit=False,connection_timeout=10)

def write_plan(cur,plan,ignore_publication=False):
    """Insert the plan, or verify that the rows already equal it. Caller owns the transaction.
    ignore_publication: a row published after import still counts as unchanged."""
    changes=Counter()
    def comparable(k,v):
        v=compare_val(k,v)
        if isinstance(v,float):v=Decimal(str(v)) # DECIMAL columns come back as Decimal
        if ignore_publication and k=='is_published':return None
        if ignore_publication and k=='content_json':return {x:y for x,y in v.items() if x!='published'}
        return v
    def ensure(table,idcol,natural,data):
        cols=list(natural);query=' AND '.join(f'`{x}` <=> %s' for x in cols)
        cur.execute(f'SELECT * FROM `{table}` WHERE {query} FOR UPDATE',tuple(natural.values()));rs=cur.fetchall();require(len(rs)<=1,'ambiguous stable key')
        if rs:
            row=rs[0];require(all(comparable(k,row[k])==comparable(k,v) for k,v in data.items()),f'content conflict in {table}');changes[f'{table}_unchanged']+=1;return row[idcol]
        keys=list(data);params=[canonical(data[k]) if k in JSON_COLUMNS and data[k] is not None else data[k] for k in keys]
        cur.execute(f'INSERT INTO `{table}` ('+','.join(f'`{k}`' for k in keys)+') VALUES ('+','.join(['%s']*len(keys))+')',params);changes[f'{table}_inserted']+=1;return cur.lastrowid
    unit=plan['unit'];uid=ensure('unit','unit_id',{'code':unit['code']},unit)
    lids={}
    for l in plan['lessons']:
        r={k:v for k,v in l.items() if k!='unit_code'};r['unit_id']=uid;lids[l['code']]=ensure('lesson','lesson_id',{'code':r['code']},r)
    mids={}
    for m in plan['media']:
        r={k:m.get(k) for k in ('media_type','track_code','url','public_id','duration_sec','license_status')};mids[m['media_code']]=ensure('media_asset','media_id',{'media_type':r['media_type'],'public_id':r['public_id']},r)
    aids={}
    for a in plan['activities']:
        r=copy.deepcopy(a['row']);r['lesson_id']=lids[r.pop('lesson_code')];resolved=[{k:v for k,v in m.items() if k!='media_code'}|{'media_id':mids[m['media_code']]} for m in a['resolved_resources']];r['content_json']['media_refs']=resolved
        for b in r['content_json']['blocks']:
            if 'media_ref' in b:b['media_id']=mids[b.pop('media_ref')]
        # Audio playing is explicit role/visibility in content_json, no implicit primary guess.
        aids[r['code']]=ensure('activity','activity_id',{'code':r['code']},r)
    for q in plan['questions']:
        r=copy.deepcopy(q);r['activity_id']=aids[r.pop('activity_code')];options=r['options_json'];rid=options.pop('pending_media_code',None)
        if rid is not None:options['media_id']=mids[rid]
        qid=ensure('question','question_id',{'code':r['code']},r)
        wanted=plan['answers'][q['code']];cur.execute('SELECT accepted_value,match_rule,is_primary,source_ref FROM answer_key WHERE question_id=%s FOR UPDATE',(qid,));old=cur.fetchall()
        # SQL collation must not define key equality. Compare Python strings exactly.
        def norm_answer(a):return (a['accepted_value'],a['match_rule'],bool(a['is_primary']),a['source_ref'])
        if old:require(Counter(map(norm_answer,old))==Counter(map(norm_answer,wanted)),'answer set conflict');changes['answer_key_unchanged']+=len(old)
        else:
            for a in wanted:cur.execute('INSERT INTO answer_key(question_id,accepted_value,match_rule,is_primary,source_ref) VALUES (%s,%s,%s,%s,%s)',(qid,a['accepted_value'],a['match_rule'],a['is_primary'],a['source_ref']));changes['answer_key_inserted']+=1
    for v in plan['vocabulary']:
        r={k:v.get(k) for k in ('word','phonetic','part_of_speech','meaning_vi','example')};r.update(unit_id=uid,audio_id=mids.get(v.get('audio_code')));ensure('vocabulary','vocab_id',{'unit_id':uid,'word':r['word'],'part_of_speech':r['part_of_speech']},r)
    for x in plan['can_do']:
        r=dict(unit_id=uid,sort_order=x['sort_order'],statement=x['statement']);ensure('can_do_item','can_do_id',{'unit_id':uid,'sort_order':r['sort_order']},r)
    return dict(changes)

def run_locked(conn,digest,label,work):
    """Run work(cur) in one transaction under the import lock, log it, then close conn."""
    cur=conn.cursor(dictionary=True);locked=False
    def log(status,errors):cur.execute('INSERT INTO content_import_log(file_name,checksum,status,error_count) VALUES (%s,%s,%s,%s)',(label,digest,status,errors))
    try:
        cur.execute("SELECT GET_LOCK('english6_content_import_v22',10) AS acquired");locked=cur.fetchone()['acquired']==1;require(locked,'import lock unavailable');conn.commit();conn.start_transaction()
        result=work(cur);log('OK',0);conn.commit();return result
    except Exception:
        conn.rollback()
        if locked:
            try:log('ERROR',1);conn.commit()
            except Exception:conn.rollback()
        raise
    finally:
        if locked:
            try:cur.execute("SELECT RELEASE_LOCK('english6_content_import_v22')");cur.fetchall()
            except Exception:pass
        cur.close();conn.close()

def apply_fixture(plan,digest):
    require(plan['fixture_eligible'],'apply denied: only explicit synthetic fixtures supported')
    require(os.environ.get('IMPORT_DISPOSABLE_DB')=='YES','disposable database acknowledgement required')
    def work(cur):
        # Fail closed on any learner data or nonfixture curriculum; never touch existing demo DB.
        for table in ['student','attempt','attempt_answer','self_assessment','student_can_do','lesson_progress']:
            cur.execute(f'SELECT COUNT(*) n FROM `{table}`');require(cur.fetchone()['n']==0,'database has learner records')
        cur.execute("SELECT COUNT(*) n FROM unit WHERE code NOT LIKE 'DEV-%'");require(cur.fetchone()['n']==0,'database contains nonfixture Unit; use isolated DB')
        return write_plan(cur,plan)
    return run_locked(open_db(),digest,'fixture-pair.json',work)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('content');parser.add_argument('server_only');parser.add_argument('--apply-fixture',action='store_true');parser.add_argument('--resource-review');parser.add_argument('--media-root');args=parser.parse_args()
    try:
        c,p,d=read_pair(args.content,args.server_only);review=json.loads(Path(args.resource_review).read_bytes(),object_pairs_hook=strict_pairs) if args.resource_review else None;plan=compile_pair(c,p,review,args.media_root);report={'status':'PASS_DRY_RUN','checksum':d,**plan['stats'],'real_import_allowed':False,'fixture_eligible':plan['fixture_eligible']}
        if args.apply_fixture:report['changes']=apply_fixture(plan,d);report['status']='PASS_FIXTURE_IMPORT'
        print(json.dumps(report,ensure_ascii=False));return 0
    except Exception as e:
        # Invalid messages are static; never echo DB/JSON contents or credentials.
        print('IMPORT_REJECTED: '+(str(e) if isinstance(e,Invalid) else type(e).__name__),file=sys.stderr);return 1
if __name__=='__main__':raise SystemExit(main())
