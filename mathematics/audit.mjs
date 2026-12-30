import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {books,parseCourse} from './course.mjs'
import {readDrills,readFeedback} from './progression.mjs'
import {reference,diagnostic} from './tests/solutions.mjs'
import {config} from './labs.mjs'
import {modelFor} from './models.mjs'

const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name+'.txt'),'utf8')
const {lessons,chapters}=parseCourse(read('lessons'),read('practice'))
readDrills(read('drills'),lessons)
readFeedback(read('feedback'),lessons)
const names=lessons.map(i=>config(i.chapter,i.n)[0])
const lines=['# 数学逐课核查表','',
  '每行对应一个课次。课号链接到原始诊断，题组链接到本课五道题及解析，反馈链接到两个错项的独立检查提示。页面结尾加上 `#EPM编号` 可直达，例如 `#EPM129`。','',
  '本表由 `node audit.mjs` 生成。生成前比对 [独立参考计算](tests/solutions.mjs) 的 200 个诊断结果和 1,000 个变式结果，检查反馈与错项能否一一对应。数值复算允许浮点尾差，实际提交的分数与小数字符串按精确分数判等。','',
  '“分课”表示针对该课切换了章内默认实验。“章内”允许同章复用。标题计 '+new Set(names).size+' 种，不等于相互独立的算法数。EPM122 的额外模式“沿三边走”由按钮打开。结构和答案程序核对不等于数学教师审定。[问题记录](ROUND2.md) · [教材证据](SOURCES.md)','']
for(const [i,l] of lessons.entries()){
  const c=chapters[l.chapter-1]
  if(l===c.items[0] && (c.id-1)%6===0){
    lines.push('## '+books[c.book]+(c.book===5?'（暂定）':''),'',
      '|诊断|章节|核心疑问|诊断答案|两错项|五级题组|各级答案（依次）|默认实验|',
      '|---|---|---|---|---|---|---|---|')
  }
  assert.equal(l.answer,diagnostic[i],l.id)
  assert.equal(l.byChoice.length,2)
  l.drills.forEach((q,j)=>{
    const [p,d=1]=q.answer.split('/').map(Number)
    const expected=reference[i][j]
    assert.ok(q.binary?q.answer===expected:Math.abs(p/d-expected)<1e-10,q.id)
  })
  const start=i*6+2
  const custom=modelFor(l.n)||l.n<=2
  lines.push('|'+['['+l.id+'](lessons.txt#L'+(l.n+c.id)+')',l.section==='实践'?c.id+' 实践':l.section,l.title,l.answer,
    '[2/2](feedback.txt#L'+l.n+')','[5/5](drills.txt#L'+start+'-L'+(start+4)+')',
    l.drills.map(q=>q.answer).join('、'),(custom?'分课 · ':'章内 · ')+names[i]].join('|')+'|')
  if(l===c.items.at(-1) && (!(c.id%6)||c.id===34))lines.push('')
}
const output=lines.join('\n')
if(process.argv.includes('--check'))assert.equal(readFileSync(file('AUDIT.md'),'utf8'),output,'请执行 node audit.mjs 更新逐课核查表')
else writeFileSync(file('AUDIT.md'),output)
console.log('200 diagnostics / 400 distractors / 1000 drills. Model titles',new Set(names).size)
