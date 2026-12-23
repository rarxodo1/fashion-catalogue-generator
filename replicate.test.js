import test from 'node:test'
import assert from 'node:assert/strict'
import {replicateClient} from './replicate.js'
import {plan} from './plan.js'

const photo={data:Buffer.from('fixture'),ext:'jpg'}
const api='https://api.replicate.com/v1'
const output='https://test.replicate.delivery/result.jpg'
const jpeg=()=>new Response(Uint8Array.of(255,216,255,217))
test('Single shot, uploads, polling, token isolation and reference reuse',async()=>{
  assert.equal(plan({count:1,age:6,audience:'Women',views:'Front',sizes:'S,M,L'})[0].size,'S')
  let uploads=0,created=0
  const generate=replicateClient('dummy',async(url,opts)=>{
    if(String(url)===output){
      assert.equal(opts.headers,undefined)
      return jpeg()
    }
    assert.equal(opts.headers.Authorization,'Bearer dummy')
    if(url===api+'/files'){
      assert.equal(opts.body.get('content').type,'image/jpeg')
      return Response.json({urls:{get:api+'/files/'+(++uploads)}})
    }
    if(url===api+'/models/black-forest-labs/flux-2-pro/predictions'){
      created++
      const {input}=JSON.parse(opts.body)
      assert.deepEqual(input.input_images,[api+'/files/1',api+'/files/2'])
      assert.equal(input.aspect_ratio,'1:1')
      assert.equal(input.output_format,'jpg')
      return Response.json({id:'p1',status:'starting'})
    }
    assert.equal(url,api+'/predictions/p1')
    return Response.json({status:'succeeded',output})
  },async()=>{})
  const job={photos:[photo,photo]}
  for(let i=0;i<2;i++){
    assert.equal((await generate(job,'sample')).ext,'jpg')
    job.predictionId=null
  }
  assert.equal(uploads,2)
  assert.equal(created,2)
})
test('Retry download without creating another paid prediction',async()=>{
  let attempts=0
  const generate=replicateClient('dummy',async url=>{
    if(String(url)===output)return attempts++?jpeg():new Response(null,{status:503})
    assert.equal(url,api+'/predictions/p2')
    return Response.json({status:'succeeded',output})
  })
  const job={predictionId:'p2'}
  await assert.rejects(generate(job),/503/)
  assert.equal((await generate(job)).ext,'jpg')
})
test('Refuse foreign output URL',async()=>{
  const generate=replicateClient('dummy',async()=>Response.json({status:'succeeded',output:'https://example.org/photo.jpg'}))
  await assert.rejects(generate({predictionId:'p3'}),/Unexpected/)
})
test('Failed prediction clears ID for explicit retry',async()=>{
  const job={predictionId:'p4'}
  await assert.rejects(replicateClient('dummy',async()=>Response.json({status:'failed'}))(job),/failed/)
  assert.equal(job.predictionId,null)
})
