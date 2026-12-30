# 本课口语练习 · 教学与核验说明

六册课程中每个课号均有单独的五步练习，编号 EN001-R1 至 EN245-R5。可直接从[任务树](../curriculum/INDEX.md)选课。九下 35 课仍属待核版本。同一单元原有的短文读说、键入、通关各自独立，口语活动不解锁考试，也不计入通关分。

## 用法

|步骤|学生操作|对照依据|
|---|---|---|
|R1 辨音|读例句，为句中的词选一个音标。看提示对比两个词，再试着交替读。|每课一对只差一个音素的词或字母名，可对照发音部位、气流与词尾。EN002 练 B/P，EN004 练 thanks/tanks，EN011 练 sheep/ship。|
|R2 重音|先按给定意图点出要突出的词，再改变重音说第二遍。|在 245 个独立句境中区分句子焦点与词内重音。102 个句境另配 80 条词内重音标记。单词分段以大写标示较重部分，只是拼写提示，不能当音节转写。|
|R3 选词|结合题目所给情境，选出能补全原意的表达。|245 个不同题干和各自的解析，涉及形态、语序、时间、证据和语用。|
|R4 组句|按原有大小写与标点排列词块，点已放好的词块可撤回。|每课另设一句，检查漏块及第一处顺序差异。只比较示范顺序，词块交界不要求停顿。|
|R5 试说|先口头完成新任务，再选填自己说过的话，或只看参考自查。|每课一组参考表达、特定易错版本和针对性提示。参考句匹配会忽略大小写及常用标点，另有书写提醒。其他说法允许保留。只看参考不会标记为已对照。|

