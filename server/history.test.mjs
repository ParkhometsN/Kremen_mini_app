import test from 'node:test'
import assert from 'node:assert/strict'
import {history,pastVisits} from '../tgcloud/lib/history.js'
const row={id:1,company:{id:216348},datetime:'2026-12-21T14:00:00+03:00',attendance:1,services:[{title:'Стрижка'}],comment:'private',staff:{id:71,name:'Иван',avatar:'https://assets.yclients.com/avatar.jpg'}}
test('History includes completed Kremen visits only, latest first',()=>{
 const rows=[row,{...row,id:2,company:{id:733381},date:'2026-12-22 11:00:00',datetime:null},
 ...[{deleted:true},{company:{id:111}},{attendance:-1},{visit_attendance:2},{attendance:0},{datetime:'2030-01-01'}].map(x=>({...row,...x}))]
 const data=pastVisits(rows,Date.parse('2026-12-30'))
 assert.deepEqual(data.map(x=>x.id),[2,1])
 assert.equal(data[0].at,Date.parse('2026-12-22T08:00:00Z'))
 assert.deepEqual(data[1].services,['Стрижка'])
 assert.equal(data[1].staffId,71)
 assert.equal(data[1].photo,row.staff.avatar)
 assert.equal('comment' in data[1],false)
})
test('History requires verified session and drops results after logout',async()=>{
 let state={verified:true}
 const kv={get:key=>key==='yc:account:22'?state:null}
 assert.deepEqual(await history(22,kv),{login:true})
 state.token='test-only'
 assert.deepEqual(await history(23,kv),{login:true})
 const load=async(path,body,token)=>{
  assert.equal(path,'user/records')
  assert.equal(token,state.token)
  return {ok:true,json:async()=>({success:true,data:[row]})}
 }
 const result=await history(22,kv,load)
 assert.equal(result.visits.length,1)
 assert.equal(JSON.stringify(result).includes(state.token),false)
 assert.deepEqual(await history(22,kv,async(...args)=>{const r=await load(...args);state=null;return r}),{login:true})
})
