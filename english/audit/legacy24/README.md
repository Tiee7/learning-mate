# 旧稿 V2 · 24 课语法语音复核

[逐课问题与原稿定位](review.md)　[从 245 课查旧稿](by-course.csv)　[从 24 课查现有课堂](by-script.csv)

**可按段复用，不宜整套直接录制。** 逐行核读《初中英语核心语法与语音主线口播稿（第 1 课–第 24 课）》V2 精修定稿版。原件 97,935 字节、991 行，SHA-256 为 `6e1e5679c1dd496aee20b6175ea9e8d190ba0116f1feb30d88f7698a08e42337`。下文 G01–24 为本次核查的旧课索引，EN 为现行教材课号。两者不是同一课序。只收到 V2 文本，没有另外两版及这 24 课的可听录音。待听栏列出核听目标。没有改写原稿、调用配音或将原文与外部题库带入本分支。

## 如何使用

- 在 by-course.csv 查 EN 号，读“旧稿锚点”的 G 号和原始 Markdown 行号，再看“复用依据与缺口”。同一行列出当前知识点、备课包、R3 的正确填入、单元 L1–5 同序题、读说材料题名和单元交付。单元级别只作检索入口，不推断一题已覆盖全课。含答案的表仅供备课。
- 在 by-script.csv 查 G 号，先处理修订条件，再看同点课、支架课和段落行号。找到对应的 EN 后再从逐课表核对现有任务。每课五项口语练习依次为 R1–5，单元键入为 K1–5，阅读与对话为 W1–5，通关为 T1–3。完整材料见英语分支的 course.js 与该批知识包。
- **同点 97 课**有至少一个可核对的主要目标。**支架 103 课**仅有句型、发音或校对方法可借，保留 EN 自有交际、证据或写作任务。**无直接段 45 课**不强配旧稿。共 264 条 G↔EN 关联。计数包含九下 35 个候选课，仍不得据此送配音。仅有同点并不表示可以直接复用整条稿音。
- 例如 EN081 需 G01 L106 的词尾读音及 G17 L666 的变化规则，EN187 同时借用 G23 L909–910 判断连接词和语序。EN005 的便条排序、EN159 的文化外推、EN245 的戏剧伏笔均需独立活动。EN001 和 EN004 只有语调支架，旧稿不能替代实际问候对话。所有复用都需把原稿中承接前后课的话、题号、答案位置和场景按现行课序交回原制作方核实。
- 阅读教材只确定知识边界，原稿自报的“九年级全一册”与当前[人教六册基线](../../curriculum/EVIDENCE.md)不一致。原稿的旧单元号、内部标签和后续学期内容不能直接贴到学生页。保留当前活动，不按一篇旧稿再开一套同名课程。

## 录制前优先处理

1. **重审题 6 课**。G03 补各自所属条件。G05 的 A 和 D 均可能自然。G10 拆开教室家具和室外树的位置。G18 明说从现在起，去掉按时态排除 after 的做法。G22 让停止尝试与解出题的语义一致。G24 不能只凭最高级排除 which。原键留作取证，退修期间不用于自动判分。
2. **分层 5 课**。G08、12、17、20、21 分开基础与拓展，其他 13 课按逐课表修订。附录 4 印刷页 141 列一般现在、一般过去、一般将来、现在进行、过去进行、现在完成，过去完成仅作本项目拓展。页 138 说明加号为三级仅作理解要求，页 141–142 的非谓语 -ing、-ed 及主谓一致按此处理。限定性关系从句要求辨认并理解，勿把偏好教成唯一合法答案。附加问句也未单列为三级疑问句类型。
3. 原目录与各课注释都含 88 个不同内部编号，23 个专题的编号集合与分课表相符。另有 1 课综合策略。93 行屏显记录包括题解和跨课引用，不能据此认定逐条课标达成。原稿所称 PH、GR 条款编号没有在所核官方附录中查到，不能作为教育部原编号。授权边界内只比对原稿内部一致性。
4. 附录 2 还要求字母、字母组合、辅音连缀、句子重读、弱读和节奏。旧稿对这些内容缺少系统示范，已有 R1/R2 文字活动也不能代替实听。附录 4 还涉及冠词、构词法、数词、六类基本句型等，旧稿零散提及或未展开。当前七上和九下的语用、读图、戏剧及迁移任务继续保留。
5. 逐课核对 24 道题与解析。8 题标 3 秒，16 题标 5 秒。G18 和 G21 双空仅标 3 秒，与总说明不一致。综合书写允许暂停，不凭秒数认定学生足以完成。删无依据的全班比例、满分保证和贬低性措辞。双语播读时音标、连接号、括号和内部代码单独上屏，英文按意义示范。错误形式需能明确辨出纠正。新音频仍按五课独立复听。

