import {plan} from './plan.js'
const el=id=>document.getElementById(id)
const form=el('setup'), fields=form.elements
let job,ready=false,replicateReady=false,editing=false,urls=[],last=''
function settings(){
  const data=Object.fromEntries(new FormData(form))
  return {...data,age:+data.age,count:+data.count,demo:fields.demo.checked}
}
function render(shots,files=[]){
  el('total').textContent=shots.length+' shots'
  el('grid').replaceChildren(...shots.map((s,i)=>{
    const card=document.createElement('article')
    if(files[i]){
      const link=document.createElement('a'),img=new Image()
      link.href='/'+files[i]
      link.target='_blank'
      img.src=link.href+''
      img.alt=files[i]
      link.append(img)
      card.append(link)
    }
    for(const [tag,value] of [['b',String(i+1).padStart(2,'0')+' / '+s.view],['h3',s.scene],['small',s.prop+(s.size?' · '+s.size:'')]]){
      const node=document.createElement(tag)
      node.textContent=value
      card.append(node)
    }
    card.title=s.casting
    return card
  }))
}
function preview(){
  if(el('controls').disabled)return
  const data=settings()
  el('ageLabel').hidden=data.audience==='Women'
  const isReplicate=data.provider==='replicate'
  const configured=isReplicate?replicateReady:ready
  const name=isReplicate?'Replicate':'OpenAI'
  const variable=isReplicate?'REPLICATE_API_TOKEN':'OPENAI_API_KEY'
  el('qualityLabel').hidden=isReplicate
  el('start').textContent=data.demo?'Run free test':'Generate '+data.count+(data.count===1?' image':' images')
  el('hint').textContent=data.demo?'Local copies only. No AI or charges.':configured?'Paid generation via '+name+(isReplicate?' · 1 MP square JPEG.':'.'):'Add '+variable+' to .env and restart.'
  el('start').disabled=!data.demo&&!configured
  try{render(plan(data))}catch(e){el('hint').textContent=e.message;el('start').disabled=true}
}
form.oninput=preview
el('photos').onchange=()=>{
  urls.forEach(url=>URL.revokeObjectURL(url))
  urls=Array.from(el('photos').files,f=>URL.createObjectURL(f))
  el('preview').replaceChildren(...urls.map(url=>{const img=new Image();img.src=url;return img}))
}
async function refresh(){
  const state=await (await fetch('/status')).json()
  ready=state.ready
  replicateReady=state.replicateReady
  el('connection').textContent=[replicateReady&&'Replicate',ready&&'OpenAI'].filter(Boolean).join(' + ')||'Test mode available'
  job=state.job
  if(!job||editing)return
  el('controls').disabled=true
  el('title').textContent=job.demo?'Test copies':job.provider==='replicate'?'Replicate catalogue':'OpenAI catalogue'
  el('progress').textContent=job.status+' · '+job.files.length+' of '+job.shots.length
  el('pause').hidden=job.status==='Complete'
  el('pause').textContent=state.busy?'Pause after current shot':'Resume'
  el('download').hidden=!job.files.length
  el('reset').hidden=state.busy
  if(last!==job.id+job.files.length){render(job.shots,job.files);last=job.id+job.files.length}
}
async function send(path,data){
  try{
    const result=await (await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})).json()
    if(result.error)throw Error(result.error)
    editing=false
    await refresh()
  }catch(e){alert(e.message)}
}
el('reset').onclick=()=>{
  editing=true
  el('controls').disabled=false
  for(const id of ['pause','download','reset'])el(id).hidden=true
  el('title').textContent='Shot plan'
  el('progress').textContent='Download previous results before replacing the batch.'
  preview()
}
el('pause').onclick=()=>{
  const resume=el('pause').textContent==='Resume'
  if(resume&&!job.demo&&!confirm('Resume paid API requests? A failed request may already have been billed.'))return
  send(resume?'/resume':'/pause',{id:job.id})
}
form.onsubmit=async event=>{
  event.preventDefault()
  const data=settings(),files=[...el('photos').files]
  if(files.length>4||files.reduce((sum,f)=>sum+f.size,0)>15000000)return alert('Choose up to four photos totaling 15 MB or less.')
  if(job&&!confirm('Replace the previous batch and remove its files?'))return
  const service=data.provider==='replicate'?'Replicate (FLUX.2 Pro)':'OpenAI'
  if(!data.demo&&!confirm('Send your references and instructions to '+service+' for up to '+data.count+' paid image request(s)?'))return
  el('start').disabled=true
  try{
    data.photos=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result)
      reader.onerror=()=>reject(reader.error)
      reader.readAsDataURL(file)
    })))
    await send('/start',data)
  }finally{el('start').disabled=false}
}
await refresh()
if(ready&&!replicateReady)fields.provider.value='openai'
preview()
setInterval(()=>refresh().catch(()=>el('connection').textContent='Server unavailable'),2000)
