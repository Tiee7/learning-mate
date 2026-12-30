# 初中数学实验室

[逐课核查表](AUDIT.md) · [第二轮问题与测试](ROUND2.md) · [六册任务树](INDEX.md) · [十二项综合实践](PROJECTS.md) · [版本与授权](SOURCES.md) · [首批五课资料](batches/B01.md) · [独立复听表](REVIEW.md) · [B01 V1 实听结果](reviews/B01-v1/README.md) · [V2 复听及勘误](reviews/B01-v2/README.md) · [B01 工程](remotion/B01/README.md) · [B02 复听及成片](reviews/B02-v1/README.md) · [B02 工程](remotion/B02/README.md) · [B03 复听和剪辑勘误](reviews/B03-v1/README.md) · [B03 工程](remotion/B03/README.md) · [B04 复听与修订](reviews/B04-v1/README.md) · [B04 工程](remotion/B04/README.md) · [B05 资料](batches/B05.md)

独立分支 `edu/20261231-math`，入口 [mathematics/index.html](index.html)。只新增或修订数学目录，未改动公共导航或发布流程。

## 试用

在仓库根目录运行 `python3 -m http.server 3724 --bind 127.0.0.1`。打开 [数轴实验](http://127.0.0.1:3724/mathematics/#EPM003)，拖动绿点。每格代表四分之一个单位。也可以在页面上方搜索课号或章节。

|课次|可以怎样验证|
|---|---|
|[EPM072](http://127.0.0.1:3724/mathematics/#EPM072)|拖动 C 到底边左端外侧，垂足移至延长线。移到底边中点正上方，高与中线重合。|
|[EPM122](http://127.0.0.1:3724/mathematics/#EPM122)|选“沿三边走”再播放，点从 10×5 矩形左下角出发。第 5 到 15 秒面积恒为 25，第 20 秒回到零。|
|[EPM129](http://127.0.0.1:3724/mathematics/#EPM129)|固定 A，拖 B 到 x＝−2 直线上。分辨两点重合、竖直线及一般直线。|
|[EPM151](http://127.0.0.1:3724/mathematics/#EPM151)|保持 a＝1、b＝−2，把 c 从 −3 调到 1 再到 2，观察两个、一个、零个交点。把 a 调到 0 核对降次。|
|[EPM167](http://127.0.0.1:3724/mathematics/#EPM167)|把 P 从大弧拖到小弧。圆周角从 55° 变为 125°，与端点重合时角无定义。|
|[EPM172](http://127.0.0.1:3724/mathematics/#EPM172)|半径为 4，依次把 OP 调到 2、4、5。由不能作切线变成一条、两条。最后每段切线长 3。|
|[EPM198](http://127.0.0.1:3724/mathematics/#EPM198)|2 红 1 蓝，不放回时两红为 2/6，切到放回后变为 4/9。对比有序结果表的对角线。|

实验与诊断各有题设。读数展示至多三位小数，判断时用原始参数。带滑块的图都支持方向键调整，部分画布支持直接拖点。

## 学习与进度

1. **诊断**　每课一道单选。错项有单独检查提示，重试或回看上一课。
2. **本课五级**　每课五道原创题，依次解锁。判断题选是或否，计算题只填数值，支持带符号的小数和分数。课次进度与章练进度分开。
3. **章练与通关**　每章另有五道变式。五级全对才可答独立通关题。已过章练若重做答错，需要再完成该级和通关题。没有强制逐课打卡。
4. **盲测**　可选本册章练与通关、本册逐课题或本课五级乱序。每次五题，交卷后给出得分与解析，优先抽盲测中未见的题。换范围会重抽。盲测不改变通关或错题本。
5. **错题本**　日常练习答错自动记录，重做正确即移出。进度只存当前浏览器本机。外链实验的分数独立。

六册共 34 章、200 课、40 个五课资料包。数字题目由 200 道诊断、1,000 道逐课练习、170 道章练和 34 道通关组成。九下按第三方目录暂列，纸书印次、逐条课标、证明过程与作图仍需人工核验。B01 V2 五稿五轨已从 Google Drive 回读。EPM004、005 返修后，五轨均通过模型直接复听，已制作五条无配乐成片，片长合计 12 分 06.40 秒。B02 V1 经模型逐段复听，EPM007 移正了题后停顿。五条无配乐成片共 8 分 51.40 秒，[已在独立分支归档](https://github.com/Tiee7/mrcloud/tree/cb0f4c4486a40be268e1fd5cf70c2a6e91fb1eac/mathematics/episodes/B02-v1)。B03 V1 三课删去有歧义或错误的从句，一课处理非语音短响，五课成片共 8 分 32.28 秒，[成片和时间表](https://github.com/Tiee7/mrcloud/tree/1b25aa6799a158001c46dd12b6b0b66da1b7dc2d/mathematics/episodes/B03-v1)。B04 V1 由模型复听，两处原声删剪，一处公式屏显勘误。五条无配乐成片共 9 分 23.36 秒，[成片和时间表](https://github.com/Tiee7/mrcloud/tree/700e29453a4d2214268ec8a451604732936315fc/mathematics/episodes/B04-v1)。B05 已核算并补齐备料，待总调度派发。B06–40 保留原资料，未送制。

## 维护与测试

在 `mathematics/` 下运行，应用无外部依赖。浏览器测试需 Python Playwright 和 Chromium，非标准路径可设置 CHROMIUM。

```sh
node build.mjs
node audit.mjs
node audit.mjs --check
node --test tests/*.test.mjs
python3 -Bu tests/ui.py
python3 -Bu tests/blind.py
python3 -Bu tests/standalone.py
node standalone.mjs /tmp/math-review.html
```

- `lessons.txt` 按章记录诊断，`feedback.txt` 按课号、错项一、提示一、错项二、提示二排列。选项变化会触发内容检查。`drills.txt` 以课号起行，每题按问题、答案、解释用 @ 分隔。修改题目时另行复算并更新 `tests/solutions.mjs`，不可从题库自动填入测试答案。
- `practice.txt` 按章分组，`exit.txt` 按章排列。两者每行按问题、数值答案、解释用竖线分隔。`build.mjs` 更新 INDEX 和 B06–40，保留已交接的 B01–04 与单独核过的 B05 资料。
- 单文件导出需使用未占用的 .html 路径。云端已在独立临时 HTTP 目录验证只请求页面自身。云端 Chromium 管理策略限制 file://，未验证直接双击打开。未部署生产。
