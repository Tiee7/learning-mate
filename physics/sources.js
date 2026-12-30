export const authority = {
  moe:'https://www.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html',
  standard:'https://www.esph.com.cn/docs/2025-03/60a0fe4a92c8437a9a6032808610e662.pdf',
  pep:'https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240925_1995627.html',
  revision:'https://xuanshu.hep.com.cn/front/h5Mobile/bookDetails?bookId=697a4254e119ac972922bf54'
};
export const editions = [
  {
    label:'八年级上册 · 人教版 2024 审定',
    note:'纸面页码取目录各节起始页，绪言的观察与证据方法融入第一课。',
    source:'https://jymxkt.com/rht_soft_updata/jiaocai/物理八年级上册-2024新版本.pdf#page=5',
    verify:'https://www.51jiaoxi.com/wl/tb_v163414/'
  },
  {
    label:'八年级下册 · 人教版 2022 课标修订本',
    note:'以章、节定位。核过新版目录，具体印次待核。',
    source:'https://www.jiaocaixiazai.com/read/aec6de38-33d2-417a-bbdb-e39154a046a9/116.html',
    verify:'https://www.51jiaoxi.com/wl/tb_b3002645/'
  },
  {
    label:'九年级全一册 · 人教版 2022 课标修订本',
    note:'采用 2025 年上线的新目录，全年一册，不推定上下学期分界。具体印次待核。',
    source:'https://www.jiaocaixiazai.com/read/ed5f6a59-0cc5-47e9-adc3-0033711700ea/201.html',
    verify:'https://www.51jiaoxi.com/wl/tb_b3002646/p3/'
  }
];
export function editionIds(book) {
  return book === 3 ? [0,1,2] : [book];
}