## 依据索引

课标页均为[教育部 2022 年版附件 6](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf#page=92)印刷页。已核附录 2 的 85–86 页和[附录 4 的 138–142 页](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf#page=145)。以下词典及语法参考用于核对示例与适用条件，不主张每一个教学建议都是原文规定。

- 音1 [固定版 CMUdict 和美式音标口径](../../practice/ORAL.md)　音2 [record 英美词重音](https://dictionary.cambridge.org/pronunciation/english/record)　音3 [英协连贯语流](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/c/connected-speech)
- 名1 [复数](https://dictionary.cambridge.org/grammar/british-grammar/plurals)　名2 [所有格](https://dictionary.cambridge.org/grammar/british-grammar/possessive-s)　代1 [物主代词](https://dictionary.cambridge.org/uk/grammar/british-grammar/pronouns-possessive-my-mine-your-yours-etc)　代2 [some 与 any](https://dictionary.cambridge.org/grammar/british-grammar/some-and-any)　代3 [反身代词](https://dictionary.cambridge.org/grammar/british-grammar/reflexive-pronouns)
- 副1 [副词位置](https://dictionary.cambridge.org/grammar/british-grammar/adverbs-and-adverb-phrases-position)　比1 [比较级与程度修饰](https://dictionary.cambridge.org/us/grammar/british-grammar/comparison-adjectives-bigger-biggest-more-expensive)　主1 [主谓一致](https://dictionary.cambridge.org/grammar/british-grammar/subject-verb-agreement)　位1 [between 与 among](https://dictionary.cambridge.org/us/grammar/british-grammar/between-or-among)　问1 [附加问句](https://dictionary.cambridge.org/grammar/british-grammar/tags)
- 动1 [like](https://dictionary.cambridge.org/grammar/british-grammar/like-verb)　动2 [make](https://dictionary.cambridge.org/grammar/british-grammar/make)　动3 [allow 与 let](https://dictionary.cambridge.org/grammar/british-grammar/allow-permit-or-let)　情1 [can](https://dictionary.cambridge.org/grammar/british-grammar/can)　情2 [主动提供](https://dictionary.cambridge.org/grammar/british-grammar/offers)　情3 [have to 与 must](https://dictionary.cambridge.org/grammar/british-grammar/have-to-and-must)
- 时1 [时间介词](https://dictionary.cambridge.org/grammar/british-grammar/at-on-and-in-time)　时2 [when 与 while](https://dictionary.cambridge.org/us/grammar/british-grammar/as-when-or-while)　时3 [used to](https://dictionary.cambridge.org/grammar/british-grammar/used-to)　时4 [after](https://dictionary.cambridge.org/us/grammar/british-grammar/after-afterwards)　时5 [过去与现在完成](https://dictionary.cambridge.org/us/grammar/british-grammar/present-perfect-simple)　时6 [been 与 gone](https://dictionary.cambridge.org/us/grammar/british-grammar/been-or-gone)
- 从1 [if 与 whether](https://dictionary.cambridge.org/grammar/british-grammar/if-or-whether)　从2 [关系代词与最高级](https://dictionary.cambridge.org/us/grammar/british-grammar/relative-pronouns)　从3 [转述与时态](https://dictionary.cambridge.org/grammar/british-grammar/reported-speech-indirect-speech)

## 复核方式

在英语目录运行。两份 PSV 为审查意见和人工逐课选取的行号，脚本核验并生成双向表，不用关键词相似度冒充内容判断。若不提供私有原稿，仅核对课程与本地表格。提供文件时再验原件指纹、起始行、题键、停顿、目录与正文标签、屏显记录和段落指针。

```sh
python3 -B audit/legacy24/build_map.py --check
python3 -B audit/legacy24/build_map.py --check --source "$PRIVATE_ENGLISH_24_V2"
```
