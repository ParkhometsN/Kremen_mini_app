const branches=[733381,222373,1444327,216348]
export function pastVisits(rows,now){
 if(!Array.isArray(rows))throw Error('records')
 const visits=[]
 for(const row of rows){
  const branch=Number(row.company?.id??row.company_id)
  if(!branches.includes(branch)||Number(row.deleted)||row.deleted===true)continue
  if(Number(row.visit_attendance??row.attendance)!==1)continue
  let date=String(row.datetime||row.date||'').replace(' ','T')
  if(/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(date))date+='+03:00'
  const at=Date.parse(date)
  if(!Number.isFinite(at)||at>now)continue
  const photo=[row.staff?.avatar_big,row.staff?.avatar].find(url=>typeof url==='string'&&url.startsWith('https://assets.yclients.com/'))
  visits.push({staffId:Number(row.staff?.id||row.staff_id)||null,photo:photo||'',id:row.id,branch,at,master:row.staff?.name||'',
   services:(row.services||[]).map(s=>s.title).filter(Boolean)})
 }
 return visits.sort((a,b)=>b.at-a.at)
}

export async function history(uid,kv,load){
 if(!Number.isSafeInteger(uid)||uid<=0)return {login:true}
 const key='yc:account:'+uid
 const state=await kv.get(key,{consistent:true})
 if(!state?.verified||!state.token)return {login:true}
 const response=await load('user/records',undefined,state.token)
 if(response.status===401){
  await kv.compareAndSwap(key,state,{verified:false},{ttl:1})
  return {login:true}
 }
 if(!response.ok)throw Error('records')
 const body=await response.json()
 const visits=pastVisits(Array.isArray(body)?body:body.success&&body.data,Date.now())
 if((await kv.get(key,{consistent:true}))?.token!==state.token)return {login:true}
 return {visits}
}
