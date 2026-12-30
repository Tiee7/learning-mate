# 首批资料交接索引

只由总调度提交给 Gemini。每个链接指向学科分支的固定提交，文件包括五课资料，未在本目录复制原题、脚本或音视频。更换版本时请重建索引并重新核对。标题、疑问、题与答、素材和衔接仅作结构筛查，学科内容、教材版本和下一批首课仍需核实。

| 学科 | 五课原件 | 课号范围 | 快照 | 结构待查 |
| --- | --- | --- | --- | --- |
| 语文 | [chinese/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/dd590ca76e1f1dea62af26002c4e69180a339146/chinese/briefs/B01.md) | EPC001–EPC005 | dd590ca7 | 未触发 |
| 数学 | [mathematics/batches/B01.md](https://github.com/Tiee7/learning-mate/blob/ddcff0bf359a531bd771e9d1c43905d56b6b5451/mathematics/batches/B01.md) | EPM001–EPM005 | ddcff0bf | 未触发 |
| 英语 | [english/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/fea1571aa08b32a912b2038c2a4f84a4e5627b7d/english/briefs/B01.md) | EN001–EN005 | fea1571a | 未触发 |
| 物理 | [physics/batches/B01.md](https://github.com/Tiee7/learning-mate/blob/3f595931c53cc3ded7ee4dd0e8c21cf412963d10/physics/batches/B01.md) | EPP001–EPP005 | 3f595931 | 未触发 |
| 化学 | [chemistry/batches/B01.md](https://github.com/Tiee7/learning-mate/blob/b9c85581d9f66a04951c22872ba9a11d19084ad9/chemistry/batches/B01.md) | CH01–CH05 | b9c85581 | 未触发 |
| 生物 | 未纳入快照 | — | — | 待核分支及路径 |
| 地理 | [geography/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/7a7052028ddcd434c281b0aed8db6cdf6db947e7/geography/briefs/B01.md) | G01–G05 | 7a705202 | 未触发 |
| 历史 | [history/batches/H01.md](https://github.com/Tiee7/learning-mate/blob/fea2ad30c52bfb217d16c22f9a9d5c4d43a7c3c5/history/batches/H01.md) | 7B01–7B05 | fea2ad30 | 未触发 |
| 道德与法治 | [civics/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/0309b9001221696ea84b04d9de870d24a1e9150b/civics/briefs/B01.md) | EPC001–EPC005 | 0309b900 | 未触发 |

## 已收录的备料批次

数量按分支中已识别的 Markdown 原件统计，不等同于学科全册覆盖。首批之外均为备料，前批未通过不得继续送制。

| 学科 | 已收录批次 | 备课条目 | 含版本或重配限制的批次 | 原件目录 |
| --- | ---: | ---: | --- | --- |
| 语文 | 36 | 180 | B31、B32、B33、B34、B35、B36 | [核对](https://github.com/Tiee7/learning-mate/tree/dd590ca76e1f1dea62af26002c4e69180a339146/chinese/briefs) |
| 数学 | 40 | 200 | B36、B37、B38、B39、B40 | [核对](https://github.com/Tiee7/learning-mate/tree/ddcff0bf359a531bd771e9d1c43905d56b6b5451/mathematics/batches) |
| 英语 | 49 | 245 | B43、B44、B45、B46、B47、B48、B49 | [核对](https://github.com/Tiee7/learning-mate/tree/fea1571aa08b32a912b2038c2a4f84a4e5627b7d/english/briefs) |
| 物理 | 19 | 95 | — | [核对](https://github.com/Tiee7/learning-mate/tree/3f595931c53cc3ded7ee4dd0e8c21cf412963d10/physics/batches) |
| 化学 | 9 | 45 | — | [核对](https://github.com/Tiee7/learning-mate/tree/b9c85581d9f66a04951c22872ba9a11d19084ad9/chemistry/batches) |
| 地理 | 14 | 70 | B03、B04、B05、B06、B07、B08、B09、B10、B11、B12、B13、B14 | [核对](https://github.com/Tiee7/learning-mate/tree/7a7052028ddcd434c281b0aed8db6cdf6db947e7/geography/briefs) |
| 历史 | 23 | 115 | H19、H20、H21、H22、H23 | [核对](https://github.com/Tiee7/learning-mate/tree/fea2ad30c52bfb217d16c22f9a9d5c4d43a7c3c5/history/batches) |
| 道德与法治 | 30 | 150 | B27、B28、B29、B30 | [核对](https://github.com/Tiee7/learning-mate/tree/0309b9001221696ea84b04d9de870d24a1e9150b/civics/briefs) |

## 总调度核对

1. 以学科目录、批次、课号、版本联合定位。语文与道法同用 EPC 编号，文件需分别保存在 chinese 和 civics 下。历史 7B 开头是新课号。地理 G 与已归档 EPG 独立。地理 B03 禁止整包送制，G15 起保留已有稿音，禁止重配。生物旧审稿与成片不得按数字顺序自动对齐。
2. 比较已有资产、首包 SHA-256（inventory.json）与学科任务树，包括第 5 课指向的下一课。确认纸本版次、来源等级、出处、读音和素材边界。不要将“结构未触发”当作审核通过。
3. 每次只发一科五课原件给 Gemini，使用 @oral-script-anti-hedge，先核稿再以 Gemini TTS 制作无配乐人声。缺技能、缺版本或存在重复时保留记录并暂停对应送制。
4. 稿音各五份交 Google Drive，私下记录每课版本、摘要、交接时间和回执。逐轨完整独立复听，记录多音字、口误、断句和稿音对应，退修后绑定新摘要重新验收。整批通过才可制作视频或送下一批。数字教材可先行。
5. 后续归档 Tiee7/mrcloud 的单科 episodes 目录，保留旧版、单独使用新文件名并附无配乐确认、字幕、时间码、解码和画面报告。此索引不触发发布，不含私有凭据。
