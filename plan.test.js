import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,prompt} from './plan.js'
const base={sizes:'S,M,L',views:'Front',audience:'Women',age:6}
for(const count of [10,30,50,70])test('Batch '+count,()=>{
  const shots=plan({...base,count})
  assert.equal(shots.length,count)
  for(const key of ['scene','prop']){
    assert.equal(new Set(shots.map(x=>x[key])).size,count)
    assert.ok(shots.every(x=>x[key]))
  }
  assert.ok(shots.every((x,i)=>x.size==='SML'[i%3]))
})
test('Mixed kidswear',()=>{
  const shots=plan({...base,count:10,views:'Mixed',audience:'Girls'})
  assert.match(prompt(shots[0],''),/girl, age 6/)
  assert.equal(shots[3].view,'Fabric detail')
})
test('Reject excess requests',()=>assert.throws(()=>plan({...base,count:71})))
