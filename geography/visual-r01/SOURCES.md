# R01 视觉素材与判读依据

R01 顺序来自已审核的七下旧稿。稿头自标人教版。G 号是[湘教任务交叉参照](../REUSE.md)，具体版本和目录证据见[地理核验记录](../EVIDENCE.md)。插图、模拟数值和独立练习均与原声录音解耦。

| 课 | 关联范围 | 操作与边界 |
|---|---|---|
| 亚洲的自然环境 | G15 · 七下第七章第一节，目录第 2 页起 | 转动中心经线，比较叶尼塞河、长江、印度河与塔里木河。总体地势有助于理解河网格局，不能由此判定每条河都入海。[内流河实例](https://slt.xinjiang.gov.cn/xjslt/c114427/202309/bb16da3959cb4ebea8ba35fe76077e8e.shtml)。只显示亚洲案例，未覆盖亚洲欧洲完整比较 |
| 亚洲的人文环境 | G15，知识迁移以七上 G08 为主，旧稿另与 G10、G12 有交集 | 模拟两地区人口与面积，先控制变量。甲地 12 万人除以 300 平方千米得 400 人每平方千米。密度是平均值，不代表区内均匀分布。交通、就业等解释须补证据。[联合国城市化资料](https://www.un.org/en/desa/WUP-2025) |
| 日本 | G25 · 七下第九章第一节，目录第 82 页起 | 模拟进口料占比，比较港区厂与内陆厂。以每周原料 100 吨、单位运价 1 元每吨千米，港区比内陆多付 2000 元场地费为假设。港区原料距离分别为 10、110 千米，内陆相反。进口 60 吨时两地均为 7000 元。未纳入产成品发运、劳动力和市场差异，不能外推实际企业成本。[群马县政府的内陆汽车产业案例](https://www.pref.gunma.jp/site/invest/688180.html) |
| 东南亚 | G19 · 七下第八章第一节，目录第 38 页起 | 马六甲与新加坡海峡前后相接，巽他、龙目海峡可作备选。图上只标出前两处与巽他海峡，未绘制航迹。能否通航须另查起讫港、吃水、航行限制等。[美国能源信息署](https://www.eia.gov/todayinenergy/detail.php?id=32452) |
| 印度 | G20 · 七下第八章第二节，目录第 47 页起 | 对比两站月均降水，观察雨季错位。不能用某一站描述全国，也不能单凭季风到达日期断定农业收成。[印度气象部门的东北季风资料](https://mausam.imd.gov.in/chennai/mcdata/ne_monsoon_2023.pdf#page=5) |

## 自然地理数据

[图源 Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 为公共领域。使用自然地理图层，不调用行政区或争议界线。图层按展示尺度概化，只适合内部教学预览。用于正式出版、公开发布或成片前需另核合规底图、边界、标注、图例与审核要求。下载下列压缩包并按左列命名，即可用 extract.py 复算。脚本在读取前核验文件 SHA-256。

| 本地名 | 数据与版本 | 取用 |
|---|---|---|
| small.zip | [50m land 4.1.0](https://naturalearth.s3.amazonaws.com/50m_physical/ne_50m_land.zip) | 球体底图，原始比例尺 1∶5000 万。省略面积极小的多边形，保拓扑简化容差 0.16 度。用 D3 球面正射投影，中心纬度 34°N，经纬网间距 15° |
| rivers.zip | [10m rivers 5.0.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_rivers_lake_centerlines.zip) | 按 ne_id 与子线号抽取部分河段，顺下游重排，容差 0.035 度。保存独立子线，未补画缺段。长江含金沙江段。塔里木河数据仅为节选。红点沿原始线段作球面插值，出现位置与速度供辨向，不能用来计算实际流速 |
| land.zip | [10m land 5.1.1](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip) | 海峡局部等距圆柱投影，原始比例尺 1∶1000 万。裁剪至 92°E–113°E、10°S–12°N 后留内边距，容差 0.008 度。赤道为虚线，实线为标注引线 |
| marine.zip | [10m marine polygons 5.1.0](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_geography_marine_polys.zip) | 马六甲和新加坡海峡标签定位。以水域面扣除陆地后，取最大连通面内离边界较远的标注点，仅作识别，不把水域多边形发布为自然界线 |

巽他海峡按 [Marine Regions MRGID 4337](https://www.marineregions.org/rest/getGazetteerRecordsByName.json/Sunda%20Strait/) 的概略地名点约 105.85972°E、5.91861°S。该条目转引 Wikipedia，精度字段为 100000。另与 Natural Earth 的苏门答腊、爪哇两岛水陆关系交叉检查。三个点均在导出的陆地面之外。点位和圈大小不代表海峡范围、最窄处、航道中心或通行许可。图中 10m、50m 指比例尺分母中的百万，不是米级精度。

## 气候资料

日本气象厅东京气候中心 [ClimatView 口径](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/outline.html) 采用 1991—2020 年常年值。读取月总降水量的多年平均值，单位毫米。使用两个同口径站点。

- [孟买 Colaba 43057](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=43057)，18.90°N、72.82°E，海拔 10 米。6—9 月合计 2143.1，10—12 月合计 97.9。另一个 43003 站的月均降水栏为空，未把缺测数据记成零。
- [金奈 Minambakkam 43279](https://www.data.jma.go.jp/tcc/tcc/products/climate/climatview/graph_mkhtml_nrm.php?n=43279)，13.00°N、80.18°E，海拔 14 米。对应时段合计 464.0 和 862.4。二站共用零基线与相同纵轴。两个时段的月数不同，展示的是各自合计。

保存上述两个站点网页为 43057.html 与 43279.html。extract.py 核对站名、站号和 24 个非空月温与月雨数据格，分列取 12 个降水数值。若数据更新，须先查清常年值基期和站点版本，不能直接替换测试基准。

## 情境插画

五张 1536 × 1024 PNG 在本轮由 OpenAI image_gen 分别生成并原样复制。均为教学想象场景，未作实景、定位、测量或数据证据。渲染中原图保持静止与原始比例。球体、河流、海峡、定量对照和图表均用原始数据或明示的模拟量独立计算。

| 文件 | 观察任务 |
|---|---|
| tarim.png | 沙漠中的河道与河岸林，不能从画面推断河口 |
| plain.png | 河流、平原、农田与聚落，不能凭画面估算人口密度 |
| harbour.png | 日本濑户内海沿岸的工业情境，观察厂房、港口和铁路的相对关系 |
| strait.png | 海峡中的来往船舶，不对应某一实际航道或船舶通行规则 |
| rain.png | 印度东南沿海农田阵雨，单次天气不能说明雨季 |
