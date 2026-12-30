import test from 'node:test'
import assert from 'node:assert/strict'
import {session} from '../tgcloud/lib/session.js'

function setup(){
 const data=new Map()
 const kv={
  get:k=>data.get(k)??null,
  delete:k=>data.delete(k),
  add:(k,v)=>!data.has(k)&&!!data.set(k,v),
  incr:k=>{const n=(data.get(k)||0)+1;data.set(k,n);return n},
  compareAndSwap(k,expected,next){
   if(this.get(k)!==expected)return {ok:false}
   data.set(k,next)
   return {ok:true}
  }
 }
 return (action,params={},request=()=>{throw Error('unexpected request')},uid=1)=>session({action,...params},uid,kv,request)
}
const phone='79000000000'
test('Only the confirmed account can reopen the profile, logout revokes access',async()=>{
 const run=setup()
 await assert.rejects(run('status',{},null,0))
 assert.deepEqual(await run('status'),{state:'login'})
 assert.deepEqual(await run('send',{phone},(path,b)=>{
  assert.equal(path,'book_code/733381')
  assert.deepEqual(b,{phone})
 }),{state:'code'})
 assert.equal((await run('send',{phone})).error,'limit')
 assert.equal((await run('verify',{code:'1234'},null,2)).error,'expired')
 assert.equal((await run('verify',{code:'1234'},()=>({phone:'79999999999',id:5,user_token:'test'}))).error,'code')
 const verified=await run('verify',{code:'1234',phone:'79999999999'},(path,b)=>{
  assert.equal(path,'user/auth')
  assert.deepEqual(b,{phone,code:'1234'})
  return {phone,id:5,user_token:'test'}
 })
 assert.deepEqual(verified,{state:'profile',suffix:'0000'})
 assert.deepEqual(await run('status'),verified)
 assert.deepEqual(await run('status',{},null,2),{state:'login'})
 await run('logout')
 assert.deepEqual(await run('status'),{state:'login'})
})
test('Validation, throttling, and upstream failures never grant access',async()=>{
 const run=setup()
 assert.equal((await run('send',{phone:'123'})).error,'phone')
 await assert.rejects(run('send',{phone},()=>{throw Error('offline')}))
 assert.equal((await run('verify',{code:'1234'})).error,'expired')
 const retry=setup()
 await retry('send',{phone},()=>{})
 for(let i=0;i<5;i++)assert.equal((await retry('verify',{code:'1234'},()=>null)).error,'code')
 assert.equal((await retry('verify',{code:'1234'})).error,'limit')
 assert.deepEqual(await retry('status'),{state:'login'})
})
