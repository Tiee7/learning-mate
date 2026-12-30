# 接入课程馆

主分支和集成分支均不由本分支改写。下述接法在 `edu/20261231-integration` 的 `2e2c8b0b5cd155b9e4a2b706dafd64b9c32becda` 临时副本上测试。实际接入须由课程馆维护者在自己的工作区执行。精确替换点见 [tests/hub.py](tests/hub.py) 中的 connect 函数。脚本自身只改临时目录。

1. 取生物分支的指定提交到集成工作区，仅恢复 `biology/`，加入 Git 索引。把 `study/lock.json` 的 biology 项设为 `{"branch":"edu/20261231-biology","sha":"生物分支完整提交号"}`。分支更新时重新锁定并校验。
2. 在 `study/build.mjs` 头部引入 `import {makeSubject} from '../biology/adapter.mjs'`。原 biology 旧稿块整体换成 `out.biology=makeSubject(lock.biology.sha)`，保留学科顺序。旧稿仍在归档中，不与当前 EPB 编号合并。媒体限制表中为生物保留「沿用已有课程，须核验稿音与图片版本，禁止重复配音」，含未组成五课的最后三课。校对单仅供内部查阅。
3. 在 `study/reader.mjs` 的 `let route=x.route` 之后插入下行。课号本身指向课文，章号指向章测。章测题定位到所属试卷，不提前判分。

```js
if(subject==='biology' && q) route+='/'+(exam?q.key.split('-')[1]:level?'L'+level:'diagnose')
```

4. `study/state.mjs` 的两个 switch 分别读取 `learning-mate.biology.v1` 中的错题和整卷满分记录。课程馆的「已学」保留手动标记，学科原页「收藏」单独存储。原页的标记读完应与课程馆的已学一致。

```js
case 'biology': if(n.answers?.[k]?.correct===false)fail(k); break
// 第二个 switch
case 'biology': passed=n.exams?.[id]===true; break
```

5. `study/package.py` 的 files 函数追加 `elif group=='biology' and path.suffix in ('.json','.txt'):yield path`。原有 JS、HTML、CSS 规则保留。若新版本收紧后缀，打包项须至少包含 index.html、book.css、book.js、data.js、labs.css、labs.js 和 BioData.files 全部数据文件。
6. 在集成工作区按课程馆流程依次运行 `python3 -B study/sync.py --write`、`node study/build.mjs --write`、`node study/check.mjs`，再执行本分支的 [测试](QA.md)。不得以数字教材构建结果代替录音、视频、纸本或授权验收。检查生物 B06、B08、B10 跨册标识时应按单课定位查阅，通用提取器只识别整包标题，可能显示待核。
