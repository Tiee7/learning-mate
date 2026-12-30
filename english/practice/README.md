# 七上 Unit 1 题库转换

将 [B04](../index.html#B04) 的前置诊断、五级变式和三道通关题转换为练习原型可导入的 schema 1 JSON。转换只读 [course.js](../course.js) 内的 JSON 数据，不执行脚本，不联网。用 Python 3.9 或更新版本，在本目录运行。

## 只用九道新题

```sh
python3 -B bridge.py
```

默认仅向标准输出写九道 B04 新题。可把输出直接复制到练习原型的「打开导入面板」，点击「校验并载入」。首轮九题，答完后没有未见题。原型可能少量复用已答对的题，不能当成新变式。

## 已有授权题库时本地合练

先把 `BASE` 设为已获授权的 Unit 1 导入版 JSON 的完整路径。需要 schema 1、68 题，含知识点和变式组。原始编写格式中的 `stem` 和 `answer` 不属于导入格式。另备一个位于 Git 仓库之外的私有临时目录，例如在类 Unix 系统使用以下命令。

```sh
workdir="$(mktemp -d)"
python3 -B bridge.py --base "$BASE" --output "$workdir/b04-local.json"
```

合练模式需要指定一个未使用的输出文件名。工具拒绝写入 Git 仓库或覆盖已有文件，含指向已有文件的符号链接。输出在支持 POSIX 权限的系统上仅限本人读写。保留 68 个原题对象及其原有顺序，不改源文件。重新设置当前练习的标题、首轮顺序和教材核验状态，原题审核结论不会自动转移给新题。原授权范围不变，合并文件仅供获准的本地使用，勿提交、上传或公开发布。

将合并文件内容粘贴到本地练习原型的导入面板，校验后应显示 77 题。导入会替换该浏览器中原型当前保存的进度，建议使用新的临时浏览器配置。用完后清理合并文件和临时浏览器数据。

首轮先出 9 道新题，再从原库补 1 道 be 否定语序题。第二轮由原型选 10 题，错题优先匹配同知识点、同变式组的未见题。新题的关联列表只引用当前文件中的同组题。两个涉及 not 的新题都只需选择合适的 be 形式，不能作为否定语序的测量依据。

|题号|知识点 ID|变式组 ID|考查范围|
|---|---|---|---|
|B04-D|identity_question|identity_question|询问姓名的拼写|
|B04-L1|name_parts|name_parts|名与姓的字段|
|B04-L2|be_subject|be_plural_head|复数中心词与 be|
|B04-L3|be_question|be_short_reply_person|简答人称|
|B04-L4|profile_reading|profile_reading|简介中的来源证据|
|B04-L5|class_expression|class_expression|班级与年级|
|B04-T1|be_subject|be_pronoun_agreement|I 与 am|
|B04-T2|identity_question|identity_question|询问来源|
|B04-T3|possessive|possessive|物主限定词|

D 与 T2 共享原型的身份信息提问组。该组没有单独的拼写子组，复习可能换成其他身份信息问题。同组推荐不会给学生自动诊断具体错因。题目保留教材逐页对应待核状态。

## 验证

```sh
python3 -B -m unittest -v test_bridge.py
```

常规测试只使用合成样例和本站 B04，检查答案、解析、标签引用、冲突和文件保护。设置 `ENGLISH_PROTOTYPE_DIR` 为获授权的本地练习原型目录后，同一命令还会使用 Python Playwright 和无界面 Chromium 执行原型真实导入测试。若 Chromium 不在默认位置，可设置 `CHROMIUM_PATH`。缺少外置目录时该项会明确跳过。

界面测试使用独立临时浏览器配置和内存路由，仅加载本地页面、脚本和样式。分别校验九题与合练导入，再模拟首轮全错、次轮全对，核对每道补题的原题号、知识点和变式组，检查 20 次答题均有记录。测试不向服务端提交数据。
