const fresh={consistent:true}
export async function session(input,uid,kv,request){
 if(!Number.isSafeInteger(uid)||uid<=0)throw Error('Telegram required')
 const key='yc:account:'+uid
 const action=input?.action
 if(action==='logout'){
  await kv.delete(key)
  return {state:'login'}
 }
 const state=await kv.get(key,fresh)
 if(state?.verified&&state.token)return {state:'profile',suffix:state.suffix}
 const pending=state?.issued?{
  state:'code',suffix:state.phone.slice(-4),
  retryAfter:Math.max(0,Math.ceil((state.issued+60000-Date.now())/1000))
 }:null
 if(action==='status')return pending||{state:'login'}
 if(action==='send'||action==='resend'){
  if(action==='resend'&&!pending)return {error:'expired'}
  const phone=action==='resend'?state.phone:input.phone
  if(pending&&phone===state.phone&&(action==='send'||pending.retryAfter))return pending
  if(typeof phone!=='string'||!/^79\d{9}$/.test(phone))return {error:'phone'}
  const wait='yc:wait:'+uid
  if(!await kv.add(wait,Date.now()+60000,{ttl:60})){
   const until=await kv.get(wait,fresh)
   return {error:'cooldown',retryAfter:until>1?Math.max(1,Math.ceil((until-Date.now())/1000)):60}
  }
  if(await kv.incr('yc:sms:'+uid,1,{ttl:3600})>4||
     await kv.incr('yc:number:'+phone,1,{ttl:3600})>4||
     await kv.incr('yc:all',1,{ttl:3600})>60)return {error:'hourly'}
  await request('book_code/733381',{phone})
  const saved=await kv.compareAndSwap(key,state,{phone,issued:Date.now()},{ttl:300})
  return saved.ok?{state:'code',suffix:phone.slice(-4),retryAfter:60}:{error:'expired'}
 }
 if(action==='verify'){
  if(!state?.issued)return {error:'expired'}
  if(typeof input.code!=='string'||!/^\d{4,8}$/.test(input.code))return {error:'code'}
  if(await kv.incr('yc:tries:'+uid+':'+state.issued,1,{ttl:300})>5)return {error:'attempts'}
  const user=await request('user/auth',{phone:state.phone,code:input.code})
  if(!user?.user_token||!user.id||String(user.phone).replace(/\D/g,'')!==state.phone)return {error:'code'}
  const suffix=state.phone.slice(-4)
  const saved=await kv.compareAndSwap(key,state,{verified:true,userId:user.id,suffix,token:user.user_token},{ttl:86400})
  return saved.ok?{state:'profile',suffix}:{error:'expired'}
 }
 return {error:'invalid'}
}
