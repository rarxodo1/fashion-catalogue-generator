import {setTimeout as wait} from 'node:timers/promises'

const endpoint='https://api.replicate.com/v1'
const modelPath='/models/black-forest-labs/flux-2-pro/predictions'

// Keep the token on the server and restrict it to the Replicate API.
export function replicateClient(token,request=fetch,sleep=wait){
  async function api(path,options={}){
    const response=await request(endpoint+path,{
      ...options,redirect:'error',signal:AbortSignal.timeout(90000),
      headers:{Authorization:'Bearer '+token,...options.headers}
    })
    if(!response.ok) throw Error('Replicate HTTP '+response.status+'. Check token, billing, inputs and rate limits.')
    return response.json()
  }

  async function upload(photo){
    const body=new FormData()
    const type=photo.ext==='jpg'?'jpeg':photo.ext
    body.append('content',new Blob([photo.data],{type:'image/'+type}),'reference.'+photo.ext)
    const file=await api('/files',{method:'POST',body})
    if(!file.urls?.get)throw Error('Missing Replicate file URL.')
    return file
  }

  return async function generate(job,prompt){
    // A paused job keeps its prediction ID, even if polling or download fails.
    let prediction
    if(!job.predictionId){
      job.uploads??=[]
      for(const [i,photo] of job.photos.entries()){
        const file=job.uploads[i]
        if(!file || Date.parse(file.expires_at)<Date.now()+60000){
          job.uploads[i]=await upload(photo)
        }
      }
      const input={prompt,input_images:job.uploads.map(file=>file.urls.get),
        aspect_ratio:'1:1',resolution:'1 MP',output_format:'jpg',output_quality:95}
      prediction=await api(modelPath,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({input})})
      if(!/^[a-zA-Z0-9_-]+$/.test(prediction.id||''))throw Error('No valid prediction ID. Check Replicate before retrying.')
      job.predictionId=prediction.id
    }
    const path='/predictions/'+job.predictionId
    prediction??=await api(path)
    for(let i=0;prediction.status!=='succeeded';i++){
      if(['failed','canceled','aborted'].includes(prediction.status)){
        job.predictionId=null
        throw Error('Prediction '+prediction.status+'. Review Replicate logs before retrying.')
      }
      if(i>=150)throw Error('Still waiting for Replicate. Resume to check this prediction again.')
      await sleep(2000)
      prediction=await api(path)
    }
    const url=new URL(prediction.output)
    if(url.protocol!=='https:'||!(url.hostname==='replicate.delivery'||url.hostname.endsWith('.replicate.delivery'))){
      throw Error('Unexpected Replicate output URL.')
    }
    const response=await request(url,{redirect:'error',signal:AbortSignal.timeout(60000)})
    if(!response.ok)throw Error('Image download HTTP '+response.status+'. Check the prediction on Replicate.')
    const data=Buffer.from(await response.arrayBuffer())
    if(data.length<4||data.readUInt16BE()!==0xffd8)throw Error('Expected JPEG from Replicate.')
    return {data,ext:'jpg'}
  }
}
