# 学伴教研室

独立入口 [platform/index.html](index.html) · [备课包索引](PACKETS.md) · [来源与许可](SOURCES.md) · [抽审问题与证据](AUDIT.md) · [接口样例](examples/demo.json)

## 运行

在 learning-mate 仓库根目录使用 Python 静态服务器。浏览器访问 `http://127.0.0.1:3177/platform/`。保留上级目录才能复用原站的知识地图深链。无打包步骤、账号或第三方前端依赖。

```sh
python3 -m http.server 3177 --bind 127.0.0.1
```

| 入口 | 用途 |
| --- | --- |
| `/platform/#catalog` | 查九科学科目录、首包、后续备料与旧资源。选资源类型再筛科目、册次和批次。展开条目跳到固定版原件。 |
| `/platform/#batches` | 导入单科 JSON，逐批逐课列出缺项，下载核对报告。合格时可导出五课写作资料。只处理内存，不上传。 |
| `/platform/lab.html` | 独立模拟记录。滑动人数，在数量、比例之间切换，完成诊断、例题、五级变式、错因回看和独立通关。 |
| `/platform/#quality` | 查看需改正的出处、跨科课号、旧片状态、片尾和时长问题。 |

目录与验收分开。目录由 Git 快照生成，未接入的学科仍可使用 v1 接口。发布前仍须人工核对教材和原件。教学示例无书目背书，禁止送制。总调度以外的工具不会提交 Gemini、访问用户浏览器、发起 TTS、上传 Drive、签署复听结论或部署站点。

## 单文件与调度包

在 platform 目录运行以下命令，输出位置放在仓库外。单文件包含目录、示例、检查器和审查条目，课程原件、完整文档及原站地图链接仍需联网。单文件测试用隔离的 Chromium 加载文档并断言没有额外网络请求。没有测试用户设备文件管理器或原生浏览器的本地文件策略。

```sh
python3 tools/standalone.py > /path/to/course-platform.html
EXPORT=/path/to/course-platform.html python3 -B tests/standalone.py
python3 -B tools/dispatch.py /path/to/learning-mate /path/to/first-batches.zip
```

调度包仅含已索引的各科首批原件、分科空白复听表、SHA256SUMS 和 PACKETS.md。需本地 Git 存有索引所列提交。先验证原件摘要，完成后解包复查，每次使用新的输出路径。汇集文件不会触发任何送制动作。

## 两种接入方式

1. 已有学科可继续维护本学科的 briefs 或 batches 下每批五课的 Markdown，原有课号不变。工具按二级标题、前置编号、题答、素材、衔接和版本提示做启发式筛查，不运行分支脚本。清单源路径和 SHA-256 写入 inventory.json。抽取失败的条目回查原件，不能自动变成已完成。每个资源以学科、批次、课号和版本联合标识。
2. 需要严格阶段校验时，由学科的独立适配器提供单科 v1 JSON。参照 [教学示例](examples/demo.json)，不要把真实制作、网盘或审听记录提交到公开仓库。分析和界面共用 [gate.mjs](gate.mjs)，可在其他静态项目直接导入 `audit(course)` 或 `packet(course, number)`。

### 单科 v1 字段

| 对象 | 必要字段及语义 |
| --- | --- |
| 清单 | `schema: 1`、`mode: "course"`、`subject` 用 mrcloud 英文目录、`version`、`terminal` 布尔值、`sources` 和按教学顺序排列的 `lessons`。终课才允许空预告。局部清单应含下一批第一课的真实定位。 |
| 来源 | 唯一 `id`、`kind` 为 standard 或 book、`edition`、公开 HTTPS `url`、核验记录代号 `evidence`、`verified`。外部覆盖库不能代替教材来源。待核保持 false。 |
| 课次 | 唯一 `id`、`title`、`grade` 为 7/8/9、`term` 为上/下/全、`chapter`、`standard` 与 `book` 各给出来源 id 和 locator、知识点 `points` 为 id 与 name 对象数组、`prerequisites` 为更早课号数组。 |
| 备课 | `opening` 疑问、`focus` 要点列表、`boundary`、`materials`、`exercise` 的 question、answer、reason、original。预告 `preview` 包含紧邻下一课的 id 和 question，终课用 null。 |
| 数字教材 | `digital` 各给可追溯的证据路径或编号。graph、diagnosis、interactive、explanation、worked、mistakes、mastery、mobile、tests、review 及五个互异的 levels，另有 author、reviewer 和 passed。不同学科可以用不同演示和评判方法。 |
| 稿音 | `script` 含 provider 为 Gemini、skill 为 @oral-script-anti-hedge、version 与清单一致、operator、sha256 和 at。核对定稿后，`audio` 含 provider 为 Gemini TTS、operator、scriptSha256、sha256、noBgm 和 at。 |
| 交付 | `drive` 含私有回执代号 receipt、scriptSha256、audioSha256、at。五课齐后 `review` 含 reviewer、audioSha256、record、at 和确认值 polyphones、slips、phrasing、alignment、passed。独立复听者与写稿及配音经办代号均须不同。 |
| 归档 | `video` 含 path、version、sha256、audioSha256、at、oldPreserved、noBgm 和 timecodes、subtitles、decode、visualReview 证据编号。路径按 `学科/episodes/课号/带版本名.mp4` 登记，新片不占用旧文件名。 |

