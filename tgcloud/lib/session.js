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
 if(action==='status')return {state:'login'}
 if(action==='send'){
  const phone=input.phone
  if(typeof phone!=='string'||!/^79\d{9}$/.test(phone))return {error:'phone'}
  if(!await kv.add('yc:wait:'+uid,1,{ttl:60})||
     await kv.incr('yc:sms:'+uid,1,{ttl:3600})>4||
     await kv.incr('yc:number:'+phone,1,{ttl:3600})>4||
     await kv.incr('yc:all',1,{ttl:3600})>60)return {error:'limit'}
  await request('book_code/733381',{phone})
  const saved=await kv.compareAndSwap(key,state,{phone,issued:Date.now()},{ttl:300})
  return saved.ok?{state:'code'}:{error:'expired'}
 }
 if(action==='verify'){
  if(!state?.issued)return {error:'expired'}
  if(typeof input.code!=='string'||!/^\d{4,8}$/.test(input.code))return {error:'code'}
  if(await kv.incr('yc:tries:'+uid+':'+state.issued,1,{ttl:300})>5)return {error:'limit'}
  const user=await request('user/auth',{phone:state.phone,code:input.code})
  if(!user?.user_token||!user.id||String(user.phone).replace(/\D/g,'')!==state.phone)return {error:'code'}
  const suffix=state.phone.slice(-4)
  const saved=await kv.compareAndSwap(key,state,{verified:true,userId:user.id,suffix,token:user.user_token},{ttl:86400})
  return saved.ok?{state:'profile',suffix}:{error:'expired'}
 }
 return {error:'invalid'}
}