R5、单元读说第二部分和写作草稿有本地规则提示，覆盖部分主谓搭配、did/does 后的原形、情态动词、被动、嵌入问句、完成时和复数。规则只匹配有限的短语和词形，可能误报或漏报。例句可看 [EN187](../index.html#EN187)，输入含 where did you put 的指定易错句，会提示改用 where you put。换一个合理回答时只给对照参考，不把措辞差异判为错误。教师需另行核实用意、准确性、流利度和实际发音。没有把文字选音标当作听力测验。

## 发音取舍

- 以通用美式宽式音标为本组教学基线，教材英式拼写可以保留。以 /e/ 记英语 DRESS 元音、/r/ 记美式英语的近音。/ɑː/ 和 /ɔː/ 按保留差别的一种读法标注，允许合流。注意 /ɪ/ 和 /iː/ 有音质差异。词首 /b/ 与 /p/ 不按整个字母名的声带振动判断。可参照[剑桥音标说明](https://dictionary.cambridge.org/us/help/phonetics)、[最小对立](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/d-h/minimal-pair)和[句子重音](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/q-s/sentence-stress)。
- [read](https://dictionary.cambridge.org/dictionary/english/read) 在 EN039、074、132 为 /riːd/，EN119、162 给出明确过去时间，读 /red/。live 表居住时读 /lɪv/。EN042 对照词 [bass](https://dictionary.cambridge.org/pronunciation/english/bass) 指鱼。EN208 的 booth 取 /buːθ/，也提示 /ð/ 结尾的变体。[weekend](https://dictionary.cambridge.org/pronunciation/english/weekend) 和 [kilometre](https://dictionary.cambridge.org/pronunciation/english/kilometre) 有变体。英美规范变体不能作为学生说错的唯一依据。
- 编写后用外部 [CMUdict 固定版](https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict) 复核。对照单音节词的音素序列和多音节词的主重音位置，不判断词义和语境。dog/log 和 song/long 最初按合流读法写成 /ɑː/，随后与所选词典口径统一成 /ɔː/。实测 490 个对照位置中 489 个匹配，去重后 358 种单词与读音组合。80 项词内重音中 79 项匹配。该版词表没有 [maths](https://dictionary.cambridge.org/pronunciation/english/maths) 和英式拼法 [practising](https://dictionary.cambridge.org/pronunciation/english/practising)，另查剑桥，分别为 /mæθs/ 和首重。词典文本没有写入应用，也没有复制词典音频。
- 第一次区分对比方向后有 161 组。撤掉 84 处重复或倒序重用，分别另选新词对。现在按两个完整 IPA 串组成的无序集合计 245 组，覆盖 35 个参与替换的音素、110 种无方向音素对照。同一音素可以在不同词位出现。未声称覆盖所有方言、课本词汇和全部英语音素。

## 本机回听与隐私

R1、R2 可展开回听，R5 和单元口语话轮可以直接点录音。不开麦也能做所有文字任务。使用浏览器 [getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) 和 [MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)，要求安全上下文及设备许可。录音最多 30 秒，用临时对象 URL 在当前页回放。请只说虚构信息。

切换级别、课程、切到后台、收起录音区、清除录音、打开应用弹窗或开始另一处录音时，停止占用并清除回听内容。若权限请求比取消动作晚返回，直接关闭返回的轨道。撤销当前请求不等于修改浏览器保存的权限设置。输入和录音不写入应用进度、不上传，不接语音识别、外部评分或语音合成。本轮没用真实设备录音，浏览器环境的系统输入法等设置不由该网页控制。

## 源表与重建

- [oral.psv](oral.psv) 每课一行。字段为课号、带标记例句、句子重音意图、选词题、解析、乱序前词块、试说情境、带易错位参考句。星号标读音目标，脱字符标句子焦点，read.past 区分过去式。方括号内斜线分隔目标与干扰，波浪号分词块。
- [pairs.txt](pairs.txt) 与课号逐一对应，列出目标词、对比词和共享音标部分，方括号仅标唯一替换音。[stress.txt](stress.txt) 列词内重音提示。[tips.txt](tips.txt) 每行一个批次，后接按课序排列的五条反馈。
- [编译器](../oral.py) 检查编号、整词位置、题干和词对唯一性，平衡每组两类二选一的位置，随后由 build.py 写入 course.js。维护词表后应重新核对词义、语境、读音和规范变体。
- 在 english 目录运行下列检查。最后一项需准备上述固定版的仓库外词典，脚本只读，核验文件摘要后才比对。浏览器脚本仅在 loopback 使用本地文件。详细结果见[验证记录](../QA.md)。

```sh
python3 -B build.py
python3 -B build.py --check
python3 -B tests/rehearsal.py
python3 -B audit/phonetics.py "$CMUDICT_FILE"
```

### 课程馆 r5 重复位置复核

只读对照 [r5 的复核清单](https://github.com/Tiee7/learning-mate/blob/70fe5379497e598343ad003c97aab9a75ea1002a/study/REVIEW.md)。修订前以学科源码重建的 2,156 个题位，其题干及上下文与课程馆逐个相等。保留单元题，只换两道 R3 的题干、选项和解释。其余题位、标识、答案位置、学习记录结构不变。

|位置|原有问题|本次判据|
|---|---|---|
|B08-L1 / EN036-R3|棋社填空、两选项和正解都相同|单元题仍选 join，排除表示玩棋的 play。口语题邀请同伴加入，join 后需作宾语的 us，排除主格 we。|
|B38-L2 / EN187-R3|两题的名词不同，判断都是内层主语在 is 前|单元题仍选 the box is，排除独立问句语序。口语题换成是否拿走笔记本，or not 紧接连接词时选 whether。[放到从句末尾时 if 也成立](https://dictionary.cambridge.org/grammar/british-grammar/if-or-whether)。|

在英语目录运行 `python3 -B tests/positions.py`。按 r5 规范化题干和作答材料，独立项从 2,154 增至 2,156，含开放自评，未据此推断独立考点数。口语与主站浏览器回归通过，320 与 1280 像素宽各覆盖 1,225 个口语活动和全部单元选择、键入题，包括误选、解释、重答和进度恢复。出题者核答案，尚待隐去答案后的独立教师复核。课程馆锁定的旧快照未改动。
