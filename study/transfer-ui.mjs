import {apply,preview,rollback,bytesLimit} from './transfer.mjs'
import {version} from './teacher.mjs'

export function batch(rows,store,refresh){
  const $=id=>document.getElementById(id)
  const key='learning-mate.review.teacher.'+version
  const load=()=>store.get(key)
  let undo,plan,epoch=0
  const say=t=>{$('transferStatus').textContent=t}
  const reset=()=>{epoch++;plan=null;$('acceptBatch').disabled=true;$('batchFile').value=''}
  function commit(before,next,text){
    const after=JSON.stringify(next)
    if(JSON.stringify(load())!==JSON.stringify(before))throw Error('另一页面已更新，请刷新后重试')
    store.set(key,next)
    undo={before:JSON.stringify(before),after}
    $('undoBatch').disabled=false
    reset();refresh();say(text+'。仍未放行。')
  }
  $('batchFile').onchange=async e=>{
    const file=e.target.files[0]
    reset()
    if(!file)return
    const id=epoch
    try{
      if(!/\.csv$/i.test(file.name)||file.size>bytesLimit)throw Error('请选择不超过 4 MiB 的 CSV')
      const data=await file.arrayBuffer()
      if(id!==epoch)return
      let text
      try{text=new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{throw Error('文件编码错误，请另存为 UTF-8 CSV')}
      plan=preview(text,rows,load())
      const count=Object.keys(plan.changes).length
      say('检查 '+plan.total+' 行 · 待写入 '+count+' 条 · 已有相同 '+plan.skipped+' 条 · 空白 '+plan.blank+' 行。'+(count?'请确认导入。':'无需导入。'))
      $('acceptBatch').disabled=!count
    }catch(error){if(id===epoch)say('整份未导入 · '+error.message)}
  }
  $('acceptBatch').onclick=()=>{
    try{
      const before=load()
      commit(before,apply(plan,before),'已导入 '+Object.keys(plan.changes).length+' 条教师记录')
    }catch(err){reset();say('整份未导入 · '+err.message)}
  }
  $('undoBatch').onclick=()=>{
    try{
      store.set(key,rollback(undo,load()))
      undo=null;$('undoBatch').disabled=true
      reset();refresh();say('已撤销上次记录变更。仍未放行。')
    }catch(err){say(err.message)}
  }
  return {load,
    change(id,v,before){
      const next={...before}
      if(v)next[id]=v
      else delete next[id]
      commit(before,next,v?'已保存复核意见':'已撤回此项，可重新核对')
    }}
}
