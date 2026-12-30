# 独立抽审记录

核验范围为 [mrcloud 固定提交](https://github.com/Tiee7/mrcloud/tree/522dfffeccebf8eb6860fe92d85edcc921db0ca3) 和下列 learning-mate 分支。审查在独立云端目录进行，未向原仓库、分科分支或网盘写入。样本为两个地理版本、历史首尾两集。抽查只覆盖所列项目。

## 需处理的问题

| 优先 | 责任范围与证据 | 动作及通过条件 |
| --- | --- | --- |
| 送制前 | 语文与道法首批同用 EPC001–005。生物旧稿索引与其他成片方案可能错位。 | 调度按学科、批次、课号、版本联合检索，核对主题、稿件摘要与素材。即使课号相同也不能自动复用。 |
| 送制前 | [历史 13·03 和 13·06](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/history/curriculum/coverage.md#L137) 商鞅变法标第 7 课，01:00 和 03:45 画面标第 6 课，同表 04·05、04·06 也标第 6 课。 | 核定 2024 版第 6 课，复核并同步 brief.md、script.md、episodes.json 和覆盖表两处。先保留成片。[教育部精品课名单](https://www.moe.gov.cn/jyb_xxgk/s5743/s5744/A06/202506/W020250624684887950733.pdf#page=166) 可交叉核对，勿套用 [2016 版课序](https://www.pep.com.cn/products/jc/czjks/201802/t20180227_1922743.shtml)。 |
| 送制前 | [地理 EPG011–015 状态](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/geography/episode-chapter-map.csv) 和 coverage-audit.csv 仍有待配音标记，与 [STATE.md](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/geography/STATE.md) 及验收记录冲突。 | 对 5 集分别以版本、哈希和验收记录回填镜头状态，人工听审仍列待核。EPG011 验收记录写明旧配音来源，与新 Gemini 生产线分开。 |
| 送制前 | 英语九下 B43–49 仅为候选。道法九下 14 个旧版过渡条目横跨 B27–30。语文九下 30 课暂不按新版录制。数学九下 25 课和历史九下 22 课的目录待核。 | 核实体书版次、目录和选用范围，更新证据再排产。对于待核条目，页面和空白复听表工具均保留拦截提示。 |
| 改版前 | 地理 EPG002 01:35.970–01:43.680 只留外出观察任务。EPG011 02:45.930–02:53.500 总结定位方法，片首也未直接提问。 | 若重制，按教学顺序分别引出 EPG003 地图实操、EPG012 地形判读，并校对开场核心疑问。若沿用旧片，可先用课件前后页补连结，不能改称旧音频已具备。 |
| 改版前 | 历史 12 片尾字幕 06:56.083–07:05.333 结束原主题，未预告第 13 集方法加餐。 | 确认加餐是否纳入连续播放。连续播放时加上通往答题方法的课件入口。末课不虚构下一集。 |
| 维护 | 历史 01 分集说明 06:12，episodes.json 显示 06:11。13 的展示时长为 07:42。 | 原始毫秒数用于校验。约定取整规则重新生成展示值，避免为一秒显示差异重渲染。根 README 同步现有历史与生物状态。 |

## 可复查的技术结果

从仓库树核对 15 个 EPG 与 13 个历史 MP4 路径。对所取样本先比对 Git blob，再运行工具。28 个 narration.txt 与对应 SRT 共 2,414 条字幕，地理 584 条、历史 1,830 条。校验连续编号、时间顺序、非空、去标点空白后的文本一致性，通过 28 份。只允许精确匹配的独立随堂题停顿标记不朗读，历史 13 处字幕间隔与 3、5、8 秒指令逐一对应。去标点比较不能发现所有符号差异，尤其应另听数字、单位和断句。

| 样片 | 视频秒数 | 末字幕秒数 | 字幕数 | 全轨解码 | 视频 SHA-256 |
| --- | ---: | ---: | ---: | --- | --- |
| EPG002 v1.2 | 103.723 | 103.680 | 35 | 通过 | 6e3e37638ff99d10f22a44d1b2fe8c62455dbf253189f3567ac6b48aef4c3c1b |
| EPG011 v1.2 | 173.504 | 173.500 | 62 | 通过 | bd0a6b2b1f213d037c6b6ce9a24cc299e0090e3a88827139f0ef153512c91d19 |
| 历史 01 | 371.042 | 371.042 | 123 | 通过 | 9ef5c29417709e3b9b6d655c641277972901a4e07052aecd332765a60b25cbfc |
| 历史 13 | 461.042 | 461.042 | 161 | 通过 | 87faa4e6de3332dc15e385cc6ece1a5536b20499fddaba4855b258674420be5f |

四部均为 1920×1080、24 fps、H.264 与 48 kHz AAC。历史 01 与 13 在 −42 dB 门限下检测到约 3.287 秒、8.120 秒静音，与题后留白方向一致。抽看四部的 01:00 帧，另看历史 01 的 00:02、历史 13 的 03:45 及片尾、两集地理的片尾。EPG002 旧片的音轨无重编码抽取到临时目录，仅测试摘要、时长及解码。改用不匹配的期望摘要能触发拒绝。未逐字复听、未认证音色或无配乐，未对其余 24 部执行完整解码，未认证原题授权。

## 分科只读复测

- [地理 9266af92](https://github.com/Tiee7/learning-mate/tree/9266af92d0c76682a610a9d9a3267029fe901a93/geography) 的 catalog.test.cjs 四项全过。传入 MRCLOUD_GEO 指向已核对的旧档案，检查 543 个段落定位、78 个目录项、单独工具补点、15 旧片顺序及 14 个新批次。该检查不评价教学解释的正确性。
- [英语 8580009c](https://github.com/Tiee7/learning-mate/tree/8580009ca0b2442bf8fa4f6fc6f1fc31730b6440/english) 的 content.py 与 browser.py 均通过。核对 49 批、245 个疑问、293 条先修、244 个预告与 441 道独立题目。出版目录前 42 个单元对的是分支记录摘要，未重新取得 5 个原始网页。320 和 1280 宽度跑完全部单元，另测手机横屏、键盘和两倍缩放。九下的 7 个候选单元保持待核。

### 追加的固定版本复测

下列测试在分支副本、回环 HTTP 和无头 Chromium 156.0.8078.79 中运行。测试程序检查交互与部分数据一致性，不能代替学科教师逐题审稿。

| 学科 / Git 提交 | 实际运行 | 观察 |
| --- | --- | --- |
| [语文 b5b56acb](https://github.com/Tiee7/learning-mate/tree/b5b56acbdad5304391d3a4f7659bcd525d4efe86/chinese) | tests/course.test.mjs、tests/browser.py | 5 项通过，36 单元在 320、390、768、1024、1440 宽度检查页面及选课。实际界面遍历 428 道题及 36 次单元通关。 |
| [数学 d1ffa198](https://github.com/Tiee7/learning-mate/tree/d1ffa198fd2dc78a992b4bc2d4fbac58d32e448a/mathematics) | tests/math.test.mjs、tests/ui.py | 9 项通过，200 课四档宽度、170 级练习、34 个章节出口、移动点暂停与终值检查通过。 |
| [英语 fea1571a](https://github.com/Tiee7/learning-mate/tree/fea1571aa08b32a912b2038c2a4f84a4e5627b7d/english) | tests/content.py、tests/review.py、tests/browser.py | 49 批、441 道选择题和 245 道键入题通过。空白复听表、乱序和过期记录会被拦截。 |
| [物理 d6d9d71e](https://github.com/Tiee7/learning-mate/tree/d6d9d71eae37c84290277a013e050453a7a5c22e/physics) | tests/*.test.mjs、tests/browser.py | 65 项通过。95 课三档宽度、交互组件和 233 项判题流程通过。单文件版可在断网状态下切课。 |
| [化学 f600bd3a](https://github.com/Tiee7/learning-mate/tree/f600bd3a263ed271e5e14d7e55ebb63104fdc9d8/chemistry) | tests/check.cjs、tests/ui.cjs | 45 课、270 道题、3,527 组输入、5,184 个配平组合。回放 225 题及 442 次页面检查通过。 |
| [道法 0309b900](https://github.com/Tiee7/learning-mate/tree/0309b9001221696ea84b04d9de870d24a1e9150b/civics) | tests/audit.mjs、tests/browser.py | 150 个节点、68 个章测、175 个演示状态、30 份备课包及五档宽度通过。 |
| [历史 fea2ad30](https://github.com/Tiee7/learning-mate/tree/fea2ad30c52bfb217d16c22f9a9d5c4d43a7c3c5/history) | tools/check.cjs、tools/browser.cjs | 34 单元、133 课、23 个五课包，五档宽度共 2,660 次布局检查未报错。 |
| [地理 5c746797](https://github.com/Tiee7/learning-mate/tree/5c746797316656de8ec7687bb3a20f58c5dfcefd/geography) | tests/*.test.cjs、tests/browser.py | 13 项通过。完整浏览器测试首轮第 139 行失败，后续复跑通过，覆盖 85 个深链与 54 道分级、诊断题。 |

地理首次失败在点击 G65 的唯一匹配结果后立即断言 h1。独立重放 12 次均显示预期标题，再跑原测试亦通过。尚不能断定是导航刷新时序。建议地理负责人同时等待地址片段与标题匹配，例如调用 Playwright 的 wait_for_url 和 expect(...).to_have_text(...)，不要用固定延迟。复现时应采集点击时路径、实际标题和控制台。

## 平台本身

- 本次索引在 8 科分支中定位 220 个五课包、1,100 个备课条目。其中 126 条有明确版本限制，另有 106 条原站或旧档案资源记录。生物未收录新首包。此数仅表示已找到的资料，未执行任何配音或批次放行。
- 书目快照为 [PACKETS.md](PACKETS.md) 所列固定版本。首批按科区分。平台以外工作区仍可能继续推送，不能以本次快照判断所有后续工作。
- Node v24.22.3 运行 31 项门禁、索引与错误输入测试，Python 3.12.14 运行 4 项字幕、提交规则、空白复听表及包结构测试，均通过。平台 tests/browser.py 在 320、390、768、1366 宽度测试筛选、学习、导入、非法输入清空、文本转义和导出。tests/standalone.py 在 320 与 1366 验证单文档行为。未测试实体手机、Safari、Firefox 或安装后的文件协议。
- 仅检查本分支文本增量。没有安排部署、网盘写入或新增稿音。没有可独立确认的额度消耗值。后续接入新版本后先重建并复核备料索引，再用真实交接凭据逐科复验。
