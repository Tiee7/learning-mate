"""Package only the student-facing runtime and review tools, with no imported book images or new audio."""
from pathlib import Path
import hashlib
import json
import sys
import zipfile
ROOT=Path(__file__).resolve().parents[1]
TARGET=Path(sys.argv[1]).resolve()
if TARGET.is_relative_to(ROOT):
    raise SystemExit('Write the archive outside the Git worktree')
locks=json.loads((ROOT/'study/lock.json').read_text())
def files():
    for group in [*locks,'study','platform']:
        for path in (ROOT/group).rglob('*'):
            parts=path.relative_to(ROOT).parts
            if not path.is_file() or path.is_symlink() or set(parts)&{'tests','tools','review','private','reports','node_modules','.git'}:continue
            if path.name in {'build.mjs','load.mjs','standalone.mjs','offline.mjs','check.mjs','package.json'}:continue
            if path.suffix in {'.mjs','.js','.css','.html','.svg'}:yield path
            elif group=='study' and path.suffix in {'.json','.md'}:yield path
            elif group=='platform' and path.suffix in {'.md','.json'}:yield path
            elif group=='mathematics' and path.name in {'lessons.txt','practice.txt','exit.txt','drills.txt'}:yield path
            elif group=='history' and path.name=='river.png':yield path

intro="""# 学伴 · 初中课程馆

在解压后的目录启动 Python 静态服务，仅监听本机回环地址。

```sh
python3 -m http.server 3177 --bind 127.0.0.1
```

打开 http://127.0.0.1:3177/study/ 即可。从课程馆右上角可进入教研室。

学习页与检索可离线使用，原站地图、资料原件、旧资源和来源链接需要网络及相应访问权限。
本包保留原数字教材文件与集成页面，未包含旧版教材影印页或私人交付数据。详见 study/AUDIT.md。
源码和测试位于 https://github.com/Tiee7/learning-mate/tree/edu/20261231-integration 。
"""
with zipfile.ZipFile(TARGET,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=8) as z:
    sums=[]
    def add(name,data):
        sums.append(hashlib.sha256(data).hexdigest()+'  '+name)
        z.writestr(name,data)
    add('README.md',intro.encode())
    for path in sorted(files()):
        name=path.relative_to(ROOT).as_posix()
        data=path.read_bytes()
        if name=='platform/inventory.json':
            data=data.replace(b'../index.html#geo-',b'https://tiee7.github.io/learning-mate/#geo-')
        add(name,data)
    z.writestr('SHA256SUMS','\n'.join(sums)+'\n')
print(TARGET,len(sums),'assets')
