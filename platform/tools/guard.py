"""Check only proposed Git blobs. Existing geography assets remain untouched."""
from argparse import ArgumentParser
import re
from pathlib import PurePosixPath
import subprocess


def reasons(name, data):
    p = PurePosixPath(name)
    if p.suffix.lower() not in {'.html','.css','.md','.js','.mjs','.json','.py','.txt','.csv','.sh'} and p.name!='.gitignore':
        yield 'review file type'
    if any(x in p.parts for x in ('private','reports','node_modules','.env','cn-math-taxonomy')):
        yield 'private, vendored or generated path'
    if len(data)>512*1024:
        yield 'over 512 KiB, review separately'
    if b'\0' in data or data.startswith(b'version https://git-lfs.github.com/spec/v1'):
        yield 'binary or LFS pointer'
    try:
        text=data.decode('utf8')
    except UnicodeDecodeError:
        yield 'non UTF-8'
        return
    for label,rx in [
        ('private URL or credentials',r'https?://(?:drive|docs)\.google\.com/|[?&](?:access_token|x-amz-signature|signature|token)=[^ &]+|-----BEGIN (?:RSA )?PRIVATE KEY-----'),
        ('upstream dump',r'(?:^|/)(?:topics|questions|dependencies|cn-curriculum-standards)\.json$|"(?:prerequisiteId|topicId)"\s*:\s*"cn[a-z]+_'),
        ('inline media',r'data:(?:audio|video|image)/[^,]+;base64,[a-z0-9+/]{100}'),
        ('private delivery record',r'"(?:receipt|reviewer|operator)"\s*:\s*"[^"]+"')
    ]:
        if re.search(rx,name,re.I) or re.search(rx,text,re.I):
            yield label


def git(*args):
    return subprocess.check_output(['git',*args])


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--base',help='review committed changes from BASE to HEAD, otherwise inspect staged changes')
    parser.add_argument('--scope',action='append',help='expected changed path prefix, repeat for independent scopes')
    opts=parser.parse_args()
    changes=[opts.base,'HEAD'] if opts.base else ['--cached']
    paths=git('diff','--name-only','--no-renames','-z',*changes).decode().strip('\0').split('\0')
    issues=[]
    for name in filter(None,paths):
        if not any(name.startswith(scope.rstrip('/')+'/') for scope in (opts.scope or ['platform/'])):
            issues.append((name,'outside subject scope'))
            continue
        target=('HEAD:' if opts.base else ':')+name
        if not git('ls-tree','HEAD','--',name) and opts.base:
            issues.append((name,'deletion requires review'))
            continue
        mode=git('ls-tree','HEAD','--',name) if opts.base else git('ls-files','--stage','--',name)
        if not mode.startswith(b'100'):
            issues.append((name,'non-regular file or deletion requires review'))
            continue
        if int(git('cat-file','-s',target))>512*1024:
            issues.append((name,'over 512 KiB, review separately'))
            continue
        issues.extend((name,r) for r in reasons(name,git('cat-file','blob',target)))
    for name,r in issues:
        print(name,r)
    print(len(list(filter(None,paths))),'changed paths,',len(issues),'flags')
    raise SystemExit(int(bool(issues)))
