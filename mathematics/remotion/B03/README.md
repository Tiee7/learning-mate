# 七上数学 B03 · Remotion 云端工程

[逐课复听和删剪记录](../../reviews/B03-v1/README.md) · [原音校验值](../../reviews/B03-v1/SHA256SUMS) · [归档清单](../../reviews/B03-v1/manifest.json) · [已验成片](https://github.com/Tiee7/mrcloud/tree/1b25aa6799a158001c46dd12b6b0b66da1b7dc2d/mathematics/episodes/B03-v1)

本工程只读取经复听的原录音。没有配音模型调用。保留相邻 B01 的排版组件及播放器模板。运行环境为 Node 24、Remotion 4.0.553、React 19.2.4、Linux Chromium 156、FFmpeg 7.1.5、Noto Sans CJK SC、Noto Serif CJK SC、Python 3、NumPy。播放器回归另需 Playwright。

## 重现

从本目录执行。IN 为授权输入目录，含 EPM011.mp3 至 EPM015.mp3 和相应 EPM011.txt 至 EPM015.txt。每个 UTF-8 文本取原生文档“口播正文（录音定稿）”之后、“屏显文案与公式对照（不念）”之前的段落。保留原标点和“（题后停顿思考 5 秒）”等标记，逐段去除首尾空白。脚本核对 MP3 与去换行正文指纹。OUT、ARCHIVE 指向新的独立路径，资料和产物均放在仓库外。已存在的 MP4 不会被覆盖。

```sh
export IN=/path/to/originals OUT=/path/to/new-render ARCHIVE=/path/to/new-package
export CHROME=/usr/bin/chromium
npm ci
python3 -B prepare.py
npm test
node render.mjs --check
sh all.sh
node archive.mjs
python3 -Bu player_test.py "$ARCHIVE"
(cd "$ARCHIVE/mathematics/episodes/B03-v1" && sha256sum -c SHA256SUMS)
```

在无私有输入的环境中使用 `env -u OUT npm test` 检查纯数学关系、版面数据和时序样本。已有原版输出时可用 `CHECK_RELEASE=1 npm test` 逐条核对视频、字幕散列和清单。跨机器编码器或字体差异会影响媒体文件散列。

## 生产和校验

1. `prepare.py` 原录音时间对应语句编号。第 11、12、15 课仅剪去勘误表对应从句。第 13 课在 01:18.181 前后各 6 毫秒处理静段短响。第 14 课声音不变。母版统一补 0.75 秒尾静音。
2. `plan.mjs` 的 103 个场景与五处跳转均采用成片时间。`time.mjs` 逐帧求状态，静止且字幕、倒计时、章节等字段完全相同的相邻帧才会合并。四课约 5 秒、第 14 课约 3 秒的题后思考期间显示原题。
3. `arithmetic.jsx` 计算有理数除法、分数倒置和括号底数。倒置进行中只显示箭头，完成后再显示等号。`digits.jsx` 绘制小数点跨位、同尺度区间、连续进位和四进制占位。数字关系均可按公式重算。
4. `public/window.png` 是本批实际使用 image_gen 生成的原图。左侧蛋糕用于第 11 课，右侧自行车用于第 15 课片尾。程序仅通过固定窗口取景，不把插画用作数值测量依据。
5. `render.mjs` 用隔离云端 Chromium 驱动 Remotion。`encode.mjs` 以 BT.709 电视范围输出 1600 × 900、25 fps、H.264 加单声道 48 kHz AAC。`verify.py` 独立核对样本区间、音画时差、静段、编码前后相关性和每帧亮度误差。
6. `archive.mjs` 只打包与验件清单相符的五条成片、字幕、设计卡、按字幕整理的文本、播放器和校验文件。解压后保留邻接的五个课号目录，可在解压根目录开启本地 HTTP 服务访问 `mathematics/episodes/B03-v1/index.html`。`player_test.py` 在隔离回环服务检查全部跳转。
