import {cache} from 'sdk'
import {read} from '../lib/catalog.js'
export default async function({id,day,staff,service}){
 const delta=Date.parse(day)-Date.parse(new Date(Date.now()+10800000).toISOString().slice(0,10))
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(delta)||delta<0||delta>=56*86400000)throw Error('date')
 const ids=Array.isArray(service)?service:service?[service]:[]
 if(![733381,222373,1444327,216348].includes(id)||!Number.isSafeInteger(staff)||staff<0||ids.length>40||ids.some(x=>!Number.isSafeInteger(x)||x<=0))throw Error('selection')
 const key='times:'+id+':'+day+':'+staff+':'+ids.join(',')
 const hit=await cache.get(key)
 if(hit)return hit
 const slots=await read('book_times/'+id+'/'+staff+'/'+day+(ids.length?'?'+ids.map(id=>'service_ids%5B%5D='+id).join('&'):''))
 const times=[...new Set(slots.map(x=>x.time).filter(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)&&Date.parse(day+'T'+t+':00+03:00')>Date.now()))].sort()
 await cache.set(key,times,{ttl:5})
 return times
}
