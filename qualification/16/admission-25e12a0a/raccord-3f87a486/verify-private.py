"""Inactive until an approved private Jobly worker receives the exact read-only source tree.
No remote fetch, credentials, Android build, signing, or deployment. Requires Docker and local PG17 & Node22 images.
"""
import hashlib, json, os, subprocess, sys
from pathlib import Path
D=Path(__file__).resolve().parent
def require(ok):
    if not ok:
        raise SystemExit("GrillaD: private receipt refused")
m=json.loads((D/'manifest.json').read_bytes())
require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('GITHUB_REPOSITORY')=='kenzimayaka-glitch/GrillaD-Recette')
require(os.getenv('GITHUB_REPOSITORY_ID')=='1516192650' and os.getenv('GITHUB_REPOSITORY_OWNER_ID')=='287622093')
require(os.getenv('GITHUB_EVENT_NAME')=='workflow_dispatch' and os.getenv('GITHUB_RUN_ATTEMPT')=='1')
require(json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())['repository']['private'] is True)
require(m['release'] is False and m['signature_authorized'] is False)
src=Path(sys.argv[1]).resolve(strict=True)
require(src!=D and str(src).startswith(str(Path(os.environ['RUNNER_TEMP']).resolve())+'/'))
def git(*args):
    return subprocess.check_output(['git','--no-replace-objects','-C',str(src),*args],text=True).strip()
def sha(data):
    return hashlib.sha256(data).hexdigest()
p=m['preparation']
require(git('rev-parse','HEAD')==p['commit'] and git('rev-parse','HEAD^{tree}')==p['tree'])
require(git('rev-parse','HEAD^')==m['android']['source'])
for f,expected in (p['files']|p['source_inputs']).items():
    file=src/f
    require(file.resolve()==file and file.is_file())
    b=file.read_bytes()
    require(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==expected)
for module,h in m['sha256'].items():
    require(sha((D/(module+'.sql.txt')).read_bytes())==h)
# Reconstruct the isolated test process from pinned inputs only. Never execute the SQL review copies directly.
import tempfile, shutil
with tempfile.TemporaryDirectory(dir=os.environ['RUNNER_TEMP']) as work:
    w=Path(work)
    for f in p['files']|p['source_inputs']:
        (w/f).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(src/f,w/f)
    for module,h in m['sha256'].items():
        subprocess.run([sys.executable,'-B','scripts/grillad/raccord-16/lab.py',module,h],cwd=w,check=True,timeout=260)
print("GRILLAD_ISOLATED_SQL_ONLY")
