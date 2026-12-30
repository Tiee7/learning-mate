// Build a clean, portable archive outside both repositories from verified outputs.
import {marks as seek,scenes,topics} from './plan.mjs'
import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,constants} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {id} from './time.mjs'
const {OUT,ARCHIVE}=process.env
assert(OUT&&ARCHIVE&&resolve(OUT)!==resolve(ARCHIVE))
const sum=file=>createHash('sha256').update(read(file)).digest('hex')
const source=read('../../reviews/B02-v1/SHA256SUMS','utf8').trim().split('\n')
const packet=read('../../batches/B02.md','utf8')
const ts=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+(s%60).toFixed(2).padStart(5,'0')
const root=resolve(ARCHIVE,'mathematics/episodes'),batch=root+'/B02-v1'
mkdirSync(batch,{recursive:true})
const catalog=[]
const lines=['# 数学 B02 · 有理数与运算','',
  '人教版七年级上册 2024 修订版，第一章 1.2.5，第二章 2.1.1、2.1.2 和 2.2.1。EPM011 只在片尾预告。五条 MP4 均含中文字幕和讲解，无背景音乐。另附 SRT 供选用。','',
  '[本地连续选课](index.html)　·　[逐课文件与校验记录](manifest.json)　·　[SHA-256](SHA256SUMS)','',
  '|课程|节次|片长|练习|答案|预告|资料|','|---|---|---|---|---|---|---|']
const sums=[]
for(let i=6;i<=10;i++){
  const ep=id(i),src=OUT+'/'+ep,dest=root+'/'+ep
  const meta=JSON.parse(read(src+'/qc.json','utf8'))
  const time=JSON.parse(read(src+'/timing.json','utf8'))
  const video=ep+'-v1.mp4'
  assert(meta.episode===ep&&sum(src+'/'+video)===meta.sha256)
  assert(meta.captions===time.rows.length-1)
  const title=scenes[i][0][2]
  const marks=seek[i]
  assert(Math.abs(marks[3]-meta.end)<.01)
  assert(source[i-6].endsWith('  '+ep+'.mp3'))
  mkdirSync(dest)
  copyFileSync(src+'/'+video,dest+'/'+video,constants.COPYFILE_EXCL)
  write(dest+'/subtitles-v1.srt',read(src+'/subtitles-v1.srt','utf8').trimEnd()+'\n')
  const trans=read(src+'/subtitles-v1.srt','utf8').trim().split('\n\n').map(row=>row.split('\n').at(-1))
  assert.equal(trans.length,meta.captions)
  write(dest+'/narration-v1.txt',trans.join('\n')+'\n')
  const brief=packet.split('## '+ep+' ｜ ')[1].split('\n## ')[0].trim()
    .replace(/^- 画面按本题取用章内素材.*\n/m,'')
    .replace('异号相加取绝对值的差，符号随绝对值较大的数。','异号且绝对值不等时，用大绝对值减小绝对值，符号随绝对值较大的数。两数互为相反数时，和为 0。')
  const card=['# '+ep+' ｜ '+brief,'','## V1 音画索引','',
    '下表使用成片时间。讲解音轨由 Gemini 交付，Codex 对照五稿逐课直接复听。口播文本由成片字幕顺序整理，不含未念的屏显备注。'+(i===7?'本课将题目前 4.356 秒原录音静段移至题干后，语音顺序和总长不变。':''),'',
    '|起始时间|画面内容|屏显重点|','|---|---|---|']
  const points=scenes[i].map(([s,,h,f])=>[s,h,f])
  points.push([meta.hold,'独立作答','保留题目，倒数 '+(i===6?3:5)+' 秒'])
  points.sort((a,b)=>a[0]-b[0])
  for(const [start,h,f] of points)card.push('|'+ts(start)+'|'+[h,f].map(v=>v.replaceAll('|','&#124;')).join('|')+'|')
  card.push('','[依据、制作与校验](../B02-v1/README.md)　·　[字幕](subtitles-v1.srt)　·　[口播文本](narration-v1.txt)')
  write(dest+'/brief-v1.md',card.join('\n')+'\n')
  catalog.push({...meta,title,section:topics[i],marks,mp3_sha256:source[i-6].split(' ')[0],srt_sha256:sum(dest+'/subtitles-v1.srt')})
  lines.push('|['+ep+'　'+title+'](../'+ep+'/'+video+')|'+topics[i]+'|'+ts(meta.duration)+'|'+marks.slice(2).map(ts).join('|')+'|[时间表](../'+ep+'/brief-v1.md)|')
  for(const f of [video,'subtitles-v1.srt','brief-v1.md','narration-v1.txt'])sums.push(sum(dest+'/'+f)+'  ../'+ep+'/'+f)
}
lines.push('','## 复核范围','',
  '采用 Gemini 交付的五份稿件与标记为 Charon 的五条 Gemini TTS 录音。Codex 对五条原声逐段完整复听，核对数值、读法、思考留白、下一课，另抽查成片音画。以上为模型听辨，未作人工签字。EPM007 的原始长停顿位于题目前，成片中将其中 4.356 秒安静段移至题后。EPM006 留 3 秒，其他各课留 5 秒。每课片尾另留 0.75 秒。','',
  '动态数轴、数卡、温度刻度和算式使用 Remotion 绘制。第 8 课预告和第 9 课开头的冬景采用生图模型原图。视频为 1600 × 900、25 fps、H.264 BT.709，单声道 AAC 48 kHz。逐帧解码后按 160 × 90 灰度缩图计算与对应渲染帧的平均绝对差。清单的 worst_mean_luma_error 为单帧最大值，correlation 为编码后声音同剪辑母版的相关系数。','',
  '目录对照[教师之家](https://www.renjiaoshe.com/p/530819.html)、[教习网](https://www.enxinlong.com/catalog/list?chapter_id=88283&tag_id=28)及[教育部数学课标第四学段](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582346895190.pdf#page=65)。题例为原创。未核当地纸书印次。','',
  '原音与原文在原私有云盘保留。公开归档仅含本批课程的成片、配套文字、索引和验证数据。打开本地选课页应一并保留五个相邻课号目录。')
write(batch+'/index.html',read('../B01/player.html','utf8').replaceAll('B01-v2','B02-v1').replaceAll('-v2','-v1').replace('01–05','06–10').replaceAll('有理数','有理数与运算').replace('/*CATALOG*/',JSON.stringify(catalog)))
write(batch+'/README.md',lines.join('\n')+'\n')
write(batch+'/manifest.json',JSON.stringify(catalog,null,2)+'\n')
for(const f of ['manifest.json','index.html','README.md'])sums.push(sum(batch+'/'+f)+'  '+f)
write(batch+'/SHA256SUMS',sums.join('\n')+'\n')
