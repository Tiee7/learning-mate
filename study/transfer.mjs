// Strict, local CSV interchange. No spreadsheet engine, network calls or HTML interpretation.
import {csv} from './review-model.mjs'
import {record,current,decisions,version} from './teacher.mjs'

export const bytesLimit=4*1024*1024
export function parse(text){
  if(typeof text!=='string'||text.length>bytesLimit||/[\0\ufffd]/u.test(text))throw Error('请使用不超过 4 MiB 的 UTF-8 CSV')
  const result=[]
  let field='',row=[],quoted=false,end=false
  const finish=()=>{
    if(row.length>=40||field.length>32000)throw Error('列数或字段长度超限')
    row.push(field);field='';end=false
  }
  text=text.replace(/^\uFEFF/,'')
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){
      if(c!=='"')field+=c
      else if(text[i+1]==='"'){field+='"';i++}
      else{quoted=false;end=true}
    }else if(c===',')finish()
    else if(c==='\n'||c==='\r'){
      if(c==='\r'&&text[i+1]==='\n')i++
      finish();result.push(row);row=[]
      if(result.length>2501)throw Error('超过 2500 条记录')
    }else if(end)throw Error('引号结束后有多余字符')
    else if(c==='"'){
      if(field)throw Error('字段中的双引号未转义')
      quoted=true
    }else field+=c
  }
  if(quoted)throw Error('缺少闭合双引号')
  if(field||end||row.length){finish();result.push(row)}
  if(result.length>2501)throw Error('超过 2500 条记录')
  return result
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const header=parse(csv([]))[0]
const col=name=>header.indexOf(name)
const mutable=['核验日期','依据或版本定位','实际差异','责任学科复核记录','复测结果','独立核对声明']
const editable=new Set([...mutable,'本地草记'].map(col))
export function preview(text,rows,notes={}){
  const [head,...body]=parse(text)
  if(!equal(head,header))throw Error('表头或格式版本不符。请重新导出第七轮 CSV')
  if(!body.length)throw Error('只有表头，没有复核行')
  const byKey=new Map(rows.map(r=>[r.key,r]))
  const seen=new Set(),changes={}
  let skipped=0,blank=0
  for(const [i,vals] of body.entries()){
    try{
      if(vals.length!==header.length)throw Error('列数不符')
      const get=label=>vals[col(label)]
      const key=get('核查号'),row=byKey.get(key)
      if(!row||row.kind==='matrix')throw Error('核查号未知或为只读矩阵')
      if(seen.has(key))throw Error('同一文件内核查号重复')
      seen.add(key)
      if(get('核查格式')!==version||get('学科提交')!==row.s.sha)throw Error('核查格式或学科版本不匹配')
      const expected=parse(csv([row]))[1]
      for(let j=0;j<vals.length;j++)if(!editable.has(j)&&vals[j]!==expected[j])
        throw Error('固定列不匹配（'+header[j]+'）')
      if(mutable.every(name=>!get(name))){blank++;continue}
      const note=record(row,{reviewer:get('责任学科复核记录'),date:get('核验日期'),locator:get('依据或版本定位'),
        reason:get('实际差异'),decision:Object.keys(decisions).find(k=>decisions[k]===get('复测结果')),confirm:get('独立核对声明')==='是'})
      const existing=current(row,notes)
      if(existing){
        if(!equal(existing,note))throw Error('与本地教师记录冲突，请先导出留存并撤回复核')
        skipped++
      }else changes[key]=note
    }catch(err){throw Error('第 '+(i+2)+' 行 · '+err.message)}
  }
  return {before:JSON.stringify(notes),changes,blank,skipped,total:body.length}
}
export function apply(plan,notes){
  if(plan.before!==JSON.stringify(notes))throw Error('本地记录已变化，请重新选择文件核验')
  return {...notes,...plan.changes}
}
export function rollback(previous,notes){
  if(!previous||previous.after!==JSON.stringify(notes))throw Error('记录已改变，请先检查最新版本')
  return JSON.parse(previous.before)
}
