"""Rejection only. No signing capability, network, production keys or receipts."""
import os,json,copy
from pathlib import Path
from preflight import bind,digest

base=Path(__file__).parent
p=json.loads((base/'plan.json').read_text())
seen=json.loads((base/'observation.json').read_text())
assert p['source_sha']==seen['source_sha']==os.environ['SOURCE']
assert p['tree']==seen['tree']
assert p['activated'] is p['can_sign'] is False
assert len(p['procedures'])==9 and sum(len(x['jobs']) for x in p['procedures'].values())==44
assert seen['executor_private'] and not seen['is_fork'] and not seen['has_pages']
assert seen['steps']==[] and seen['conclusion']=='failure'
assert seen['receipt'] is None and seen['apk'] is None
assert seen['executor_repo_id']==p['authority']['executor_repo_id']==1516192650
assert seen['executor_owner_id']==p['authority']['executor_owner_id']==287622093
assert p['authority']['source_repo_id'] is None
rows=(base/'history.tsv').read_text().strip().splitlines()[1:]
last='6b38ff827097087bd4b350ad7117533be710f949'
for row in rows:
    commit,tree,parent=row.split('\t')
    assert parent==last
    last=commit
assert (last,tree)==(p['source_sha'],p['tree'])
def reject(v,want):
    try:bind(p,v)
    except ValueError as e:
        assert str(e)==want,(str(e),want)
    else:raise AssertionError('accepted')
current=dict(seen,policy=digest(p))
reject(current,'visibility')
reject(dict(current,source_sha='0'*40),'source')
reject(dict(current,tree='0'*40),'source')
reject(dict(current,policy='0'*64),'policy')
reject(dict(current,source_private=True,executor_private=False),'visibility')
reject(dict(current,source_private=True),'authority:source_repo_id')
# Negative fixture only, deliberately incomplete for all real qualifications.
mock=copy.deepcopy(p)
mock['authority'].update(source_repo_id=1,controller='a'*40,certificate='b'*64,receiver_key='c'*64,environment_id=1)
fixture=dict(current,source_private=True,source_owner_id=337470304,source_ref='refs/heads/work/grillad-foundation-20261127',
             executor_ref='refs/heads/main',mode='verified-private-receipts',campaign_state='reserved',evidence={},**{k:v for k,v in mock['authority'].items() if k not in current})
fixture['policy']=digest(mock)
def block(m,v,reason):
    try:bind(m,v)
    except ValueError as e:assert str(e)==reason
    else:raise AssertionError('accepted')
block(mock,fixture,'procedures')
block(mock,dict(fixture,executor_ref='refs/heads/ci/fixture'),'control')
block(mock,dict(fixture,attempt=2),'control')
block(mock,dict(fixture,executor_repo_id=1),'authority:executor_repo_id')
block(mock,dict(fixture,executor_owner_id=1),'authority:executor_owner_id')
for field in ['executor_repo_id','executor_owner_id']:
    tampered=copy.deepcopy(mock)
    tampered['authority'][field]=2
    block(tampered,dict(fixture,policy=digest(tampered),**{field:2}),'executor-identity')
print('GD_INERT 13 rejections, 7 suites and 2 gates pending, no signature')
