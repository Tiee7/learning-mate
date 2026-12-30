# 范围与证据记录

## 去重与版本选择

本轮基线为 2026-12-30 UTC。以项目给出的 28、24、40 为待核对数，独立按教材各节核算。每节设一个主任务，章节内的栏目和习题不另编课号。编号 EPP 为本分支约定，媒体制作前需要对照调度侧已有编号与主题。

- [learning-mate 基线](https://github.com/Tiee7/learning-mate/tree/371d1358d472dbe91912e9311b3ae434d46ab80e) 的文件列表和正文查询没有命中 physics 或物理，原有地理入口和资源未改。
- [mrcloud 物理目录](https://github.com/Tiee7/mrcloud/tree/522dfffeccebf8eb6860fe92d85edcc921db0ca3/physics) 的 index、README、curriculum、episodes、interactive 和 practice 共六个文件为筹备说明。遵照[归档约定](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/COURSE-STRUCTURE.md)，将来仅归档验收过的无 BGM 成片、审核后的稿件和索引，旧版另保留。初审未写此仓库，后续 v2 独立分支归档见[媒体记录](production/B01-v2.md)。
- 调度随后把用户本地八上 28 课稿音 ZIP 转入已授权的 Drive。2026-12-30 UTC 按[文件清单](production/INDEX.csv)逐项核查，首五课初审与 v2 独立复听结论见[生产验收](production/STATUS.md)。不重复配音。以下是首次去重时的查询范围。
- 首轮仅在项目作者的已授权 Drive 账户中只读检查文件名「物理」「physics」「八上」「初中」「云先生」「EPP」「初中物理」「八年级物理」「机械运动」「长度和时间」「力学」「声现象」「EPHYS」和相关返回目录，未发现明确匹配物理的备课或成片文件。未核查其他账户、任意命名的远端文件或 Gemini 内部记录。不能据此断言全部缺失。
- [cn-math-taxonomy README](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/64a16147a8e5def12e77d294da428a672781e772/README.md) 自述版本 v2026.12.11，许可 CC BY-NC 4.0。只阅读说明中的册别、数量与授权条件，不导入或改写该项目的题库、节点、依赖或数据映射。本站文本、算例和实验独立编写。

## 教材定位

本轮采用六三制人教版。七年级不设本套单独物理册。依据[人教社新版说明](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240925_1995627.html)的三册 22 章结构，以新版分节目录为准。教材名与章、节号用于定位，页面标题为原创问题，数字为项目课序，不对应官方课时数。

| 教材 | 依据与校验 | 本项目范围 |
|---|---|---|
| 八上 | [2024 审定封面与目录镜像](https://jymxkt.com/rht_soft_updata/jiaocai/物理八年级上册-2024新版本.pdf#page=5) · [新版对照目录](https://www.51jiaoxi.com/wl/tb_v163414/) | 1–6 章，共 4+5+5+5+5+4 节。p. 为纸面起始页。开篇科学探究融入首课。 |
| 八下 | [2022 课标修订本目录](https://www.jiaocaixiazai.com/read/aec6de38-33d2-417a-bbdb-e39154a046a9/116.html) · [新版对照目录](https://www.51jiaoxi.com/wl/tb_b3002645/) | 7–12 章，共 3+4+5+4+4+4 节。以节定位，未确认具体印次、纸面页码。 |
| 九全 | [修订本目录](https://www.jiaocaixiazai.com/read/ed5f6a59-0cc5-47e9-adc3-0033711700ea/201.html) · [目录及上线年份](https://www.jiaocaixiazai.com/book/ed5f6a59-0cc5-47e9-adc3-0033711700ea.html) · [新版前部目录交叉核对](https://www.51jiaoxi.com/wl/tb_b3002646/p3/) | 13–22 章，共 3+4+5+5+4+4+3+6+3+3 节。按 2025 年上线的新版分节，不推定印次、纸面页码或学校学期断点。 |
| 补充 | 围绕已有课内实验自行设计 | 93–95 回声校准、密度复测、提升装置能耗审计。明确是综合复习，便于五课成批，不计入教材节数。 |

旧版对照发现[八上旧目录](https://www.pep.com.cn/products/jc/czjks/201510/t20151026_1250823.shtml)第一章末节名称与新版不同。[八下旧目录](https://www.pep.com.cn/products/jc/czjks/201510/t20151026_1250712.shtml)不含 8.4 等新增节。[九全旧目录](https://www.pep.com.cn/products/jc/czjks/201510/t20151026_1250822.shtml)第十三章以分子热运动开头。新版先处理热量和比热容，18.3 聚焦家庭节电，灯泡实际功率的测量保留在 18.2 的探究中。第三方目录只用于核对版本和章节定位，未按其网页页序推断纸面页码。当地学校用书、各地学期安排、后续印刷勘误和全部教材正文尚需逐项校本核实。

## 课标与教学边界

[教育部课标通知](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html)对应[教育科学出版社 2022 年版课标正文](https://www.esph.com.cn/docs/2025-03/60a0fe4a92c8437a9a6032808610e662.pdf)。已逐号对比 89 个三级条目编号和[反查索引](STANDARDS.md)。这是相关性索引，不能作为全部学业要求或实验已经达成的证明。

- 2.4.6 在小孔一课仅用于关联可见光，直线传播的课位取自教材 4.1。1.3.3 宇宙探索史、5.3.3 科技成就、1.1.4 本地水资源、5.3.2 材料调查仅作引入，仍缺调查材料和评价量规。
- [《物理教师》对照分析](https://physicsteacher.suda.edu.cn/CN/article/downloadArticleFile.do?attachType=PDF&id=415#page=2)交叉核对 2022 年版实验条目定位。第二轮增加[实验复核表](PRACTICAL.md)，9 项测量和 12 项探究分别列出原始记录、追问及可检验的解释。每项均待教师验收。
- 4.1 和 4.2 的指向为测量或探究准备。程序模拟和给定数据不能替代实物操作、原始观察、班级报告或教师验收。课内提到的温标、气压、声速、g 等以题设为准。例题与模型可用不同数值，均为教学假设。
- [福州市教育局 2026 年实验考查方案](https://jyj.fuzhou.gov.cn/zwgk/cswz/fzygzz/zbwj/202603/P020260323384894353810.pdf#page=1)引用 2022 年版 2025 年修订课标并提到 21 个实验。地方方案使用沪科版教材，此处只作修订存在和实验要求的旁证，不作为人教版目录或修订正文的替代。
- [高等教育出版社修订版解读](https://xuanshu.hep.com.cn/front/h5Mobile/bookDetails?bookId=697a4254e119ac972922bf54)与[修订版发布线索](https://fxzx.qpedu.cn/jhzx/kcjs/kcbz/511641.htm)表明已有 2025 修订版。后者 PDF 请求返回 HTTP 403，未核准修订全文，不以 2025 条目对齐名义发布。
- 家庭电路、安全、机械、光学与热机实践仅做虚拟数据与原理判断，不指导市电施工、危险光源观察、受压加热或明火操作。无静态插图替代物，精确刻度、坐标和物理模型用程序更新。后续情境插画需实际生图并单独核验。

## 制作交接

每包仅供学科备课。调度先对课程名、已有稿件和 Drive 盘点查重。按用户指定方式写口播和配音。以每一课的 Drive 文件、实听人、时码、问题、返修版本、复听结论作为证据，见 [听审记录](REVIEW.csv)。空字段表示未取得证据。本分支没有调用配音工具、生成口播逐字稿或伪造媒体。
