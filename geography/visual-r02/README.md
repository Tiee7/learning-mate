# 七下 06–10 区域观测手册

**R02 待音频**。这是独立的内部教学原型与画面预检。旧稿修复建议、时间码、音频摘要和逐段映射只在私有交接包。R01 未通过复核前不派录 R02。没有新音、视频、公开部署或改动原片。

参看[来源与查重](SOURCES.md)及[测试记录](CHECKS.md)。在本目录用 Node 24 执行下列命令。运行后访问回环地址下的 `/#q706` 至 `/#q710`。可独立生成单文件，无需服务器参与课程操作。

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
python -m http.server 3108 --bind 127.0.0.1 --directory public
# 另开终端，可选
node build.cjs /tmp/r02-offline.html
npm test
python browser.py
python browser.py --offline /tmp/r02-offline.html
npm run stills -- /tmp/r02-inspection
```

同一套图表用于网页和 Remotion。选站点、拖月份、切气温与降水，展开逐月表。另有冬夏温差、运河限制、季节雨量、价格风险和地理隔离案例。页首“先答题”可隐藏讲解、合计和实验。练习不存储分数，跨课时清空。五个 Remotion 构图每个检查 1 月、7 月与结论页，仅写出 1920×1080 PNG，拒绝覆盖同名样帧。预检时轴按月展开，与音轨无关。

## 复算

需要 Python 3.11+、pyshp 2.3.1、Shapely 2.1.2，浏览器回归用 Playwright 和无头 Chromium，可设置 CHROMIUM。将来源表中 10 份站点页保存为五位站号加 .html，原页 CSV 下载保存为五位站号加 .csv，陆地原包保存为 land.zip。将 SOURCES_DIR 指向这些文件所在目录，MRCLOUD_GEO 指向固定修订的 geography 目录。

```sh
python extract.py "$SOURCES_DIR" "$SOURCES_DIR/land.zip" --check
python data_check.py "$SOURCES_DIR"
python overlap.py
```

## 私有核听页

review.html 是模板。review.py 校验私有清单的区间首尾连续、标识不重复、替换建议非空等，再生成本地核听页。输入和输出均应在仓库外。核听页按 SHA-256 识别原 MP3，在本机内存解码，按切口或上下文播放，不提供合成、导出或自动放行。原音校验需要支持 Web Crypto 的环境。

```sh
python review.py "$PRIVATE_DIR/segments.json" "$PRIVATE_DIR/review-ready.html"
```
