"""Resource review ledger. Never uploads, publishes or approves media automatically."""
import argparse
import hashlib
import json
import re
import sys
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit

ROLES = {'AUDIO': 'AUDIO', 'QUESTION_IMAGE': 'IMAGE', 'ILLUSTRATION': 'IMAGE'}
VISIBILITIES = {'BEFORE_SUBMIT', 'AFTER_SUBMIT', 'AFTER_PREDICTION_SAVED'}
PENDING = {'MISSING_FILE', 'REPLACEMENT_REQUIRED', 'PENDING_REVIEW'}
REVIEW_VERSION = '1.0'
HASH = re.compile(r'^[a-f0-9]{64}$')
# Folder names that state the textbook volume: HK1/HK2 (semester = volume), Tập 1/Tap 2.
VOLUME_FOLDER = re.compile(r'(?:hk|tập|tap)[ _.-]*0*([12])', re.I)


def validate_links(content, resources, acts, questions, require):
    """Compare all explicit references with their own activity manifest."""
    roles, question_refs = {}, defaultdict(set)
    for a in content['activities']:
        ac = a['row']['code']
        refs = {}
        for ref in a['media_manifest']:
            require(set(ref) == {'media_code', 'required', 'visibility', 'role'}, 'invalid resource link fields')
            rid = ref['media_code']
            require(isinstance(rid, str) and rid in resources and rid not in refs, 'unknown/duplicate resource link')
            require(type(ref['required']) is bool and ref['role'] in ROLES and ref['visibility'] in VISIBILITIES, 'invalid resource link policy')
            require(resources[rid]['media_type'] == ROLES[ref['role']], 'resource role/type mismatch')
            if ref['role'] == 'QUESTION_IMAGE':
                require(ref['required'] and ref['visibility'] == 'BEFORE_SUBMIT', 'question image must be available before submit')
            if ref['visibility'] == 'AFTER_PREDICTION_SAVED':
                require(a['row']['content_json']['widget'] == 'PREDICT_LISTEN' and ref['role'] == 'AUDIO', 'invalid prediction gate')
            refs[rid] = ref
        roles[ac] = refs
        for block in a['row']['content_json']['blocks']:
            if 'media_ref' in block:
                rid = block['media_ref']
                require(isinstance(rid, str) and rid in refs and refs[rid]['role'] == 'ILLUSTRATION', 'block media not linked as illustration')
    for q in questions.values():
        opts = q['options_json']
        require('media_id' not in opts, 'preexisting question media ID')
        if 'pending_media_code' in opts:
            rid = opts['pending_media_code']
            refs = roles[q['activity_code']]
            require(isinstance(rid, str) and rid in refs and refs[rid]['role'] == 'QUESTION_IMAGE', 'question image not linked to its activity')
            question_refs[q['activity_code']].add(rid)
    used = set()
    track_codes = set()
    for ac, refs in roles.items():
        require({rid for rid, r in refs.items() if r['role'] == 'QUESTION_IMAGE'} == question_refs.get(ac, set()), 'question image link has no matching question')
        used.update(refs)
    for v in content['vocabulary']:
        rid = v.get('audio_code')
        if rid is not None:
            require(isinstance(rid, str) and rid in resources and resources[rid]['media_type'] == 'AUDIO', 'invalid vocabulary audio link')
            used.add(rid)
    require(set(resources) == used, 'unreferenced resource')
    for r in resources.values():
        track = r['track_code']
        if r['media_type'] == 'AUDIO':
            # Track codes uniquely identify the volume and track, not the filename.
            require(isinstance(track, str) and re.fullmatch(r'V[12]-TR[0-9]+', track) and track not in track_codes, 'invalid/duplicate audio track')
            track_codes.add(track)
        else:
            require(track is None and r['duration_sec'] is None, 'image must not have audio metadata')
    return roles


def canonical_delivery(m):
    """Application convention: untransformed, neutral Cloudinary delivery URL."""
    if not isinstance(m.get('url'), str) or m.get('public_id') != 'english6/' + m['media_code']:
        return False
    u = urlsplit(m['url'])
    kind = 'video' if m['media_type'] == 'AUDIO' else 'image'
    extension = r'(mp3|wav|m4a|ogg)' if kind == 'video' else r'(jpg|jpeg|png|webp)'
    path = r'/[A-Za-z0-9_-]+/' + kind + r'/upload/(?:v[0-9]+/)?' + re.escape(m['public_id']) + r'\.' + extension
    return u.scheme == 'https' and u.netloc == 'res.cloudinary.com' and not u.query and not u.fragment and re.fullmatch(path, u.path) is not None


