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

## 第二轮九下核验

2026-12-30 UTC 复查人教社[九上配套页](https://www.pep.com.cn/zslth/yyptzy/czyy/9s/)，标题为“九年级上册”。按同系列路径探查[九下路径](https://www.pep.com.cn/zslth/yyptzy/czyy/9x/)及其 [index.html](https://www.pep.com.cn/zslth/yyptzy/czyy/9x/index.html) 时，两个响应的 HTTP 状态都是 200，正文标题却均为“404错误页面”。两者不能作为九下目录证据，也不能据此断言该册不存在。按候选单元名查找未取得可核对版权页和目录的出版社或国家平台原件。

[人教社教材介绍](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202510/t20251024_2004130.html)提供结构边界。[第三方分册页](https://www.easethework.com/book/RJG9Xbook.html)、[单元资源汇总](https://www.51jiaoxi.com/album-157887.html)和[第五单元教学资料](https://zy.21cnjy.com/26798065)仅作候选题名与语法方向交叉定位。B43–49 的练习情境、话轮、原题和解析均为自编，保留待核标记。B42 末尾衔接 B43 的预告也要随出版方信息复查。

## 英语用法与音标复查

- 文章、题目和提示由本项目原创。语法参考 [Cambridge 情态动词及不定式](https://dictionary.cambridge.org/grammar/british-grammar/infinitives-with-and-without-to)和[动词搭配](https://dictionary.cambridge.org/grammar/british-grammar/verb-patterns-verb-infinitive-or-ing)。逐章审查摘要见 [REVIEW](../audit/REVIEW.md)。
- 通过剑桥词典公开的发音页核读下列 69 个条目显示的标音。用词性、重音标记、词首辅音、元音或词尾核对课程所涉及的目标音。部分网页把音标拆成多个标签，以下只索引词条，不汇编词典数据。屈折词尾结合词干及词形规则判断。未下载或试听词典录音，也未收到用于复听的 Gemini 音频。复听依据另见 [AUDIO](../AUDIO.md)。

**七年级**　[this](https://dictionary.cambridge.org/pronunciation/english/this)、[these](https://dictionary.cambridge.org/pronunciation/english/these)、[thirteen](https://dictionary.cambridge.org/pronunciation/english/thirteen)、[thirty](https://dictionary.cambridge.org/pronunciation/english/thirty)、[between](https://dictionary.cambridge.org/pronunciation/english/between)、[subject](https://dictionary.cambridge.org/pronunciation/english/subject)、[can](https://dictionary.cambridge.org/pronunciation/english/can)、[can't](https://dictionary.cambridge.org/pronunciation/english/can-t)、[fifteen](https://dictionary.cambridge.org/pronunciation/english/fifteen)、[fifty](https://dictionary.cambridge.org/pronunciation/english/fifty)、[fourth](https://dictionary.cambridge.org/pronunciation/english/fourth)、[fifth](https://dictionary.cambridge.org/pronunciation/english/fifth)、[elephant](https://dictionary.cambridge.org/pronunciation/english/elephant)、[giraffe](https://dictionary.cambridge.org/pronunciation/english/giraffe)、[mustn't](https://dictionary.cambridge.org/pronunciation/english/mustn-t)、[once](https://dictionary.cambridge.org/pronunciation/english/once)、[twice](https://dictionary.cambridge.org/pronunciation/english/twice)、[rice](https://dictionary.cambridge.org/pronunciation/english/rice)、[rise](https://dictionary.cambridge.org/pronunciation/english/rise)、[running](https://dictionary.cambridge.org/pronunciation/english/running)、[weather](https://dictionary.cambridge.org/pronunciation/english/weather)、[think](https://dictionary.cambridge.org/pronunciation/english/think)、[visit](https://dictionary.cambridge.org/pronunciation/english/visit)、[play](https://dictionary.cambridge.org/pronunciation/english/play)、[watch](https://dictionary.cambridge.org/pronunciation/english/watch)、[read](https://dictionary.cambridge.org/pronunciation/english/read)。

**八年级**　[beach](https://dictionary.cambridge.org/pronunciation/english/beach)、[ship](https://dictionary.cambridge.org/pronunciation/english/ship)、[food](https://dictionary.cambridge.org/pronunciation/english/food)、[put](https://dictionary.cambridge.org/pronunciation/english/put)、[bird](https://dictionary.cambridge.org/pronunciation/english/bird)、[about](https://dictionary.cambridge.org/pronunciation/english/about)、[day](https://dictionary.cambridge.org/pronunciation/english/day)、[light](https://dictionary.cambridge.org/pronunciation/english/light)、[soil](https://dictionary.cambridge.org/pronunciation/english/soil)、[spoon](https://dictionary.cambridge.org/pronunciation/english/spoon)、[stew](https://dictionary.cambridge.org/pronunciation/english/stew)、[week](https://dictionary.cambridge.org/pronunciation/english/week)、[win](https://dictionary.cambridge.org/pronunciation/english/win)、[wing](https://dictionary.cambridge.org/pronunciation/english/wing)、[listen](https://dictionary.cambridge.org/pronunciation/english/listen)、[people](https://dictionary.cambridge.org/pronunciation/english/people)、[relax](https://dictionary.cambridge.org/pronunciation/english/relax)、[should](https://dictionary.cambridge.org/pronunciation/english/should)、[myself](https://dictionary.cambridge.org/pronunciation/english/myself)、[ourselves](https://dictionary.cambridge.org/pronunciation/english/ourselves)、[although](https://dictionary.cambridge.org/pronunciation/english/although)、[thunder](https://dictionary.cambridge.org/pronunciation/english/thunder)、[surprised](https://dictionary.cambridge.org/pronunciation/english/surprised)、[surprising](https://dictionary.cambridge.org/pronunciation/english/surprising)、[volunteer](https://dictionary.cambridge.org/pronunciation/english/volunteer)、[since](https://dictionary.cambridge.org/pronunciation/english/since)。

**九年级**　[used to](https://dictionary.cambridge.org/pronunciation/english/used-to)、[encourage](https://dictionary.cambridge.org/pronunciation/english/encourage)、[improve](https://dictionary.cambridge.org/pronunciation/english/improve)、[memory](https://dictionary.cambridge.org/pronunciation/english/memory)、[invent](https://dictionary.cambridge.org/pronunciation/english/invent)、[launch](https://dictionary.cambridge.org/pronunciation/english/launch)、[rhythm](https://dictionary.cambridge.org/pronunciation/english/rhythm)、[athlete](https://dictionary.cambridge.org/pronunciation/english/athlete)、[celebrate](https://dictionary.cambridge.org/pronunciation/english/celebrate)、[celebration](https://dictionary.cambridge.org/pronunciation/english/celebration)、[clue](https://dictionary.cambridge.org/pronunciation/english/clue)、[gallery](https://dictionary.cambridge.org/pronunciation/english/gallery)、[recycle](https://dictionary.cambridge.org/pronunciation/english/recycle)、[reuse](https://dictionary.cambridge.org/pronunciation/english/reuse)、[graduate](https://dictionary.cambridge.org/pronunciation/english/graduate)、[promise](https://dictionary.cambridge.org/pronunciation/english/promise)、[necklace](https://dictionary.cambridge.org/pronunciation/english/necklace)。
