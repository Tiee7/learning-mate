// Build a clean, portable archive outside both repositories from verified outputs.
import {scenes,topics} from './plan.mjs'
import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,constants} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {OUT,ARCHIVE}=process.env
assert(OUT&&ARCHIVE&&resolve(OUT)!==resolve(ARCHIVE))
const sum=file=>createHash('sha256').update(read(file)).digest('hex')
const source=read('../../reviews/B01-v2/SHA256SUMS','utf8').trim().split('\n')
const packet=read('../../batches/B01.md','utf8')
const ts=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+(s%60).toFixed(2).padStart(5,'0')
const root=resolve(ARCHIVE,'mathematics/episodes'),batch=root+'/B01-v2'
mkdirSync(batch,{recursive:true})
const catalog=[]
const seek=[[],[0,39.92,72.85,93.39,118.55],[0,43.85,74.67,91.21,116.37],[0,46.27,72.7,88.77,116.8],[0,53.49,82.26,101.63,143.08],[0,54.69,87.03,113.88,162.96]]
const lines=['# 数学 B01 · 有理数','',
  '人教版七年级上册 2024 修订版第一章，覆盖 1.1 至 1.2.4。EPM006 只在片尾预告。本批没有背景音乐。五条 MP4 已带中文字幕，SRT 供另行使用。','',
  '[本地连续选课](index.html)　·　[逐课文件与校验记录](manifest.json)　·　[SHA-256](SHA256SUMS)','',
  '|课程|节次|片长|练习|答案|预告|资料|','|---|---|---|---|---|---|---|']
const sums=[]
for(let i=1;i<=5;i++){
  const ep='EPM00'+i,src=OUT+'/'+ep,dest=root+'/'+ep
  const meta=JSON.parse(read(src+'/qc.json','utf8'))
  const time=JSON.parse(read(src+'/timing.json','utf8'))
  const video=ep+'-v2.mp4'
  assert(meta.episode===ep&&sum(src+'/'+video)===meta.sha256)
  assert(meta.captions===time.rows.length-1)
  const title=scenes[i][0][2]
  const toFilm=t=>+(t+(t>meta.hold?5:0)).toFixed(2)
  const marks=seek[i].map(toFilm)
  mkdirSync(dest)
  copyFileSync(src+'/'+video,dest+'/'+video,constants.COPYFILE_EXCL)
  write(dest+'/subtitles-v2.srt',read(src+'/subtitles-v2.srt','utf8').trimEnd()+'\n')
  const trans=read(src+'/subtitles-v2.srt','utf8').trim().split('\n\n').map(row=>row.split('\n').at(-1))
  assert.equal(trans.length,meta.captions)
  write(dest+'/narration-v2.txt',trans.join('\n')+'\n')
  const brief=packet.split('## '+ep+' ｜ ')[1].split('\n## ')[0].trim()
    .replace('改成 |x|＝0 呢？','继续不加方向条件，改成 |x|＝0 呢？')
  const card=['# '+ep+' ｜ '+brief,'','## V2 音画索引','',
    '下表使用成片时间。讲解音轨由 Gemini 交付，Codex 对照五稿逐课直接复听。题后的独立思考比原声延长 5 秒，后半段时间相应顺延。文本为成片字幕顺序整理，不含未念的屏显备注。','',
    '|起始时间|画面内容|屏显重点|','|---|---|---|']
  const points=scenes[i].map(([s,,h,f])=>[toFilm(s),h,f])
  points.push([meta.hold,'独立作答','保留题目，倒数 5 秒'])
  points.sort((a,b)=>a[0]-b[0])
  for(const [start,h,f] of points)card.push('|'+ts(start)+'|'+[h,f].map(v=>v.replaceAll('|','&#124;')).join('|')+'|')
  card.push('','[依据、制作与校验](../B01-v2/README.md)　·　[字幕](subtitles-v2.srt)　·　[口播文本](narration-v2.txt)')
  write(dest+'/brief-v2.md',card.join('\n')+'\n')
  catalog.push({...meta,title,section:topics[i],marks,mp3_sha256:source[i-1].split(' ')[0],srt_sha256:sum(dest+'/subtitles-v2.srt')})
  lines.push('|['+ep+'　'+title+'](../'+ep+'/'+video+')|'+topics[i]+'|'+ts(meta.duration)+'|'+marks.slice(2).map(ts).join('|')+'|[时间表](../'+ep+'/brief-v2.md)|')
  for(const f of [video,'subtitles-v2.srt','brief-v2.md','narration-v2.txt'])sums.push(sum(dest+'/'+f)+'  ../'+ep+'/'+f)
}
lines.push('','## 复核范围','',
  'Gemini 交付稿与 Charon 标记的 Gemini TTS。V1 前三条原音保留，后两条采用 V2。Codex 对五条原声逐段完整复听，检查题后、读音、答案、数轴、预告和成片片段。未代替人工签字。EPM004 原校音记录中的 02:14.61 后接零的特例。真正的预告在原声 02:23.09，成片因作答留白在 02:28.08 切换预告画面。EPM005 第三问不带 x < −1。','',
  'Remotion 精确计量图、分组、数卡与数轴动画。视频 1600 × 900、25 fps、H.264 BT.709，单声道 AAC 48 kHz。逐帧解码后按 160 × 90 灰度缩图计算与对应渲染帧的平均绝对差。清单的 worst_mean_luma_error 为单帧最大值，correlation 为编码后声音同剪辑母版的相关系数。五课题后各加 5 秒，片尾留 0.8 秒。','',
  '目录对照[教师之家](https://www.renjiaoshe.com/p/530819.html)、[教习网](https://www.enxinlong.com/catalog/list?chapter_id=88283&tag_id=28)及[教育部数学课标第四学段](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582346895190.pdf#page=65)。题例为原创。未核当地纸书印次。','',
  '原音与原文在原私有云盘保留。公开归档仅含本批课程的成片、配套文字、索引和验证数据。打开本地选课页应一并保留五个相邻课号目录。')
write(batch+'/index.html',read('player.html','utf8').replace('/*CATALOG*/',JSON.stringify(catalog)))
write(batch+'/README.md',lines.join('\n')+'\n')
write(batch+'/manifest.json',JSON.stringify(catalog,null,2)+'\n')
for(const f of ['manifest.json','index.html','README.md'])sums.push(sum(batch+'/'+f)+'  '+f)
write(batch+'/SHA256SUMS',sums.join('\n')+'\n')