def ready_media(content, require, review=None, media_root=None):
    """Validate explicit review evidence and local file integrity for READY rows.
    Human claims are not independently verified; actual apply/publish remains disabled.
    """
    resources = {x['media_code']: x for x in content['resources']}
    evidence = {}
    if review is not None:
        require(review.get('version') == REVIEW_VERSION and review.get('dataset_id') == content['dataset_id'], 'review ledger version/dataset mismatch')
        entries = review.get('resources')
        require(isinstance(entries, list), 'invalid review ledger')
        for item in entries:
            rid = item.get('media_code')
            require(rid in resources and rid not in evidence, 'unknown/duplicate review ledger resource')
            require(item.get('source_ref') == resources[rid]['source_ref'] and item.get('media_type') == resources[rid]['media_type'] and item.get('track_code') == resources[rid]['track_code'], 'review ledger source mismatch')
            evidence[rid] = item
        require(set(evidence) == set(resources), 'incomplete review ledger')
    result = {}
    for rid, m in resources.items():
        if m['status'] != 'READY':
            require(m['status'] in PENDING and m['license_status'] == 'PENDING' and m['url'] is None and m.get('public_id') is None and not m['ready_for_database'], 'pending resource must not expose delivery URL or claim approval')
            continue
        require(m['ready_for_database'] and m['license_status'] == 'APPROVED' and canonical_delivery(m), 'invalid READY resource delivery')
        require(m['media_type'] != 'AUDIO' or (m['duration_sec'] is not None and m['duration_sec'] > 0), 'audio duration required')
        e = evidence.get(rid, {})
        require(e.get('review_status') == 'APPROVED' and e.get('content_check') == 'PASS' and e.get('rights_check') == 'APPROVED', 'READY resource needs explicit review evidence')
        require(all(isinstance(e.get(k), str) and e[k].strip() for k in ('reviewer', 'reviewed_at', 'rights_evidence_ref', 'local_file')), 'incomplete human review evidence')
        require(e.get('url') == m['url'] and e.get('public_id') == m['public_id'] and e.get('duration_sec') == m['duration_sec'], 'review delivery metadata mismatch')
        require(isinstance(e.get('sha256'), str) and HASH.fullmatch(e['sha256']) and type(e.get('size_bytes')) is int and e['size_bytes'] > 0, 'missing file integrity evidence')
        require(media_root is not None, 'READY validation requires local media root')
        rel = PurePosixPath(e['local_file'])
        require(not rel.is_absolute() and '..' not in rel.parts and '\\' not in e['local_file'], 'unsafe resource path')
        root = Path(media_root).resolve()
        path = (root / Path(*rel.parts)).resolve()
        require(path.is_relative_to(root) and path.is_file() and path.stat().st_size == e['size_bytes'], 'resource file missing or size mismatch')
        with path.open('rb') as f:
            digest = hashlib.file_digest(f, 'sha256').hexdigest()
        require(digest == e['sha256'], 'resource hash mismatch')
        result[rid] = m
    return result


def template(content):
    return {'version': REVIEW_VERSION, 'dataset_id': content['dataset_id'], 'resources': [
        {**{k: m[k] for k in ('media_code','media_type','track_code','source_ref')},
         'review_status':'PENDING', 'content_check':'PENDING', 'rights_check':'PENDING',
         'reviewer':None, 'reviewed_at':None, 'rights_evidence_ref':None, 'local_file':None,
         'sha256':None, 'size_bytes':None, 'duration_sec':None, 'url':None, 'public_id':None}
        for m in content['resources']]}


def folder_volume(member):
    """Volume stated by the folders of an archive member; None when absent or contradictory."""
    folders = PurePosixPath(unicodedata.normalize('NFC', member)).parts[:-1]
    found = {int(m.group(1)) for m in map(VOLUME_FOLDER.fullmatch, folders) if m}
    return found.pop() if len(found) == 1 else None


def archive_inventory(path, content):
    """Read central directory only. A candidate name is not a matched/approved track."""
    tracks = {m['media_code']: tuple(map(int, re.fullmatch(r'V([12])-TR([0-9]+)', m['track_code']).groups())) for m in content['resources'] if m['media_type'] == 'AUDIO'}
    with zipfile.ZipFile(path) as z:
        audio = [i for i in z.infolist() if not i.is_dir() and PurePosixPath(i.filename).suffix.lower() in {'.mp3','.wav','.m4a','.ogg','.flac','.aac'}]
        matches = []
        for rid, (volume, n) in tracks.items():
            # Only explicit track token or numeric basename. Skip files whose folder states the
            # other volume; files without a stated volume stay listed for manual review.
            pattern = re.compile(r'(?:^|[^a-z0-9])(?:track|tr)[ _.-]*0*' + str(n) + r'(?!\d)', re.I)
            candidates = [i.filename for i in audio if folder_volume(i.filename) in (None, volume) and (pattern.search(PurePosixPath(i.filename).stem) or re.fullmatch(r'0*'+str(n),PurePosixPath(i.filename).stem))]
            matches.append({'media_code':rid,'candidate_members':candidates,'status':'CANDIDATE_ONLY' if candidates else 'UNRESOLVED'})
        return {'audio_entries':len(audio), 'tracks':matches, 'note':'filename only; check volume, actual audio, transcript, rights and file hash separately'}


def main():
    from import_content import read_pair, compile_pair, Invalid
    parser=argparse.ArgumentParser()
    parser.add_argument('content');parser.add_argument('server_only')
    parser.add_argument('--template',type=Path);parser.add_argument('--archive',type=Path)
    args=parser.parse_args()
    if hasattr(sys.stdout,'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')  # archive names may be Vietnamese
    try:
        c,p,_ = read_pair(args.content,args.server_only)
        compile_pair(c,p)
        if args.template:
            # Never overwrite a ledger a reviewer has edited.
            with args.template.open('x',encoding='utf-8') as f: json.dump(template(c),f,ensure_ascii=False,indent=2)
        if args.archive: print(json.dumps(archive_inventory(args.archive,c),ensure_ascii=False,indent=2))
        if not args.template and not args.archive: parser.error('choose --template or --archive')
        return 0
    except (Invalid, OSError, ValueError, zipfile.BadZipFile) as e:
        print('RESOURCE_REVIEW_REJECTED: '+type(e).__name__,file=sys.stderr);return 1


if __name__ == '__main__':
    raise SystemExit(main())
