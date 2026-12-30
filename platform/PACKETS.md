# 首批资料交接索引

只由总调度提交给 Gemini。每个链接指向学科分支的固定提交，文件包括五课资料，未在本目录复制原题、脚本或音视频。更换版本时请重建索引并重新核对。标题、疑问、题与答、素材和衔接仅作结构筛查，学科内容、教材版本和下一批首课仍需核实。

| 学科 | 五课原件 | 课号范围 | 快照 | 结构待查 |
| --- | --- | --- | --- | --- |
| 语文 | [chinese/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/3071c562aae0d9a7939379a6f661d5e74651514b/chinese/briefs/B01.md) | EPC001–EPC005 | 3071c562 | 未触发 |
| 数学 | [mathematics/batches/B01.md](https://github.com/Tiee7/learning-mate/blob/184aaf74f4627f06e45d58961a4c27b481fdbc35/mathematics/batches/B01.md) | EPM001–EPM005 | 184aaf74 | 未触发 |
| 英语 | [english/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/5664426d44c5f70d9f285f037feb04a82cdd5896/english/briefs/B01.md) | EN001–EN005 | 5664426d | 未触发 |
| 物理 | [physics/batches/B01.md](https://github.com/Tiee7/learning-mate/blob/ea91fc9701b0d15bff7756d8e5db2ff746cde158/physics/batches/B01.md) | EPP001–EPP005 | ea91fc97 | 未触发 |
| 化学 | [chemistry/batches/B01.md](https://github.com/Tiee7/learning-mate/blob/fc13d16174c2cfac7bfe878b7f649ec63c03d535/chemistry/batches/B01.md) | CH01–CH05 | fc13d161 | 未触发 |
| 生物 | 未纳入快照 | — | — | 待核分支及路径 |
| 地理 | [geography/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/38b405f229562a3a8a519a8c47341460d7ad961e/geography/briefs/B01.md) | G01–G05 | 38b405f2 | 未触发 |
| 历史 | [history/batches/H01.md](https://github.com/Tiee7/learning-mate/blob/b68a874ac5848251717238399dc112bb48a510c3/history/batches/H01.md) | 7B01–7B05 | b68a874a | 未触发 |
| 道德与法治 | [civics/briefs/B01.md](https://github.com/Tiee7/learning-mate/blob/98ba4d93cb5ad6db65d511ebe67a727350f59e5f/civics/briefs/B01.md) | EPC001–EPC005 | 98ba4d93 | 未触发 |

## 总调度核对

1. 以学科目录、批次、课号、版本联合定位。语文与道法同用 EPC 编号，文件需分别保存在 chinese 和 civics 下。历史 7B 开头是新课号。地理 G 与已归档 EPG 独立。生物旧审稿与成片不得按数字顺序自动对齐。
2. 比较已有资产、首包 SHA-256（inventory.json）与学科任务树，包括第 5 课指向的下一课。确认纸本版次、来源等级、出处、读音和素材边界。不要将“结构未触发”当作审核通过。
3. 每次只发一科五课原件给 Gemini，使用 @oral-script-anti-hedge，先核稿再以 Gemini TTS 制作无配乐人声。缺技能、缺版本或存在重复时保留记录并暂停对应送制。
4. 稿音各五份交 Google Drive，私下记录每课版本、摘要、交接时间和回执。逐轨完整独立复听，记录多音字、口误、断句和稿音对应，退修后绑定新摘要重新验收。整批通过才可制作视频或送下一批。数字教材可先行。
5. 后续归档 Tiee7/mrcloud 的单科 episodes 目录，保留旧版、单独使用新文件名并附无配乐确认、字幕、时间码、解码和画面报告。此索引不触发发布，不含私有凭据。