时间 at 采用带时区的 ISO 秒级时间，摘要用原文件字节的 SHA-256 小写十六进制。人员使用不带身份信息的代号。证据字段须可回查，布尔值均以真实验收为准。数字教材检查与音视频分离。五课之外的尾批保持待调度，不能补虚构课。整批复听通过后才解锁下一批与本批制作。机器只比较证据字段和可提供的字节，不能证明人员、出处、TTS 服务、教学质量或无配乐声明真实。

### 命令行与私有检查

以下命令从 platform 目录运行。Python 3.11+，Node 20+。清单和真实文件放在私有工作区。下方的 private 目录已忽略，但生产证据建议另存于仓库外并限制访问。静态服务不能暴露私有目录。

```sh
node tools/check.mjs examples/demo.json --stage brief
node tools/check.mjs /path/to/course.json --batch 1 --stage digital --json
node tools/check.mjs /path/to/course.json --batch 1 --packet
python3 tools/ledger.py geography B01
python3 tools/verify_files.py /path/to/course.json /path/to/approved-files --batch 1
python3 tools/verify_files.py /path/to/course.json /path/to/approved-files --batch 1 --video
python3 tools/media.py --decode /path/to/versioned-episode
```

- 示例应返回 1，表示拦截。正式清单的 --stage 可选 brief、digital、audio、video，默认 video。退出码 0 表示所选检查通过，1 表示存在缺项，2 表示输入或命令有误。--packet 只导出备课资料，不自动发送。
- ledger.py 输出带资料摘要和课号的空白复听 CSV，核验字段留空。候选、过渡或有筛查标记的资料不生成该表。表格不自动写回验收结论。
- verify_files.py 在清单通过后逐课重算摘要并调用 ffprobe 与 ffmpeg。私有目录按课号各放一份 narration.txt 和一个音频文件。--video 另需同一版本的一部 MP4 及一个 SRT。版本分目录保存，避免匹配错误。media.py 也可独立检查原有集目录，未给 --decode 时允许只查稿件和字幕。

## 复现和更新

从仓库根目录执行测试与版本检查。浏览器测试使用独立的临时回环服务和独立无头 Chromium，依赖 Python Playwright。可指定 SCREENSHOTS 为仓库外目录保存核查截图。

```sh
cd platform
node --test tests/gate.test.mjs
python3 -B -m unittest discover -s tests
python3 -B tests/browser.py
cd ..
python3 platform/tools/guard.py --base 371d1358d472dbe91912e9311b3ae434d46ab80e
```

guard.py 无 --base 时检查暂存区。默认仅允许 platform 目录内普通文本文件，也可用 --scope 指定其他独立分支目录。大于 512 KiB 仅为本次平台分支人工复核提示。脚本检测非预期路径、二进制、LFS、部分凭据、私有交付字段与数据转储特征，不能替代版权审查。

重建索引需要含分科 Git 对象的 learning-mate 副本，以及 SOURCES.md 中的固定 mrcloud 快照。大仓库可只提供经核验的 tree.json 和相关元数据文件，无须下载全部媒体。更新学科分支时省略 --lock，先比较新旧索引和来源差异。检查过后再替换文件并生成 PACKETS.md。

```sh
cd platform
python3 tools/inventory.py /path/to/learning-mate /path/to/mrcloud --lock inventory.json > /path/to/check.json
cmp inventory.json /path/to/check.json
python3 tools/index_packets.py > /path/to/packets-check.md
cmp PACKETS.md /path/to/packets-check.md
```
