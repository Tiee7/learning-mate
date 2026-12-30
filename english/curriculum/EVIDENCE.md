# 英语版本核对与取材边界

核对时间为 2026-12-30 UTC。核验对象为人教版六三学制普通本。现有练习库指向人教新七上 Unit 1，因而沿这一系列编排，不推断具体学校领用印次。

## 一手依据

1. 教育部[国家课程教学用书目录，印刷页 6](https://www.moe.gov.cn/srcsite/a26/s8001/202408/W020240805496325238752.pdf#page=6)列明刘道义、郑旺全主编，人民教育出版社《义务教育教科书·英语（配有听力材料）》，范围为七上至九下。不要与相邻大字版、五四学制混排。
2. 人教社[第十二套义务教育教材](https://www.pep.com.cn/xw/zt/hd/12/)说明 2024 年秋从起始年级开始使用。[初中英语教材结构](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202510/t20251024_2004130.html)确认六册、44 个正式单元、七上另有 3 个预备单元，九下另有 2 个选学戏剧。正式单元 A 侧重听说，B 侧重读写。教材中的项目、拓展阅读及戏剧属选学。本项目每章五节、写作任务和通关顺序均为教学设计，不是出版社规定课时。
3. [教育部课标通知及附件 6](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html)。核读[英语课程标准 2022 年版 PDF](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf#page=26)扫描页。此份文件 SHA-256 为 `59ec3971e0dbd6ca487c4e4972cbc80effaf2fd62418d07e5f62c6698fa222fb`。PDF 序号比下表标注的纸面页码多 7。此核对不代表已逐条核完所有后续修订。

|学段证据|本项目落实方式|尚待补证|
|---|---|---|
|表 9–13，印刷页 19–23|把语音、词义、语法形式与意义、语篇衔接、情境语用放进例句及任务。预备篇字母属于小学知识回顾。|未核全套词表、全部语法附录和所有习惯用语，不能把课次数当作词汇量。|
|表 17，七年级，第 27–28 页|识别日常问答意图，从提示和微文提取关键信息，完成便条、简介和经历短文。|真实收听、同伴交互、长文和课外阅读量未测。|
|表 18，八年级，第 28–29 页|比较事实和意见，寻找转折和时间证据，重述与修改。|连续语篇、写作修订过程及口语流畅度需教师观察。|
|表 19，九年级，第 30–31 页|跟踪条件和因果、比较说话人立场，复述他人看法，按线索改写情节。|不把三级+一概列为必修；未核验独立讨论、综合写作或真实语音。|

## 每册定位

下列“目录”均为人教社同系列配套资源页。实际核对了 HTML 的章节标题和次序，没有下载这些教材录音或搬运正文。下列“辅助”是第三方栏目定位线索，只用于交叉核对所教语法，不能据此推定最新版权页。

|册|位置与批次|目录|辅助|
|---|---|---|---|
|七上|预备 1–3 与正式 1–7，B01–10|[人教七上](https://www.pep.com.cn/zslth/yyptzy/czyy/7s/)|[七上](https://www.easethework.com/book/RJG7Sbook.html)|
|七下|1–8，B11–18|[人教七下](https://www.pep.com.cn/zslth/yyptzy/czyy/7x/)|[七下](https://www.easethework.com/book/RJG7Xbook.html)|
|八上|1–8，B19–26|[人教八上](https://www.pep.com.cn/zslth/yyptzy/czyy/8s/)|[八上](https://www.easethework.com/book/RJG8Sbook.html)|
|八下|1–8，B27–34|[人教八下](https://www.pep.com.cn/zslth/yyptzy/czyy/8x/)|[八下](https://www.easethework.com/book/RJG8Xbook.html)|
|九上|1–8，B35–42|[人教九上](https://www.pep.com.cn/zslth/yyptzy/czyy/9s/)|[九上](https://www.easethework.com/book/RJG9Sbook.html)|
|九下|1–5 与选学戏剧 1–2，B43–49|人教只核到结构。未获得新版九下正式目录，全部候选暂停送配音。|[九下线索](https://www.easethework.com/book/RJG9Xbook.html)、[教学设计索引](https://www.21cnjy.com/special/b362058/)|

首批还比对了[预备篇教学设计](https://zy.21cnjy.com/21583726)和[拼写活动定位](https://zy.21cnjy.com/21180520)。九下仍须用正式目录、版本页及语法栏逐单元复核，再核对 B42 末课预告。九下戏剧仅借章节定位，案例另设舞台人物及事件。未混入旧人教九年级全一册。

`tests/content.py` 保存前五册目录标题的校验摘要，算法为 HTML 实体解码、按显示顺序以单个换行拼接、不添加末尾换行，再取 UTF-8 的 SHA-256。可将五个配套目录 HTML 置于仓库外，分别命名 `7s.html`、`7x.html`、`8s.html`、`8x.html`、`9s.html`，运行 `python3 -B tests/content.py --catalogs 目录路径` 进行实页比对。普通离线运行只核对已记录的摘要。

## 已有资源与去重

- [learning-mate 起点](https://github.com/Tiee7/learning-mate/tree/371d1358d472dbe91912e9311b3ae434d46ab80e)为地理站点，未见独立英语课件。新增文件都在 `english/`，未改公用导航和部署配置。
- [mrcloud 英语目录](https://github.com/Tiee7/mrcloud/tree/522dfffeccebf8eb6860fe92d85edcc921db0ca3/english)核对时为筹备页和目录说明。沿用其[归档约定](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/COURSE-STRUCTURE.md)。本轮没有写入其任何目录。
- 旧七上练习原型只有 Unit 1 的 68 道选择题，教材核验状态仍为 `pending_primary_text_check`。沿用原型的知识点、变式组、双轮练习与逐选项解释。[B04 接口和校验方法](../practice/README.md)可在有授权的本地环境复用已有题库。仓库不含该私有题库、私人网盘地址或任何合并结果。
- [xiaoyang111222/cn-math-taxonomy 项目说明](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/64a16147a8e5def12e77d294da428a672781e772/README.md)标明 CC BY-NC 4.0。仅看 README 的覆盖范围、听说缺口和旧九年级版本风险。未取其图谱、知识点表、题库、脚本、题号或先修边。课程围绕课标、出版社目录和原创场景重新编排，关联边为本项目教学建议。此记录不构成对第三方数据的商业授权。
