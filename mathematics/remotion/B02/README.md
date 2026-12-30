# 数学 B02 · 有理数与运算

为 EPM006–010 制作的 Remotion 工程。参考[批次原备料](../../batches/B02.md)和[原音复听记录](../../reviews/B02-v1/README.md)。只接收已核对指纹的五个 Gemini 原始 MP3 和对应口播正文，不连接配音平台。发布包含无配乐 MP4、SRT、按字幕顺序整理的文本、课程设计卡和本地选课页。

## 输入与重现

云端实测环境为 Node 24、Remotion 4.0.553、React 19.2.4、Linux Chromium 156、FFmpeg 7.1.5、Python 3 和 NumPy。需要 Noto Sans CJK SC 与 Noto Serif CJK SC。选课页测试另需 Python Playwright。请同时保留相邻 B01 工程。本批只读复用其中的排版组件、数轴和选课页模板。

授权的离线输入目录包含 EPM006.mp3 至 EPM010.mp3，另有相应课号的 UTF-8 文本文件，如 EPM006.txt。从每份配套稿提取“口播正文（录音定稿）”之后至“屏显文案与公式对照（不念）”之前的原段落，保留原标点和“（停顿思考 5 秒）”等标记，不添加标题、表格、段首空格。五条音轨按 [SHA-256](../../reviews/B02-v1/SHA256SUMS) 核对。正文去除首尾空白和换行后也核对散列。未在公开源码中收录原始稿件和音频。

在本目录执行，IN 指向原件，OUT 和 ARCHIVE 各指向新的独立输出路径。三个路径均置于代码仓库以外。

```sh
export IN=/path/to/originals OUT=/path/to/new-render ARCHIVE=/path/to/new-package
export CHROME=/usr/bin/chromium
npm ci
python3 -B prepare.py
npm test
node render.mjs --check
sh all.sh
node archive.mjs
python3 -B player_test.py "$ARCHIVE"
(cd "$ARCHIVE/mathematics/episodes/B02-v1" && sha256sum -c SHA256SUMS)
```

检查已归档的同一版 MP4 时可在渲染后另执行 `CHECK_RELEASE=1 npm test` 逐项核对视频散列。其他机器重新编码可能产生不同的二进制文件。只做数学与时序回归时，可不设置 OUT，执行 `npm ci` 和 `npm test`。这时以固定时间样本检查，不能代替带原音的成片复核。单课重现可在已准备的新目录内依次执行 `node render.mjs 7` 和 `python3 -B verify.py 7`。编码拒绝覆盖已存在的 MP4。

## 核查点

- `prepare.py` 用交付稿的句段和实听定位的时间组织字幕。EPM007 移动 4.356 秒安静段。其余人声原样保留。处理仅发生在输出母版中。
- `plan.mjs` 列 102 个场景。每课提供开场、重点、练习、答案、预告五处跳转。题干和倒计时单独检查，直到留白结束才出现答案。题后按 3、5、5、5、5 秒安排。
- `time.mjs` 和 `line.jsx` 计算等距数轴、方向以及终点。数轴每单位细分四份时，−7/4 在原点左边第七格。位移由起点加有向增量计算。
- `panels.jsx` 使用整张带符号数卡换位，每次沿上下两条路径错开。验证两种间距各 1,001 个位置。温度刻度每摄氏度 32 像素，负初值到正末值经 0 分两段。乘积判断穷举 −4 至 4 的三因数共 729 种输入，含零因数。
- `public/winter.png` 为本批调用 image_gen 生成的冬景原图，只作第 8 课预告与第 9 课开头的情境插画。数值、刻度、文字、位移和公式均由程序精确排版，插画不提供测量数据。
- `render.mjs` 按 25 fps 计算每帧状态，只合并完全相同的相邻状态。每次变化都用 Remotion 渲染。编码显式从全范围 JPEG 转换至 BT.709 电视范围，输出 1600 × 900 H.264 及单声道 AAC。无配乐或额外语音。
- `verify.py` 对音频剪辑做逆变换并逐样本核对原音，校验编码后音画时长、静段与波形相关性。逐帧对照预期帧在同一色彩空间的 160 × 90 灰度缩图，检查停留时长和画面内容。字幕和读法仍需直接抽看、听辨。
- `archive.mjs` 只打包通过检查的五条视频及配套资料。`player_test.py` 仅使用隔离的回环 HTTP 服务，检查 360 × 780、1440 × 960 两种视口下全部标题、时长和 50 次跳转。生成包保留相邻课号目录，在解压根目录启动本地 HTTP 服务后访问 `mathematics/episodes/B02-v1/index.html`。
