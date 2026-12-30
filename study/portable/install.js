// Explicit installation is limited to an exported archive served on the local computer.
const save=document.querySelector('#offline')
if(save&&'serviceWorker' in navigator&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  save.hidden=false
  save.onclick=async()=>{
    save.disabled=true
    save.textContent='正在保存课程…'
    try{
      const registration=await navigator.serviceWorker.register('../course-worker.js',{scope:'../',updateViaCache:'none'})
      const worker=registration.installing||registration.waiting||registration.active
      if(!worker)throw Error('尚未开始')
      if(worker.state!=='activated')await new Promise((resolve,reject)=>{
        function check(){
          if(worker.state==='activated')resolve()
          if(worker.state==='redundant')reject(Error('资源未保存完整'))
        }
        worker.addEventListener('statechange',check)
        check()
      })
      save.textContent='已保存，可离线使用'
    }catch{
      save.textContent='保存失败，点击重试'
      save.disabled=false
    }
  }
}
