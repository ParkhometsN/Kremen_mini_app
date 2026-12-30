import {fetch,kv} from 'sdk'
import {session} from '../lib/session.js'
export default async function(input,ctx){
 async function request(path,body){
  const partner=await kv.get('yclients')
  if(!partner)throw Error('configuration')
  const res=await fetch('https://partner-api.yclients.ru/api/v1/'+path,{
   method:'POST',headers:{Authorization:'Bearer '+partner,Accept:'application/vnd.yclients.v2+json','Content-Type':'application/json'},
   body:JSON.stringify(body)
  })
  if(res.status===429)throw Error('limit')
  if(!res.ok&&path==='user/auth'&&[400,401,422].includes(res.status))throw Error('code')
  if(!res.ok)throw Error('connection')
  const result=await res.json()
  if(path==='user/auth'&&result.user_token)return result
  if(result.success!==true)throw Error('connection')
  return result.data
 }
 try{return await session(input,ctx.initData.user.id,kv,request)}
 catch(e){return {error:['configuration','limit','code'].includes(e.message)?e.message:'connection'}}
}
