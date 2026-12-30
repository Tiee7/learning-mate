'use strict';
// Original assessment briefs only. Each speaking script and its voice recording belong to Gemini.
module.exports={
  '7B06':{
    reading:'鉴真 jiàn zhēn、玄奘 xuán zàng、天竺 tiān zhú、奈良 nài liáng。口述者玄奘和编撰者辩机分开说。',
    boundary:'第六次东渡成功、到达日本和入奈良传戒要分步讲。754 年对应在奈良东大寺传戒，避免把首次登陆地点写为奈良。',
    link:'[唐招提寺记载的第六次东渡](https://www.toshodaiji.jp/ganjin.html) · [奈良县年表](https://www.pref.nara.jp/secure/79231/02-1.pdf#page=9)',
    seconds:5,
    prompt:'甲卡写“西行求法，回国译经”，乙卡写“东渡日本，传播佛学”。给两卡填人名，再把《大唐西域记》归入其中一张卡，说明理由。',
    answer:'甲是玄奘，乙是鉴真。书归甲，书中沿途见闻由玄奘口述、辩机编撰。判断依据包含旅程方向和成书关系。'
  },
  '7B07':{
    reading:'雕版 diāo bǎn、大衍历 dà yǎn lì、咸通 xián tōng。把“八六八年”与“咸通九年”指向同一印本。',
    boundary:'868 年是卷末题记所载印制年代。敦煌藏经洞是发现地点，不能由发现地点断定印刷地点。雕版与活字是两种技术。',
    link:'[英国图书馆国际敦煌项目的藏经洞藏品说明](https://idp.bl.uk/discover/learning/dunhuang/collection-items/cave-17-the-library-cave/)',
    seconds:3,
    prompt:'两张展签只能保留一张。甲写“868 年在敦煌发明了印刷术”，乙写“至迟到 868 年已有雕版印本”。卷末纪年和印本本身支持哪一张？',
    answer:'保留乙。题记和印刷方式可以证明当时已有雕版印本，无法单独证明这项技术最早出现的时间和地点。'
  },
  '7B08':{
    reading:'赵匡胤 zhào kuāng yìn、枢密院 shū mì yuàn、三衙 sān yá、调兵 diào bīng。',
    boundary:'枢密院和三衙用于解释军权分工。通判监督知州属于地方治理。不能由机构分工推出皇帝失去最高决策权，或北宋每场战争必败。',
    link:'[中国社会科学网《宋代的文官掌军制度及其效应》](https://www.cssn.cn/dkzgxp/zgxp_zgshkx/2022nd7q/202208/t20220829_5482363.shtml)',
    seconds:3,
    prompt:'甲卡记枢密院调兵、三衙统兵，乙卡记通判监督知州。要解释朝廷怎样防止一名武将独掌兵权，优先选哪张？',
    answer:'选甲。调兵与统兵职权分开，有助于相互制约。乙适合说明地方行政监督。'
  },
  '7B09':{
    reading:'契丹 qì dān、党项 dǎng xiàng、澶州 chán zhōu、澶渊 chán yuān、岁赐 suì cì。',
    boundary:'用公元纪年区分 1004 年辽军南下与 1005 年初订盟。宋给辽岁币，宋给西夏的钱物称岁赐。讲岁币时先点明谁给谁。',
    link:'[国家民委资料所述宋辽订盟经过](https://www.neac.gov.cn/seac/c103391/202311/1168681.shtml) · [福建省政府所载订盟年代和岁币方向](https://www.fj.gov.cn/zwgk/ztzl/sxzygwzxsgzx/sdjj/wvjj/202408/t20240823_6505929.htm)',
    seconds:5,
    prompt:'时间轴上有 1004 年和 1005 年两处空格，把辽军南下、宋辽订盟分别放进去。再给“岁币”画一条给付方向箭头。',
    answer:'1004 年辽军南下，1005 年宋辽订盟。岁币由北宋给辽。答成宋给西夏的岁赐，说明把两次议和混在了一起。'
  },
  '7B10':{
    reading:'郾城 yǎn chéng、秦桧 qín huì、对峙 duì zhì。注意区分郾城和盐城。',
    boundary:'1140 年郾城战果与后来和议所定分界分别取证。图上郾城是战场位置，长期分界不能从单次战果推算。预告第 11 课时另起一条蒙古兴起、元朝建立与统一的时间线。',
    link:'[河南省高级人民法院所载郾城战事](https://www.hncourt.gov.cn/public/detail.php?id=199775) · [陕西地方志分界资料](https://dfz.shaanxi.gov.cn/zslm/fzzlk/xbsxsz/szdylpdf/201404/P020240923616206405975.pdf#page=182)',
    seconds:5,
    prompt:'同学把郾城战果记录当成宋金分界的依据。请写出这场战役的年份，再指出查分界该换用哪类材料。',
    answer:'1140 年。战果记录能说明岳飞军在郾城取胜，查宋金分界需核对绍兴和议相关记载。一次胜利不足以证明南宋收复全部北方。'
  }
};
