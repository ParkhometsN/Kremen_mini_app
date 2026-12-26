import {catalog,read} from '../lib/catalog.js'
export default async function({id,day,staff,service}){
 const delta=Date.parse(day)-Date.parse(new Date(Date.now()+10800000).toISOString().slice(0,10))
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(delta)||delta<0||delta>=56*86400000)throw Error('date')
 const ids=Array.isArray(service)?service:service?[service]:[]
 const c=await catalog(id,true)
 if(staff!==0&&!c.staff.some(x=>x.id===staff)||ids.length>40||ids.some(id=>!c.services.some(x=>x.id===id)))throw Error('selection')
 const slots=await read('book_times/'+id+'/'+staff+'/'+day+(ids.length?'?'+ids.map(id=>'service_ids%5B%5D='+id).join('&'):''))
 return [...new Set(slots.map(x=>x.time).filter(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)&&Date.parse(day+'T'+t+':00+03:00')>Date.now()))].sort()
}
