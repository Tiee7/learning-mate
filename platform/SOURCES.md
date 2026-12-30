# 来源、版本与许可

核对时间为北京时间 2026 年 12 月 31 日。课程范围按本次九门文化课执行。分支标题、课号只用于定位，不能据此认定课标达成、教材正文核验或课堂效果。

## 版本清单

| 层级 | 固定版本与证据 | 可用范围和缺口 |
| --- | --- | --- |
| 课标 | [教育部教材〔2022〕2号与各科附件](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html) | 2022 年版入口。涉及日常修订的学科须另留修订版本、原件和差异证据。此次没有逐科认证 2025 修订全文。 |
| 校本选择 | [国家中小学智慧教育平台教材入口](https://basic.smartedu.cn/tchMaterial) | 须核出版者、审定年、适用学制、册次和目录。学校实际选本、印次、页码未知时不得补写。 |
| 旧交互 | [learning-mate 基线 371d1358](https://github.com/Tiee7/learning-mate/tree/371d1358d472dbe91912e9311b3ae434d46ab80e) | 从 data.js 与 app.js 提取 28 课、76 点、6 单元的索引，深链复用原站。图页与书目对应待核，不计作湘教版逐章完成。 |
| 媒体归档 | [mrcloud 522dfffe 全科约定](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/COURSE-STRUCTURE.md) | 稳定英文目录和分集 ID。优先核文件树、分科说明和验收文件。根 README 仍有筹备状态，不能单独据以排产。 |
| 地理 | [湘教版章节目次](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/geography/xiangjiao-scope.md) · [状态](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/geography/STATE.md) | 湘教版 2022 课标修订本七、八年级四册。原站知识点、档案 EPG 和新 G 任务各有来源，不能互换版本。 |
| 历史 | [旧片覆盖表](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/history/curriculum/coverage.md) | 旧片采用人教统编《中国历史》七上 2024 年版口径。第 13 集为方法课，部分课号存在冲突。七下新任务按 H01 另核。 |
| 生物 | [来源审计](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/biology/curriculum/SOURCE-AUDIT.md) · [旧稿目录](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/biology/curriculum/COURSE-INDEX.md) | 人教版七、八年级，50 集旧稿、257 点。册节仍为暂配。与其他分集方案需按标题、段落、知识点复核。 |
| 新任务 | [分科版本及原件固定链接](PACKETS.md) · [逐包 SHA-256](inventory.json) | 只读各科 Markdown 的标题、册次、章节、明确先修编号、版本提示和文件定位。首批之外只供备料。分支更新后须重新核对。 |

## 分支书目边界

- 语文和道法首包按统编七上 2024 秋起用口径，须另核印次。道法 EPC134–147 标为九下旧版过渡，跨册实践另列，不视作新版教材课。发布前还须复核当时有效的法规和适用范围。
- 语文九下为拟用目录，暂不按新版录制。数学首包按人教七上 2024 修订第一章编排，九下 25 课目录待核。历史九下 22 课采用暂编目录，需复核定稿。英语首包按人教七上 Starter Unit 1 编排。英语九下候选 B43–B49 题名与顺序未获同等证据，保留禁配音标记。
- 物理按人教八上、八下、九年级全一册定位。九全不推定校历分界。化学按六三制人教九上、九下编排，B06 跨册。跨册项目不能替代学生动手实践验收。
- 分科原件说明了官方来源、出版社介绍、第三方目录与待核情况。平台仅复核可追溯性和抽样冲突，未逐页审定纸书或宣称全覆盖。

## 参考库与公开边界

[xiaoyang111222/cn-math-taxonomy 的固定 README](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/64a16147a8e5def12e77d294da428a672781e772/README.md) 标有 13 科，数据包标签为 v2026.12.11。任务描述提到的 11 科与该快照不同。以实际指定九科为目标，不能用上游覆盖数替代教材核对，也不能假定 main 与发布包相同。本目录未下载该数据包、映射数据或题库，未使用上游题目和说明文字。

其 [LICENSE](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/64a16147a8e5def12e77d294da428a672781e772/LICENSE) 采用 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hans)。按许可使用须署名、链接许可、说明修改，并遵守非商业限制。商业使用另取许可。本项目进一步限制公开仓库只留来源、版本、边界和原创成果，不发布上游数据、映射、示例、题库或演绎副本。书页、试卷、图像、语音、外部媒体和第三方材料另核权利。版本标注本身不授予转载许可。

不要提交原始稿音、校音员个人信息、私有回执、签名链接、教材扫描件、临时渲染与大文件。新增图片须留实际生成模型与审校记录，精确原理的程序演示须可复算。本目录没有新增插图、音频、视频或音乐。
