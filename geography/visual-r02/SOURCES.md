# R02 来源与查重

**内部备料，待音频**。原包自标人教版。下列任务号按湘教版 2022 课标修订本[七下目录](https://www.yeyulingfeng.com/wendang/91886537.html)与教学内容交叉关联。页码是节起页，未逐句核对教材正文。第 09 课只涵盖非洲部分案例。五个小实验与新练习不替代整节教材。

| 原课 | 湘教任务和起页 | 采用的证据 | 使用边界 |
|---|---|---|---|
| 06 俄罗斯 | G27 九章三节 96 | [俄罗斯铁路年报](https://ar2021.rzd.ru/download/ar/ru/pdf/additional/ar2017_rzd_en.pdf#page=7)列莫斯科至符拉迪沃斯托克（海参崴）。[国家铁路局](https://www.nra.gov.cn/xwzx/zlzx/gwgk/202105/t20210517_185693.shtml)说明路网集中在欧洲部分 | 两站 1 月温差 16.4 ℃，7 月温差 1.7 ℃。不把两站当干线端点，不标列车用时与冻土深度，选线要另查工程与需求 |
| 07 西亚 | G21 八章三节 56 | [苏伊士运河管理局通航规则](https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=75)按船宽校核允许吃水。[美国能源信息署](https://www.eia.gov/todayinenergy/detail.php?id=68684)提供管道绕行实例 | 只给载重吨不够。仅当题设只许两条路线、绕行可行、运河不可通行且不减载或转运，才能排除运河。海湾水路与所有石油外运不能混同。没有画航线或提供实航建议 |
| 08 欧洲西部 | G22 八章四节 64 | [英国气象局](https://weather.metoffice.gov.uk/learn-about/weather/seasons/winter/factors-that-influence-uk-winters)解释冬季西风和海洋影响。[欧盟谷物生产](https://agriculture.ec.europa.eu/farming/crops/cereals_en)与[畜牧业读音](https://dict.revised.moe.edu.tw/dictView.jsp?ID=111538&la=0&powerMode=0) | 欧盟与教材欧洲西部的范围不相同。两站 6 至 8 月的降水合计 230.1、62.5 mm。牧草条件不排除种粮。撒哈拉的“最大”限定为[热沙漠](https://www.usgs.gov/centers/eros/earth-art-2) |
| 09 撒哈拉以南非洲 | G16 七章二节 14 | [联合国贸发会议](https://unctad.org/publication/state-commodity-dependence-2023)讨论初级商品依赖。[美国地质调查局](https://pubs.usgs.gov/periodicals/mcs2025/mcs2025.pdf#page=87)分列黄金的产量和储量。[赤道附近高原实例](https://www.hunan.gov.cn/topic/zfjmblh/zfjmblh/201906/t20190612_5355555.html) | 不同空间范围不可混排。两站海拔差 1617 m，7 月气温差 7.7 ℃，不能据此拆分单因效应。贸易算例初值 100，主商品占 80%，销量与其他价格固定，单价跌 25% 后总收入为 80。无进口额就不能判定逆差 |
| 10 澳大利亚 | G30 九章六节 117 | [首都与地理位置](https://www.climatechange.environment.nsw.gov.au/my-region/act-region)、[澳大利亚气象局气候分区](https://www.bom.gov.au/resources/learn-and-explore/climate-knowledge-centre/australian-climate-zones)、[羊毛产业](https://www.agriculture.gov.au/agriculture-land/farm-food-drought/meat-wool-dairy/wool)、澳大利亚博物馆的[地理隔离](https://australian.museum/learn/animals/mammals/endemism-in-australian-mammals/)与[大型食肉动物化石记录](https://australian.museum/learn/animals/mammals/thylacoleo-carnifex/) | 首都在东南部内陆。站点代表机场，不代表城市范围。环境多样，不能推断动物演化停滞。绵羊存栏和羊毛贸易需要分别核年，未画排行 |

## 图层、地名和发布边界

使用 [Natural Earth 10m Land 5.1.1](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip) 的[公共领域](https://www.naturalearthdata.com/about/terms-of-use/)陆地几何，原始比例尺 1∶1000 万。压缩包 SHA-256 为 `e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc`。仅截取区域海陆，合并瓦片后按经度跨度除以 2500 简化，忽略小于三倍容差平方度的微小多边形，再保留四位小数。标准纬线取图幅中纬，等距圆柱投影，北向上。小圆点是测站，引线指向字母。天然岸线随尺度概化，图框是取景边缘。内陆水体、河道不作本图判读依据。

站点中心在原始图层与最终简化图层内均落在陆地。以站纬的余弦修正经度，检查东南部三站到原图最近海陆边缘的粗略距离，分别约为 101、2、23 km，均未命中裁剪边缘。只用于位置自检，不作测距题、导航或海岸带划分。地名参照[达曼机场资料](https://desk.sh.gov.cn/zxfw/yjbg/gb/xyfz/stalb/index/a69cf4390caf4f0e92fdde2d807ca14b.pdf#page=22)与[中国领事服务网肯尼亚交通](https://cs.mfa.gov.cn/zggmcg/ljmdd/fz_648564/kny_650179/)。Tura 保留源拼写，避免与俄罗斯欧洲部分的 Tula 混淆。

未添加国界、地区边界、争议区域归属、气候界、洲界、油运路线或未经证实的密度图。站点所属地与课名不定义区域边界。参照[自然资规〔2023〕2号](https://ghzyj.gz.gov.cn/zwgk/newzcfg/ywly/content/mpost_9466245.html)核对中文地图的地名括注。未取得审图结论。正式发布和出版前须按适用要求复核底图、名称、版图表示及送审流程。

澳大利亚的鸭嘴兽情境插画由 OpenAI 生图模型生成，1536×1024，原图 SHA-256 为 `9134d67b6f535cb39eb7c33989d3c766421ff95c3e388ed5e9b7e9c9af2f801e`。[物种生境依据](https://australian.museum/learn/animals/mammals/platypus/)。只用以引出淡水生境，不能作为解剖或分布证据。

## 气象资料

日本气象厅东京气候中心 [ClimatView 说明](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/outline.html)采用 1991—2020 年常年值。每站按 1 至 12 月给出月平均气温（℃）与月降水量（mm）的多年平均。年较差为最暖月与最冷月的常年值之差，降水合计按各月已公布的一位小数相加。0.0 不等于逐年无降水。每课内共用纵轴，降水以零为基线，各课纵轴不同。CSV 与站点网页来自同一机构，双格式核验用于发现读列和漏月错误。使用时注明来源与本项目的计算、改绘，正式出版另核适用的资料使用条款。

| 原课 | 站号与原页 | 站名 | 纬度 | 经度 | 海拔 m | 月降水合计 mm |
|---|---|---|---|---|---:|---:|
| 06 | [24507](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=24507) | Tura（西伯利亚） | 64.27°N | 100.22°E | 188 | 371.3 |
| 06 | [30710](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=30710) | 伊尔库茨克 | 52.27°N | 104.32°E | 467 | 471.8 |
| 07 | [40417](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=40417) | 法赫德国王国际机场 | 26.45°N | 49.82°E | 22 | 132.7 |
| 08 | [03962](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=03962) | 香农机场 | 52.70°N | 8.92°W | 14 | 1016.0 |
| 08 | [07650](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=07650) | 马赛附近的 Marignane | 43.44°N | 5.22°E | 21 | 529.3 |
| 09 | [63740](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=63740) | 内罗毕肯雅塔机场 | 1.33°S | 36.92°E | 1624 | 812.6 |
| 09 | [65578](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=65578) | 阿比让 | 5.25°N | 3.93°W | 7 | 1750.1 |
| 10 | [94926](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=94926) | 堪培拉机场 | 35.31°S | 149.20°E | 576 | 584.8 |
| 10 | [94767](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=94767) | 悉尼机场 | 33.95°S | 151.17°E | 6 | 973.0 |
| 10 | [94866](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=94866) | 墨尔本机场 | 37.67°S | 144.83°E | 132 | 499.3 |

## 原片排重

对照 mrcloud 固定修订 `522dfffeccebf8eb6860fe92d85edcc921db0ca3` 和本轮查验的 `bd95256ae9f2003f785aa0894f1be620978e8349`，geography 对象均为 `ce31cbe2ddd2a5ef8de014dc747517b513fe40b0`。逐片查 15 份 MP4 的 SHA-256 以及相同版本的覆盖表和字幕。合计 119 行覆盖记录。用 14 个地名与主题词定位后只在四集对应字幕命中。另核播放器、目录和教学目标，不能只凭关键词判重。

| 七上原片 | 重用依据 | 本轮处理 |
|---|---|---|
| EPG001–003 | 身边的地理、证据、图例和比例尺 | 沿用观察与核证方法，直接判读测站 |
| EPG004–006、009 | 地球模型、经纬线、坐标与半球 | 标点、南北纬与东西经，不另讲基础定义 |
| EPG007–008 | 地方时、航天 | 不扩写 |
| EPG010 | 悉尼冬季和白昼 | 第 10 课比较观测站气温和位置 |
| EPG011 | 非洲与大洋洲、苏伊士及洲界 | 第 07 课判断航运条件，第 09、10 课看区域差异 |
| EPG012–013 | 西西伯利亚平原、地形与坡度 | 第 06 课比较冬温，不重讲地形分类 |
| EPG014–015 | 海洋化石、板块，含非洲和澳大利亚 | 第 10 课用隔离与动物演化案例，不从板块直接推断 |

未发现五课同主题的整集正片。旧片只读，未以此证明其它目录不存在同类稿件。
