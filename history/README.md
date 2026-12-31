# 云先生课堂 · 初中历史

[课程任务树与全部五课包](INDEX.md)　·　[首批资料](batches/H01.md)　·　[H01 五课复听与成片](review/H01-v4.md)　·　[H02 五课复听与成片](review/H02-v2.md)　·　[H03 备课包](batches/H03.md)　·　[跨册地图和研习](TRAILS.md)　·　[课程馆 r5 复核](review/R5.md)　·　[第三轮复核](review/ROUND3.md)　·　[史料与地图许可](review/RIGHTS.md)　·　[第二轮复核与试答](review/ROUND2.md)　·　[验收与复听规范](review/README.md)　·　[桌面实测](review/7B01-1366.png)　·　[手机地图](review/7B01-390.png)　·　[手机诊断](review/9B10-390.png)

本目录是独立静态教材，未改公共导航、其他学科或已发布视频。学习页包含 6 册、34 个教材单元、133 个课目，另设 29 个取证专题和 3 节跨册研习。默认从七下首课进入，七上保留整册复习入口。九下显示“目录暂编”。

## 运行

在 learning-mate 仓库根目录启动只读静态服务。

```sh
python3 -m http.server 4377 --bind 127.0.0.1 --directory history
```

在同一计算环境访问 [七下首课](http://127.0.0.1:4377/#7B01)、[七上考古活动](http://127.0.0.1:4377/#7A21)、[八上五四运动](http://127.0.0.1:4377/#8A11)、[八下改革起步](http://127.0.0.1:4377/#8B09)、[九上古代罗马](http://127.0.0.1:4377/#9A06)、[九下时事溯源](http://127.0.0.1:4377/#9B22)。地址片段固定用“年级 + A 上册或 B 下册 + 两位课号”。从仓库根托管时入口为 `/history/#7B01`。本分支没有部署到生产站点。

[隋唐分段读图](http://127.0.0.1:4377/#M01)可在开渠、改元、作诗、缔盟与立碑等 12 个节点间切换。试用[口岸与条约](http://127.0.0.1:4377/#T12)对照北京签约与天津开埠，用[一战与山东问题](http://127.0.0.1:4377/#T26)辨别 1919 年 5 月与 6 月的事件。[北京与小岗](http://127.0.0.1:4377/#T28)比较合同和会议的先后，[国名与文件年代](http://127.0.0.1:4377/#T29)区分实物税决议和国际组织文件。按材料选课签，再判断哪项推论成立，错题可单独重做。切换时间线范围可以浏览全部专题。

页面不需要构建或登录。练习进度和错题只保存在当前浏览器的 localStorage，不支持跨设备同步。受限环境不允许写入时使用当次页面内存。除主动打开出处与原片外，学习页不请求站外服务。

1. 从各课核心问题进入，先读史事与证据转述，再判例题中的说法。展开分析可看修正范围。点“还需查什么证据？”可查每课的取证建议和材料类型。页面下方的“知识关联”可回到前置课或跳到实际应用课，六册共 132 条先修关联。“知识图谱”可比较同题各课，并查找到另一课的阅读路径。图谱有 231 对不同课目相连，一对课可以有多种关系。
2. 点击地图地点、课签、时间卡或移动滑杆，按本册事件时间浏览。逐点标出年代精度和用途。可用左右键或按钮逐项看，地图下方有本单元的三项排序练习。可在全球与单元间切换，点“进入第几课”才切换正式学习章节。间距不代表时长。时期重叠时排序仅为阅读便利，排序值不作为史实显示或判分依据。
3. 前置诊断按概念关联回到较早课目。五级练习依次辨年代、地点、材料、证据边界、交叉判断。A 组正向识别，B 组换方向追查证据。每种方式可单独订正，每级任一组答对就计入单课完成。两组五级累计 1,330 个出题位置，另有 133 个前置诊断。题目会复用课内史实与材料，不作为独立真题计数。
4. 通关含 133 道独立应用题和 34 组排序，按单元提交。须答对本单元全部题目和最后的排序才通过，另报首次答对数。刷新后回到通关页可续答，从应用错题单独重入则需要补齐整组。旧版通过记录单独保留。
5. 跨册研习把两份证据放在一起，比较[良渚与印加的工程](http://127.0.0.1:4377/#R1)、[蔡伦与瓦特的改进](http://127.0.0.1:4377/#R2)、[政策目标与结果](http://127.0.0.1:4377/#R3)。每课包括诊断、五级 A/B 两组练习、解析和错因。各级任一组通过即可，诊断单独记录。它们是原创复习课，不占教材课号。

## 版本、证据与核查边界

采用六三制统编教材。单元显示教学简称，逐课保留教材课号、具体题名、知识点、前置、误区、材料出处、下一课、素材提示及制作状态。依据[教育部通知](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html)及[义务教育历史课程标准（2022 年版）](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582345700037.pdf)，内容按课标主题归类，具体映射是教学判断。印刷页 12—14、19—20、24—25、29、32—33、36—37 分别对应相关内容要求，PDF 页序比印刷页多 7。主题跨页时应读相邻页。活动课除内容条目外还涉及学业要求与跨学科主题。

| 册 | 单元 / 课目 | 目录与范围核对 | 仍需核对 |
|---|---|---|---|
| 七上 | 4 / 21 | 2024 秋。[人教社修订说明](https://www.pep.com.cn/bks/zxxjcjx/jcb/202504/W020250417349110324283.pdf)及[教学目录](https://www.renjiaoshe.com/p/582611.html)，交叉核对原片。 | 旧片若只覆盖某一小节，不能替代整课。第 21 课活动为数字补充。 |
| 七下 | 3 / 22 | 2025 春。[新教材试教](https://www.pep.com.cn/xw/zt/hd/sktbjc/jcsy/202606/t20260610_2006778.html)、[中国地图出版社配套目录](https://www.ditu.cn/dtkczy/dtsls/202502/08/1562676311596900595.html)及[含活动课的教学目录](https://www.renjiaoshe.com/p/583410.html)。 | 未逐页核印本。贞观、开元分课，不能套旧版课号。 |
| 八上 | 7 / 22 | 2025 秋。[配套图册](https://www.ditu.cn/dtssy/dtsjxtc/tbbczlsdtc/tbbczlsdtcdyfc/202607/14/1662676311596901924.html)及[教学目录](https://www.zxls.com/Category_5972/Index.aspx)。第 4、5、6、9、10、11、17、21 课穿插工业、教育、生活变迁。 | 印本版权页待核。第四单元名称在图册与教学目录有“开始”和“兴起”差异。 |
| 八下 | 7 / 24 | 2026 春。2025 年 10 月第 1 版，ISBN 978-7-107-40581-5，见[预览](https://zy.21cnjy.com/25079172)及[印制公示](https://www.hnxhp.cn/news_details/231.html)。 | 印刷批次和正文未逐页验证。 |
| 九上 | 7 / 22 | 2026 秋。[配套图册](https://www.ditu.cn/dtssy/dtsjxtc/tbbczlsdtc/tbbczlsdtcdyfc/202607/14/1662676311596901932.html)和[人教社活动说明](https://www.pep.com.cn/xw/zt/hd/12/zbtjc/202412/t20241226_1997687.html)。 | 活动课仅研习歌词创作、谱曲、传播的年代与历史语境，未提供歌曲或歌词。 |
| 九下 | 6 / 22 | 按[修订教学目录](https://www.zxls.com/Category_6144/Index_2.aspx)暂编，[人教社试教说明](https://www.pep.com.cn/xw/zt/hd/sktbjc/jcsy/202606/t20260610_2006777.html)用于核对部分课序，[末单元资料](https://zy.21cnjy.com/26736621)仅作旁证。 | 未确证最终纸本。第 18 课的“和奋起”与“与奋起”并见，详见[试教材料](https://www.pep.com.cn/xw/zt/hd/sktbjc/jcsy/202606/t20260610_2006786.html)。第 19—22 课也待复核。 |

[逐课证据](INDEX.md)包含古籍整理本、官方文件、博物馆或研究机构解说、配套教辅。摘要均为教学转述，图录说明、后世叙述和原始记录须区分。外链存在访问限制，编译检查仅保证链接结构，不保证实时可访问。材料误区按可能混淆的概念设计，未统计各地考试频次，也没有把原创题标成中考真题。

### 复用与差异

- 开工基线为 [learning-mate 371d135](https://github.com/Tiee7/learning-mate/tree/371d1358d472dbe91912e9311b3ae434d46ab80e)，原内容为地理。历史专属分支仅新增本目录。
- [mrcloud 的七上归档](https://github.com/Tiee7/mrcloud/tree/522dfffeccebf8eb6860fe92d85edcc921db0ca3/history)有 12 节知识课和 1 节答题课，已核目录、章节 JSON、覆盖表与[13 集画面修订提交](https://github.com/Tiee7/mrcloud/commit/522dfffeccebf8eb6860fe92d85edcc921db0ca3)。沿用修订后成片链接和原有简牍标识，未重新生成这些资源。历史逐图审查原表未定位，未复验全部镜头和音轨。原第 12 集已衔接 581 年与 589 年，第 13 集只作为方法课。其材料表把商鞅变法指向第 7 课，按新版第 6 课修正映射，原片不动。
- 已只读核对七下至九下旧合讲稿 34 集的目录及覆盖索引，按册为 6、6、7、7、8 集。原 113 个课点采用九下 23 课的旧目录。原件保留，不上传私人稿件。新九下第 9、10 课与旧稿相应主题对调。旧 19 的非殖民化对应新 19，旧 20 的世贸组织、联合国分入新 20、21，旧 21、22 的格局与社会议题分入新 20、21，旧 23 对应新 22。此为主题衔接，不能据此认定新旧章节完全等价。
- 仅参考 [xiaoyang111222/cn-math-taxonomy 的初中历史范围说明](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/64a16147a8e5def12e77d294da428a672781e772/README.md)及 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。参考说明使用旧九下，计 134 课点。本目录独立按教材归类、撰写材料与命题，没有导入该项目数据、先修边或题库。该项目的非商业许可不当然授权商业再利用。
- `river.png` 来自本轮图像生成模型，仅作装饰性河港情境画，无史料效力。地图使用 [Natural Earth 公有领域](https://www.naturalearthdata.com/about/terms-of-use/) 1:110m land 4.1.0，`tools/land.py` 从原始 shapefile 提取经纬度。无政区线，不表达历史疆界、行军路线或精确遗址范围。课内坐标是现代约位，部分指都城、发现地或人物家乡，按文字标签理解。近点可能合并显示，可用下方课签逐一选择。制作正式历史地图前需对照相应版本教材图册复核。

## 制作顺序

七下至九下 112 个课目与 3 节跨册原创复习课共 115 项，按五课分为 H01—H23。H23 的后三项单独标为选用的跨册专题。首包手工编写，后续包由数据与原创题型生成。所有包均为备课资料。首批已完成[五课独立复听和无背景音乐成片双归档](review/H01-v4.md)。第 1、5 课用 v4，第 2—4 课保留 v3。[H02 五课](batches/H02.md)已全量复听，[第 6、10 课采用 v2，第 7—9 课沿用 v1，五片均已双归档](review/H02-v2.md)。[H03 备课包](batches/H03.md)已补充史料、发音、作答留白和独立新题，尚未启动，待总调度派发。详见[审查与交接](review/README.md)。

## 开发与测试

在本目录执行。仅浏览器测试依赖 Playwright 与 Chromium，可通过 CHROMIUM_PATH 指向云端浏览器二进制。测试启动临时只读回环服务，结束自动关闭。

```sh
node tools/compile.cjs
node tools/check.cjs
node tools/blind.cjs score 20261231 < review/blind-final.txt
node tools/blind-order.cjs score < review/blind-order.txt
node tools/blind-workshops.cjs score < review/blind-workshops.txt
node tools/blind-topics.cjs score < review/blind-topics.txt
node tools/blind-places.cjs score < review/blind-places.txt
node tools/check-explore.cjs
node tools/blind-r5.cjs score < review/blind-r5.txt
node tools/check-r5.cjs
node tools/check-audio.cjs --test
node tools/check-h02.cjs
node tools/check-h03.cjs
node tools/browser.cjs
```

`g7.js`、`g8.js`、`g9.js` 保存逐课内容和核对链接。`course.js` 设置版本映射、课标、原片与前置关系，`exercises.js` 负责变式与判分。查阅 `evidence.js` 的取证建议、`inquiries.js` 的地点用途与通关题、`chronology.js` 的排序任务和解释。`tools/compile.cjs` 从本地内容生成 INDEX、TRAILS、SOURCES、references 和 H02—H23，保留手工编写的 H01。修订后应重编译再运行检查。`connections.js` 和 `scenes.js` 存放各专题与分段节点，`explore.js` 负责学习路径与材料任务，`workshop-tasks.js` 存放跨册变式。可设置 `CAPTURES=review EXPLORE_CAPTURES=review` 重新截取十二幅页面证据。复测原音需另备 FFmpeg、FFprobe 和授权原件，详见[首批听审](review/H01-v4.md)与[第二批听审](review/H02-v2.md)。
