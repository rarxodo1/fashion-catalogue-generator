import {replicateClient} from './replicate.js'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {plan,prompt} from './plan.js'
import {crc32} from 'node:zlib'
import {randomUUID} from 'node:crypto'
import {tmpdir} from 'node:os'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {join} from 'node:path'

const host='127.0.0.1:8787', key=process.env.OPENAI_API_KEY
const model=process.env.IMAGE_MODEL || 'gpt-image-2.6-sunburst'
const token=process.env.REPLICATE_API_TOKEN?.trim()
const replicate=replicateClient(token)
const dir=await mkdtemp(join(tmpdir(),'catalogue-'))
let job, busy=false
const staticFiles={'/':'index.html','/ui.js':'ui.js','/plan.js':'plan.js','/style.css':'style.css'}
const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',html:'text/html',js:'text/javascript',css:'text/css'}
async function generate(j,i){
  if(j.demo) return j.photos[0]
  if(j.provider==='replicate')return replicate(j,prompt(j.shots[i],j.notes))
  const form=new FormData()
  for(const photo of j.photos) form.append('image[]',new Blob([photo.data],{type:types[photo.ext]}),'reference.'+photo.ext)
  for(const [k,v] of Object.entries({model,prompt:prompt(j.shots[i],j.notes),quality:j.quality,size:'1024x1024',output_format:'jpeg',output_compression:'95'})) form.append(k,v)
  const r=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+key},body:form,signal:AbortSignal.timeout(300000)})
  if(!r.ok) throw Error('OpenAI HTTP '+r.status+'. Check access, billing, rate limits and input.')
  const data=Buffer.from((await r.json()).data[0].b64_json,'base64')
  if(data.readUInt16BE()!==0xffd8) throw Error('Expected JPEG.')
  return {data,ext:'jpg'}
}
async function run(j){
  busy=true
  j.status='Running'
  try{
    while(j.files.length<j.shots.length && j.status==='Running'){
      const i=j.files.length, {data,ext}=await generate(j,i)
      const label=[j.demo?'TEST':j.sku,String(i+1).padStart(2,'0'),j.shots[i].view,j.shots[i].size].filter(Boolean).join('_').replace(/[^a-z0-9_-]/gi,'-')
      const name=label+'.'+ext
      await writeFile(join(dir,name),data)
      j.files.push(name)
      j.predictionId=null
    }
    j.status=j.files.length===j.shots.length?'Complete':'Paused'
  }catch(e){j.status='Paused. '+e.message}
  finally{busy=false}
}
// Stream uncompressed ZIP entries one at a time. Images are already compressed.
async function archive(res,files){
  const index=[]
  let offset=0
  function record(...fields){
    return Buffer.concat(fields.map(v=>{
      if(Buffer.isBuffer(v))return v
      const b=Buffer.alloc(Array.isArray(v)?4:2)
      if(b.length===4)b.writeUInt32LE(v[0]);else b.writeUInt16LE(v)
      return b
    }))
  }
  for(const file of files){
    const data=await readFile(join(dir,file)), name=Buffer.from(file)
    const fields=[20,0,0,0,33,[crc32(data)],[data.length],[data.length],name.length,0]
    const header=record([0x04034b50],...fields,name)
    index.push(record([0x02014b50],20,...fields,0,0,0,[0],[offset],name))
    offset+=header.length+data.length
    res.write(header)
    if(res.destroyed)return
    await new Promise(resolve=>res.write(data,resolve))
  }
  const central=Buffer.concat(index)
  res.end(record(central,[0x06054b50],0,0,files.length,files.length,[central.length],[offset],0))
}
createServer(async(req,res)=>{
  const path=req.url
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'")
  function json(value){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
  try{
    if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host))throw Error('Use http://'+host)
    if(req.method==='GET'){
      if(Object.hasOwn(staticFiles,path)){
        const file=staticFiles[path]
        res.setHeader('Content-Type',types[file.split('.')[1]])
        return res.end(await readFile(new URL(file,import.meta.url)))
      }
      if(path==='/status')return json({ready:!!key,replicateReady:!!token,model,busy,job:job&&{id:job.id,provider:job.provider,status:job.status,files:job.files,shots:job.shots,demo:job.demo}})
      if(job && path==='/zip' && job.files.length){
        res.setHeader('Content-Type','application/zip')
        res.setHeader('Content-Disposition','attachment; filename="'+(job.demo?'test':job.sku)+'-catalogue.zip"')
        return await archive(res,[...job.files])
      }
      if(job?.files.includes(path.slice(1))){
        res.setHeader('Content-Type',types[path.split('.').pop()])
        return res.end(await readFile(join(dir,path.slice(1))))
      }
    }
    if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers.origin!=='http://'+host)throw Error('Invalid request')
    let body=''
    for await(const chunk of req){body+=chunk.toString('latin1');if(body.length>23000000)throw Error('Upload too large')}
    const data=JSON.parse(Buffer.from(body,'latin1').toString())
    if(path==='/pause' && busy && job.id===data.id){job.status='Stopping';return json({})}
    if(busy)throw Error('Batch in progress')
    if(path==='/resume' && job && job.id===data.id && job.files.length<job.shots.length){run(job);return json({})}
    const provider=data.provider??'openai'
    if(!['openai','replicate'].includes(provider))throw Error('Unknown provider')
    const configured=provider==='replicate'?token:key
    if(path!=='/start'||(!configured && data.demo!==true)||!['low','medium','high'].includes(data.quality)||
      !/^[a-z0-9_-]{1,40}$/i.test(data.sku)||data.notes.length>1500||data.sizes.length>250||
      !data.photos.length||data.photos.length>4)throw Error('Check settings and API key')
    const shots=plan(data)
    const photos=data.photos.map(s=>{
      const [,ext,b64]=s.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/)||[]
      if(!ext)throw Error('Use JPEG, PNG or WebP')
      return {data:Buffer.from(b64,'base64'),ext:ext==='jpeg'?'jpg':ext}
    })
    if(job)for(const file of job.files)await rm(join(dir,file),{force:true})
    job={id:randomUUID(),provider,shots,photos,notes:data.notes,sku:data.sku,quality:data.quality,demo:data.demo===true,files:[]}
    run(job)
    json({})
  }catch(e){if(res.headersSent)return res.destroy();res.statusCode=400;json({error:e.message})}
}).listen(8787,'127.0.0.1',()=>console.log('Open http://'+host))
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,async()=>{await rm(dir,{recursive:true,force:true});process.exit()})
