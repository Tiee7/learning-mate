# 数学课程证据与缺口

核查日期为北京时间 2026 年 12 月 31 日。采用六三学制人教版、按 2022 版课标修订的新教材编排。用户未提供学生所在地区的纸书版权页，故不假定印次、页码或当地选用版本。课次和批次是本项目原创编排。正式录制前仍需教材实物逐册复核。

## 仓库与复用

|核查范围|观察到的证据|本次处理|
|---|---|---|
|[Tiee7/learning-mate 基线](https://github.com/Tiee7/learning-mate/tree/371d1358d472dbe91912e9311b3ae434d46ab80e)|主分支与 gh-pages 在检查时同一提交，根为七上地理图谱和资料页，无数学路径|仅在 edu/20261231-math 的 mathematics/ 增量开发，根文件、导航与其他科目零改动|
|[Tiee7/mrcloud 数学目录](https://github.com/Tiee7/mrcloud/tree/522dfffeccebf8eb6860fe92d85edcc921db0ca3/mathematics)及[全科约定](https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/COURSE-STRUCTURE.md)|当时含说明、筹备首页，以及 curriculum、episodes、interactive、practice 中的说明，未发现数学成片|只读核查。合格后按 mathematics/episodes/EPMnnn/ 另行归档，保留旧版本，不传原始 WAV 或临时下载地址|
|Tiee7/math7a，main fcc4547226f45d1b89ae7a962f7706bfc148c548|只读核过 src/data/problemsData.ts 六类专题及交互组件，网页首页返回 200|[破题通](https://math7a.vercel.app/)供第 1、4、5、6 章复用，涉及数轴两端距离和、无图中点、系数非零、系数归零、阶梯计费及角平分线内外分类。链接到原应用首页，未搬运私库代码、题目或进度|
|[SS LAB 学习实验室](https://sslab.1idea.xyz/)和[数轴动点实验](https://sslab.1idea.xyz/moving.html)|只读请求核见标题及页面说明。方程学习流程与数轴相遇、距离分类均已存在|第 5 章链接原站。新实验关注矩形上动点、图象与面积，避免再做同一相遇模型。外站进度独立，未对外站做登录、答题、写入或部署。按历史链接定位 SS LAB，未确认另有名为 Dynamic ss lab 的独立源码库|

## 课标与版本

[教育部通知](https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html)及[数学课标正文](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582346895190.pdf#page=65)用于核对第四学段范围，首批对照有理数、数轴与绝对值。[人民教育出版社新教材介绍](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202408/t20240826_1994351.html)明确函数分章、四分位数和数据分组，以及各册综合实践安排。未取得 2025 日常修订版的教育部同源逐条文本，不能将本表视作对全部现行细则的审定。

|册次与本项目编号|章次与证据|待核事项|
|---|---|---|
|七上 EPM001–035|1–6，[教师之家](https://www.renjiaoshe.com/p/530819.html)、[教习网](https://www.enxinlong.com/catalog/list?chapter_id=88283&tag_id=28)。1.1 后依次是有理数概念、数轴、相反数、绝对值、大小比较|不沿用 2012 版运算仍在第一章的结构，未核纸书页码|
|七下 EPM036–070|7–12，[教师之家](https://www.renjiaoshe.com/p/532347.html)的课文目录，含趋势图|10.4 选学安排及当地进度待核|
|八上 EPM071–105|13–18，[电子书课本网](https://www.dzskb.com/rjbsx8sc-2024.html)，整式乘法与因式分解分列|尺规作图与证明过程须人工验收|
|八下 EPM106–140|19–24，[电子书课本网](https://time.dzskb.com/rjbsx8xc-2024.html)、[教习网](https://www.51jiaoxi.com/sx/tb_b3002635/p4/)检索可见章节目次，与人教社修订介绍相符|24.3 指明本题分位数算法，尚未核实所有样本量处理惯例|
|九上 EPM141–175|25–30，[天天点读目录](https://www.ai2book.com/diandu/book/45872?p=127257)、[教习网](https://www.51jiaoxi.com/jiaoan/shuxue/czrjbjnjsc-b3002636.html)。反比例函数在 27 章|分章已交叉看目录，未核实物练习与选学标识|
|九下 EPM176–200|31–34 暂按[教习网新教材目录](https://jx.panqjy.cn/catalog/list?book_id=3002637)的检索结果，概率部分另参考[目录对照](https://www.yeyulingfeng.com/a/1594946.html)|整册章名、节号、实践标题和正式出版内容均须复核。不得以此作为官方定稿|

## 覆盖比对与授权

参考 xiaoyang111222 的 [cn-math-taxonomy](https://github.com/xiaoyang111222/cn-math-taxonomy/tree/64a16147a8e5def12e77d294da428a672781e772)，许可 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。所见 README 标注数据包 v2026.12.11，README 所列学科数为 13；比对固定在上述 main 快照，不能把该快照等同于 release。仅在线读取说明及数学章次字段做总量和缺章核查，未引入数据文件、原始 ID、题库、依赖边、描述或生成脚本。项目练习、解说和课次组织独立编写。商业使用原图谱须另获授权。

- 比对方式为按数学标识前缀及七至九年级章节前缀聚合，看到 34 个数学章和另列的九年级实践项，项目对应 34 个章入口。按册计入独立实践记录后，参照项分别为 61、58、57、58、49、33。参照粒度与 200 个教学任务不同，不能据此推出逐点完全覆盖。
- 章节前置以教材内在依赖手工编排，章内上一课为推荐顺序，不据此强制跳级限制。综合实践用独立项目或嵌入应用课，参看 [项目索引](PROJECTS.md)。
- 仍缺逐条课标与具体版本的人工验收、逐点书面证明评价、真实实践报告、各知识点的独立五级题组。当前有每课一道诊断、每章一组五级题与一道通关题；选择题和数值题无法检验书面推导。章内实验共用，未声称逐课专属动画。
- 没有生成情景插图、讲稿、配音或视频。界面只用文字、数学计算及精确的程序几何、统计图。情景插图待实际生图模型制作并人工验字验形。
