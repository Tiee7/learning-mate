'use strict';
// Build a graph from chapter data. The teaching sequence, review links and event time are independent.
const Course = (() => {
  const books = [], lessons = [];
  const codes = ['7A','7B','8A','8B','9A','9B'];
  const num = n => String(n).padStart(2,'0');
  const standardUrl = 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582345700037.pdf';
  const archive = 'https://tiee7.github.io/mrcloud/history/?ep=';
  const unitTitles = [
    ['史前与文明起源','夏商周与社会变革','秦汉大一统','三国两晋南北朝'],
    ['隋唐的繁荣与开放','辽宋夏金元','明清至鸦片战争前'],
    ['列强入侵与反抗','近代化探索与民族危机','辛亥革命与民国初年','新民主主义革命兴起','国共合作与革命道路','中华民族抗日战争','人民解放战争'],
    ['新中国与社会主义制度','探索与建设','改革开放起步','改革开放新阶段','全面建设小康社会','中国特色社会主义新时代','新征程'],
    ['早期文明','希腊与罗马','中古欧洲','中古亚非美','新航路与世界联系','资产阶级革命','工业革命与工人运动'],
    ['民族解放与改革','工业化与社会变化','第一次世界大战前后','经济危机与第二次世界大战','冷战与战后世界','当代世界']
  ];
  // Each entry points to a useful earlier concept. A dash means basic source literacy.
  const prerequisite = [
    '- 1 2 3 4 5 5 4 6 9 10 11 12 12 8 13 16 17 17 15 3',
    '7A19 1 2 3 7A19 7A14 7A20 4 8 9 10 7A18 6 7 11 13 15 11 15 12 14 7A21',
    '7B19 1 1 2 4 5 5 6 8 9 10 11 12 13 14 7 16 17 18 19 20 12',
    '8A21 1 2 8A19 3 5 4 5 8 9 10 11 12 7 13 15 14 16 18 13 14 19 22 16',
    '7A03 1 1 1 2 5 6 7 6 7B06 7B13 1 8 13 14 13 16 17 13 19 20 21',
    '9A15 9A19 9A17 9A10 9A19 9A19 9A13 9A19 8 8 10 1 5 13 14 15 15 11 12 16 15 21'
  ].map(x=>x.split(' '));
  // Approximate sort keys only. Never expose these as dates or use them to grade chronological inference.
  const keys = [
    [-700000,-5000,-3000,-1046,-770,-356,-500,-1250,-221,-209,-202,-127,25,-138,105,208,280,317,494,540,-2100],
    [605,627,713,755,641,754,868,960,1005,1140,1271,1150,1260,1045,1380,1405,1636,1684,1729,1600,1637,550],
    [1842,1860,1853,1865,1895,1898,1901,1905,1912,1915,1919,1921,1924,1927,1935,1936,1937,1940,1945.09,1945.1,1948,1921.08],
    [1949,1950,1954,1955,1961,1960,1971,1978.12,1978.11,1984,1987,1992,1997,2001,2005,2008.08,2008.12,2012,2017.1,2014,2013,2021,2022,2017.09],
    [-7400,-1750,-2550,-250,-440,-27,827,1231,540,646,830,1450,1350,1522,1788,1689,1776,1804,1765,1848,1871,1888],
    [1811,1861,1863,1868,1880,1833,1859,1914,1919,1917,1921,1930,1933,1938,1943,1949,1957,1978,1955,1995,1945,2015]
  ];
  const episodeEnds = [
    [], [4,7,11,14,18,22], [3,7,10,14,18,22], [4,7,11,14,17,21,24], [4,6,9,12,15,18,22], [4,7,10,12,15,18,20,23]
  ];
  const videos = [1,1,2,3,4,4,5,3,6,6,7,7,9,8,9,10,10,11,11,12,2];
  function standard(index,n,u){
    let section, page, item;
    if(index===1&&n===22)return {label:'中国古代史 学业要求 2.2',url:standardUrl+'#page=21'};
    if(index<2){
      section='中国古代史'; item=index===0?(n===21?1:u):u+4;
      page=item<=2?12:item===7?14:13;
    } else if(index===2){
      section='中国近代史'; item=[1,1,2,4,4,5,6][u-1]; page=n<=12?19:20;
    } else if(index===3){
      section='中国现代史'; item=[1,2,3,3,3,4,4][u-1]; page=item<=3?24:25;
    } else if(index===4 && n<=12){
      section='世界古代史'; item=n<=6?1:2; page=29;
    } else if(index===4 || n<=7){
      section='世界近代史'; item=index===4?(n===13?1:n<=15?2:n<=18?3:4):(n<=4?5:n<=6?6:7);
      page=item<=4||(item===5&&n===1)?32:33;
    } else {
      section='世界现代史'; item=n<=10?1:n<=13?2:n<=15?3:n<=19?4:5; page=item<=2||n===14?36:37;
    }
    let extra=index===2&&n===11?'、1.2、1.3':index===2 && [4,5,6,9,10,11,17,21].includes(n)?'、1.3':'';
    return {label:section+' 1.'+item+extra,url:standardUrl+'#page='+(page+7)};
  }
  function register(name, version, urls, raw) {
    const i=books.length, code=codes[i];
    const book={name,version,urls,code,units:unitTitles[i],items:[]};
    books.push(book);
    for(const line of raw.trim().split('\n')){
      const fields=line.trim().split('|').map(x=>x.trim());
      if(fields.length!==13||fields.some(x=>!x)) throw Error('字段缺失 '+line);
      const [unit,no,title,question,date,event,place,coordinates,notes,source,material,claim,trap]=fields;
      const n=Number(no), u=Number(unit), pos=lessons.length;
      const [lat,lon]=coordinates.split(',').map(Number);
      const p=prerequisite[i][n-1];
      const pre=p==='-' ? null : p.includes('A')||p.includes('B')?p:code+num(p);
      const related=i===0?(n===21?'旧片 02、13 可辅助，未单独成片':'旧片 '+num(videos[n-1])+' 可复习'):
        '合讲旧稿 '+code+'·'+(i===5&&[20,21].includes(n)?'07、08':num(episodeEnds[i].findIndex(end=>n<=end)+1))+'，待按新课核改';
      const entry={id:code+num(n),n,u,pos,book,name,title,question,date,event,place,lat,lon,notes,source,material,claim,trap,
        pre,key:keys[i][n-1],unitTitle:book.units[u-1],standard:standard(i,n,u),related,
        video:i===0?archive+num(videos[n-1]):null,batch:i===0?null:'H'+num(Math.floor((pos-21)/5)+1)};
      lessons.push(entry);
      book.items.push(entry);
    }
    book.timeline=book.items.slice().sort((a,b)=>a.key-b.key);
  }
  const get = id=>lessons.find(x=>x.id===id);
  const next = l=>lessons[l.pos+1];
  const unit = l=>l.book.items.filter(x=>x.u===l.u);
  const preview = l=>next(l)?next(l).title+' · '+next(l).question:'跨册研习《展柜里的证据》 · 山谷里的坝与山脊上的梯田，能说明两地居民曾直接来往吗？';
  return {books,lessons,register,get,next,unit,preview,archive,standardUrl};
})();
const register=Course.register;
if(typeof module!=='undefined') module.exports=Course;
