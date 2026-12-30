import snapshot from './data/availability.json'
import {useState,useEffect} from 'react'
import type {Appointment} from './Countdown'
import {availability} from './Times'
import shops from './shops'
import './demo.css'
export const regions={north:'Север',south:'Юг',west:'Запад',east:'Восток',center:'Центр'}
type Shop=typeof shops[number]

export const levels=['Мастер','Топ-мастер','Мастер-эксперт']
export const levelOf=(role:string)=>/эксперт/i.test(role)?2:/топ/i.test(role)?1:0
export function priceFor(shop:Shop,name:string,level:number){
 const rates:Record<string,string[]|undefined>=shop.rates
 return (rates[name]||[])[level]||''
}
export const rub=(n:number)=>n.toLocaleString('ru-RU')+' ₽'
export const msk=(n:number,opts:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('ru-RU',{...opts,timeZone:'Europe/Moscow'}).format(n)
export type Gift={balance?:number;image:string;value:string;self:boolean;code?:string;received?:boolean}
export const remaining=(g:Gift)=>g.self?(g.balance??Number(g.value.replace(/\D/g,''))):0
export const premiumGift=(g:Gift)=>Number(g.value.replace(/\D/g,''))===20000&&remaining(g)>0
export function useSaved<T>(key:string,initial:T){
 const id='kremen.demo.'+(window.Telegram?.WebApp?.initDataUnsafe?.user?.id||'browser')+'.'+key
 const [value,set]=useState<T>(()=>{try{return JSON.parse(localStorage.getItem(id)||'null')??initial}catch{return initial}})
 useEffect(()=>{try{localStorage.setItem(id,JSON.stringify(value))}catch{}},[id,value])
 return [value,set] as const
}
export function Slots({slot,pick,services,shop,master,names,total,confirm,back,open,occupied}:{slot:number;pick:(t:number)=>void;services:()=>void;shop:Shop;master:string;names:string[];total:string;confirm:(a:Appointment)=>void;back:()=>void;open:()=>void;occupied:Appointment[]}){
 const now=Date.now(),midnight=Math.floor((now+10800000)/86400000)*86400000-10800000
 const [day,setDay]=useState(slot>now?Math.floor((slot-midnight)/86400000):now>=midnight+21*3600000?1:0)
 const start=midnight+day*86400000
 const [result,setResult]=useState<{key:string,times?:string[],updated?:number,failed?:boolean}>(),[attempt,retry]=useState(0)
 const ids=names.map(n=>shop.services.find(x=>x.title===n)?.id).filter(Boolean).join(',')
 const staff=shop.team.find(x=>x.name===master)?.id||0
 const date=new Date(start+10800000).toISOString().slice(0,10)
 const base=shop.id+'/'+date
 const days:Record<string,string[]>=snapshot.days
 const saved=staff&&days[base]?.length!==0?days[base+'/'+staff]:days[base]
 const key=[base,staff,ids,attempt].join(':')
 useEffect(()=>{
  let active=true, pending=false, timer:number|undefined
  let ctrl:AbortController|undefined
  async function refresh(){
   if(!active||pending||document.hidden)return
   clearTimeout(timer)
   pending=true
   ctrl=new AbortController()
   const timeout=setTimeout(()=>ctrl?.abort(),8000)
   let delay=15000
   try{
    const times=await availability(shop.id,date,staff,ids?ids.split(',').map(Number):undefined,ctrl.signal)
    if(!Array.isArray(times))throw Error('Invalid schedule')
    if(active)setResult({key,times,updated:Date.now()})
   }catch{
    delay=30000
    if(active)setResult(prev=>({...(prev?.key===key?prev:{key}),failed:true}))
   }finally{
    clearTimeout(timeout)
    pending=false
    if(active)timer=window.setTimeout(refresh,delay)
   }
  }
  refresh()
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('online',refresh)
  window.addEventListener('pageshow',refresh)
  return ()=>{
   active=false
   ctrl?.abort()
   clearTimeout(timer)
   document.removeEventListener('visibilitychange',refresh)
   window.removeEventListener('online',refresh)
   window.removeEventListener('pageshow',refresh)
  }
 },[shop.id,date,staff,ids,key])
 const current=result?.key===key?result:undefined
 const live=current?.times
 const slots=(live??saved??[]).map(t=>start+Number(t.slice(0,2))*3600000+Number(t.slice(3))*60000)
 const url=shop.id===733381?'n781010':shop.id===222373?'n224643':shop.id===216348?'n217882':'n1626918'
 const hours=slots.filter(t=>t>now&&!occupied.some(a=>a.end===t))
 return <><button className="back-link" onClick={back}>‹ К филиалу</button>
 <div className="calendar"><header><h1>{msk(start,{weekday:'short'})}</h1><span>{msk(start,{day:'numeric',month:'long'})}</span></header>
 <div className="week">{Array.from({length:7},(_,i)=><button key={i} aria-pressed={day===i} onClick={()=>{setDay(i);pick(0)}}>{msk(midnight+i*86400000,{day:'numeric'})}<small>{msk(midnight+i*86400000,{weekday:'short'})}</small></button>)}</div>
 <h2>{shop.title}</h2><button className="retry" onClick={open}>{master} · Изменить мастера</button>
 {names.length>0&&<><p>{names.join(' · ')}</p><h3>{total}</h3></>}
 <p className="note">Демозапись · МСК. Время в филиале не бронируется.</p>
 {current?.updated&&<p className="note">{current.failed?'Нет связи. Последнее обновление':'Обновлено'} в {msk(current.updated,{hour:'2-digit',minute:'2-digit',second:'2-digit'})} МСК</p>}
 {!live&&saved&&<p className="note">Копия расписания от {msk(snapshot.updated,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} МСК. {ids&&'Без учёта длительности услуг.'}</p>}
 {!live&&!saved&&result?.key!==key&&<p>Загрузка расписания…</p>}
 {(live||saved)&&!hours.length&&<p>Свободного времени нет. Выберите другой день.</p>}
 {['Утро','День','Вечер'].map((title,i)=>{
 const times=hours.filter(t=>{const h=(t-start)/3600000;return i===(h<12?0:h<18?1:2)})
 return times.length>0&&<div className="period" key={title}><h3>{title}</h3><div>{times.map(t=><button key={t} aria-pressed={slot===t} onClick={()=>pick(t)}>{msk(t,{hour:'2-digit',minute:'2-digit'})}</button>)}</div></div>})}
 <button className="master-action" disabled={!hours.includes(slot)} onClick={()=>{
 if(!names.length){services();return}
 if(slot<=Date.now()){pick(0);return}
 confirm({start:Date.now(),end:slot,service:names.join(', '),shop:shop.title,master,total,address:shop.address,lat:shop.coords[0],lon:shop.coords[1],phone:shop.phone})
 }}>{names.length?'Подтвердить демозапись':'Выбрать услуги'}</button>
 {current?.failed&&<><button className="retry" onClick={()=>retry(attempt+1)}>Обновить расписание</button><a href={'https://'+url+'.yclients.com'} target="_blank" rel="noopener">Проверить в YCLIENTS</a></>}
</div></>
}
