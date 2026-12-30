# 亚洲五课 · R01 无声课堂预览

独立预览目录，不挂公共导航，不发布站点。按原七下稿序覆盖亚洲河流、亚洲人口、日本工业、东南亚海峡和印度季风。另有五道原创迁移题，题干和选项未绑定原稿。读图依据、模型假设、版本、数据下载和适用限制见 [SOURCES.md](SOURCES.md)。

## 观看与操作

交付包内的 HTML 已内嵌程序、图像和数据，可解压后在支持 JavaScript 的现代浏览器打开。浏览器禁止本地文件脚本时，可在受信的本地静态服务中打开。进度只存本浏览器，未启用存储时会在刷新后丢失。资料链接需联网，课堂操作本身无需联网。

| 合辑时间 | 操作建议 |
|---|---|
| 00:00 | 转动地球，选择四组河段，观察总体流向与内流例外 |
| 00:26 | 固定 12 万人，增加面积，随后保持面积增加人口 |
| 00:52 | 将进口比例调至 59%、60%、61%，看两地成本何时相等 |
| 01:18 | 对照马六甲、新加坡、巽他三处水道的相对位置 |
| 01:44 | 对比 7 月和 11 月的双站降水量，再展开逐月表格 |

页面以动手实验为默认入口。点击“观察插画”看情境引导，点击“独立作答”完成测验。小屏可以放大图表后左右移动。每次答错有针对性提示，可复答。原稿自标人教版，湘教编号表示已有任务的主题交集。

## 从源码复现

本目录为单独的 npm 项目。Node 24、FFmpeg、Chromium、Noto Sans CJK SC。浏览器测试需要 Python Playwright。离线包和渲染件输出到仓库之外的新目录。生成单文件或预览时，若目标文件已有内容则拒绝覆盖。示例路径须更换为实际私有工作区。

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm test
python browser.py
node offline.cjs /private/r01.html
python browser.py --offline /private/r01.html
node render.cjs /private/proofs stills
node render.cjs /private/previews video
python audit_video.py /private/previews
```

如需通过本机回环地址打开源版，可在构建后运行 `python -m http.server 3108 --bind 127.0.0.1 --directory public`。默认浏览器路径为 /usr/bin/chromium，亦可用环境变量 CHROMIUM 指定。复核地理数据使用 Python、pyshp 2.3.1、Shapely 2.1.2 及来源表中的六个文件，运行 `python extract.py /private/source --check`。无须重新下载数据即可运行演示。

- model.cjs 存课程要点、练习、模拟公式和时间状态。geo.json 为可复算的自然地理与测站数据。
- Panels.jsx 共用于离线页面和 Remotion。app.jsx 负责输入、反馈和本地进度。public/art 是五张模型生成原图。
- film.jsx 注册五个 1280 × 720、24 fps、26 秒的预览合成。每课前 4 秒提示问题，后续 12 秒演示，5 秒留题，最后 5 秒解析及预告。只用程序绘制数据图和球面投影，未将插画扭曲成运动效果。
- render.cjs 仅启动本地无声预览，和正式制片工程分开。不读取声音、旧稿或验收单。不会自动上传、部署或改动旧集。

## 质量状态

[验收记录](CHECKS.md) 仅适用于这轮无声预览。正式课仍须独立核查图例、出版用图要求、画面与返修音频、字幕和整批听审记录。预览没有分配任何正式集号。
