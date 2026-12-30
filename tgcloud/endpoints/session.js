import {kv} from 'sdk'
import {yclients} from '../lib/edge.js'
import {session} from '../lib/session.js'
export default async function(input,ctx){
 async function request(path,body){
  const res=await yclients(path,body)
  if(res.status===429)throw Error('provider')
  if(!res.ok&&path==='user/auth'&&[400,401,422].includes(res.status))throw Error('code')
  if(!res.ok)throw Error('connection')
  const result=await res.json()
  if(path==='user/auth'&&result.user_token)return result
  if(result.success!==true)throw Error('connection')
  return result.data
 }
 try{return await session(input,ctx.initData.user.id,kv,request)}
 catch(e){return {error:['configuration','provider','code'].includes(e.message)?e.message:'connection'}}
}
