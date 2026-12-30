"""Read only the pinned archive and compare selected topics with final-version captions."""
from pathlib import Path
import os,subprocess,json,re,csv,hashlib,io
repo=Path(os.environ['MRCLOUD_GEO']).parent
root=Path(__file__).resolve().parents[1]
pin='522dfffeccebf8eb6860fe92d85edcc921db0ca3'
def git(*args):
 return subprocess.check_output(['git','-C',str(repo),*args],text=True).strip()
def read(f):
 return git('show',pin+':geography/episodes/'+f)
assert git('rev-parse',pin+':geography')=='ce31cbe2ddd2a5ef8de014dc747517b513fe40b0'
tasks=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./catalog.js').course)"],cwd=root))
hashes=(root/'ARCHIVE.md').read_text()
movies=[x for x in tasks if x.get('movie')]
assert len(movies)==15
matches={}
terms='俄罗斯 西伯利亚 西亚 苏伊士 莫斯科 波斯湾 欧洲西部 畜牧业 撒哈拉 非洲 澳大利亚 堪培拉 墨尔本 悉尼'.split()
total=0
for f in sorted(movies,key=lambda k:k['id']):
 ident=f['id']
 name=f['movie']
 version=Path(name).stem.split('-')[1]
 assert f['book']=='七年级上册'
 with (repo/'geography'/'episodes'/ident/name).open('rb') as stream:
  digest=hashlib.file_digest(stream,'sha256').hexdigest()
 assert any(Path(name).stem in row and digest in row for row in hashes.splitlines()),name
 coverage=read(ident+'/coverage-'+version+'.csv')
 n=len(list(csv.DictReader(io.StringIO(coverage))))
 total+=n
 captions=read(ident+'/subtitles-'+version+'.srt')
 found=[t for t in terms if t in captions]
 if found:matches[ident]=found
 print(ident,version,n,','.join(found) or '—')
assert matches=={'EPG010':['悉尼'],'EPG011':['苏伊士','非洲','澳大利亚'],'EPG012':['西伯利亚'],'EPG015':['非洲','澳大利亚']},matches
print('Total coverage rows',total)
