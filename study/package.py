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
            if not path.is_file() or path.is_symlink() or set(parts)&{'tests','tools','review','portable','private','reports','node_modules','stage','production','reviews','remotion','.git'}:continue
            if path.name in {'build.mjs','adapter.mjs','briefs.mjs','load.mjs','standalone.mjs','offline.mjs','check.mjs','history-reader.mjs','package.json','audit.mjs'}:continue
            if path.suffix in {'.mjs','.js','.css','.html','.svg'}:yield path
            elif group=='study' and path.suffix in {'.json','.md'}:yield path
            elif group=='platform' and path.suffix in {'.md','.json'}:yield path
            elif path.relative_to(ROOT).as_posix() in {'chinese/curriculum/SOURCES.md','chinese/curriculum/TREE.md','history/README.md'}:yield path
            elif group=='biology' and path.suffix in ('.json','.txt'):yield path
            elif path.relative_to(ROOT).as_posix()=='civics/seminar/cases.json':yield path
            elif group=='mathematics' and path.name in {'lessons.txt','practice.txt','exit.txt','drills.txt','feedback.txt'}:yield path
            elif group=='history' and path.name=='river.png':yield path

intro="""# 学伴 · 初中课程馆

在解压后的目录启动 Python 静态服务，仅监听本机回环地址。

```sh
python3 -m http.server 3177 --bind 127.0.0.1
```

打开 http://127.0.0.1:3177/study/ 即可。从课程馆右上角可进入独立核查或教研室。
学生入口为 http://127.0.0.1:3177/study/student.html ，可续学、安排复习、复查掌握情况、跨章练习及备份本机进度。学生 JSON 与教师 CSV 分开使用。
核查入口为 http://127.0.0.1:3177/study/review.html ，可定位原题、登记教师意见、本地导出与导入 CSV。草记与教师记录仅存本机，不能解除门禁。

可选择“保存离线课程”，等待完成后，可在同一浏览器用原地址重新打开。离线缓存可能因清除浏览器数据或空间不足失效。
学习页与检索可离线使用，原站地图、资料原件、旧资源和来源链接需要网络及相应访问权限。
本包保留原数字教材文件与集成页面，未包含旧版教材影印页或私人交付数据。成片证据在独立核查页，文件与清单链接需联网。130 部仅经 AI 复听，详见 study/R10.md。
本包按第八轮冻结课程修正历史旧题与道法旧位置迁移，学校印本和教师终审仍待核。
源码和测试位于 https://github.com/Tiee7/learning-mate/tree/edu/20261231-integration-r10 。
"""
with zipfile.ZipFile(TARGET,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=8) as z:
    sums=[]
    assets=[]
    def add(name,data):
        assets.append(name)
        sums.append(hashlib.sha256(data).hexdigest()+'  '+name)
        z.writestr(name,data)
    add('README.md',intro.encode())
    for path in sorted(files()):
        name=path.relative_to(ROOT).as_posix()
        data=path.read_bytes()
        if name=='study/index.html':
            html=data.decode().replace('</head>','<script type="module" src="install.js"></script></head>')
            html=html.replace('<aside id="resume"></aside>','<div><aside id="resume"></aside><button id="offline" hidden>保存离线课程</button></div>')
            data=html.encode()
        if name=='civics/offline/civics-seminar.html':
            # Hidden online-only links in the standalone export live one directory deeper.
            data=data.replace(b'href="index.html"',b'href="../index.html"').replace(b'href="offline/civics-seminar.html"',b'href="civics-seminar.html"')
            data=data.replace(b".href='index.html#'",b".href='../index.html#'")
        if name in {'platform/inventory.json','geography/index.html'}:
            data=data.replace(b'../index.html#geo-',b'https://tiee7.github.io/learning-mate/#geo-')
        add(name,data)
    add('study/install.js',(ROOT/'study/portable/install.js').read_bytes())
    version=hashlib.sha256('\n'.join(sums).encode()).hexdigest()
    source='const VERSION='+json.dumps(version)+',FILES='+json.dumps(assets)+';\n'
    add('course-worker.js',source.encode()+(ROOT/'study/portable/cache.js').read_bytes())
    z.writestr('SHA256SUMS','\n'.join(sums)+'\n')
print(TARGET,len(sums),'assets')
