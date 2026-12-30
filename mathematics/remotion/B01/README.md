# 七上数学 B01 · Remotion 复现与审校

对应第一章 1.1 至 1.2.4。开篇疑问、练习题、答案与预告见[原始备料](../../batches/B01.md)，录音复核与预告勘误见 [V2 复听单](../../reviews/B01-v2/README.md)。只接收已通过复听的五条 V2 原声。程序没有调用配音、转录或生成音乐的接口。

## 运行

复核环境为 Linux、Node 24、Chromium 156、Noto Sans CJK SC、Noto Serif CJK SC、Python 3、NumPy 2.3.5 及 FFmpeg 7.1.5。默认 Chromium 位于 /usr/bin/chromium，可用 CHROME 另指。执行目录为本文件所在目录。

1. 将已授权、与 [SHA-256](../../reviews/B01-v2/SHA256SUMS) 匹配的五份 MP3 放在仓库外，按 EPM001.mp3 至 EPM005.mp3 命名。把五份 Gemini V2 文档的“口播正文（录音定稿）”正文同名保存为 UTF-8 .txt，保留思考提示和标点，排除标题、录音说明与屏显表。桌面试听可直接打开成片。不具备源轨授权时仅运行不依赖输入的测试。
2. 选用新的私有输出目录。输出包含自检用语音副本、字幕和中间帧，不要整体提交。命令中的示例路径需替换为实际位置。

```sh
npm ci --no-audit --no-fund
npm test
export IN=/path/to/approved
export OUT=/path/to/new-private-output
python3 captions.py
npm test
node render.mjs --check
node render.mjs
OPENBLAS_NUM_THREADS=1 python3 verify.py
```

可在 render.mjs 或 verify.py 后列课号，例如 `node render.mjs 3 4`。正式成片使用 FFmpeg 的拒绝覆盖模式。另起版本须创建新输出目录，防止旧帧混入。渲染前检查字体和源稿标点，通过后检查课程目录下的 qc.json 与 EPMnnn-v2.mp4。源轨变化必须重新听音与定位，不能直接替换哈希。

## 设计与测试

- 精确动态图仅含等距尺、分组计数器、数卡、数轴和坐标点。没有人物、情景插画或额外素材。React 以相同坐标系绘制点、量段和文字。水尺移动时水面不动，0 至 1 四等分时为四段五线。EPM003 比较两种密度时，−5/2 固定在横坐标 340。EPM004 先合为原点，预告中再分开。EPM005 列出三问的不同条件，跨零时距离非负。
- plan.mjs 以源轨秒数定义场景。captions.py 按原始定稿分句及复听定位，补记少量实听语气词。题后加 5 秒思考和片尾 0.8 秒余量。第 4、5 课仅对无语音间隙中的轻响作衰减，范围不越过两端各 80 毫秒的保护区。源声速度、音高和有声样本不变。
- time.mjs 遍历每个 25 fps 帧。画面状态完全相同才复用上一帧，包括字幕、动作参数与思考倒数。Remotion renderFrames 实际生成所有变化帧。FFmpeg 从逐帧清单恢复停留时长，输出 1600 × 900 H.264、BT.709、AAC 48 kHz 单声道、内嵌中文字幕，并保留 SRT。音轨只映射原声处理副本。
- tests.mjs 分别验证源时序、预告、每一帧的复用条件、思考段不泄露答案、坐标、符号和题设变化。verify.py 完整解码音视频，比较每帧 160 × 90 亮度缩图与对应的实际渲染帧。JPEG 先换到与成片相同的 BT.709 色域和电视范围。每帧平均绝对误差阈值为 2 灰阶。另查源轨逐样本差异、留白、音画总长、AAC 解码与母版相关系数。画面内容和发音另行直接审看、复听，统计量不能判断数学表述或多音字。

## 归档和播放器

五课全部复核后，使用 `ARCHIVE=/path/to/new-archive node archive.mjs` 在空目录生成 24 个文件。包含五集视频、由实际字幕整理的口播文本、分镜时间表、SRT、选课页、清单和校验码，不带原始 MP3 或中间帧。核验方式如下。

```sh
python3 -B player_test.py /path/to/new-archive
cd /path/to/new-archive/mathematics/episodes/B01-v2
sha256sum -c SHA256SUMS
```

选课页位于 B01-v2/index.html，请保留相邻五个课号目录。浏览器限制本地文件时，可在 mathematics/episodes 下运行 `python3 -m http.server 3725 --bind 127.0.0.1` 后打开 [临时选课页](http://127.0.0.1:3725/B01-v2/index.html)。播放器测试使用仅绑定 127.0.0.1 的临时 HTTP 服务和新的无头 Chromium 进程，脚本退出时关闭服务。测试依赖 Python Playwright。
