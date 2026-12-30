import {useEffect,useState} from 'react'
import {cloud} from './cloud'
import {msk} from './Demo'
import {cachedCatalog} from './catalogCache'
import shops from './shops'

type Visit={id:number;branch:number;at:number;services:string[];master:string;staffId?:number;photo?:string}
type Result={login:true}|{visits:Visit[]}

function VisitPhoto({visit:v}:{visit:Visit}){
 const [attempt,next]=useState(0)
 const staff=cachedCatalog(v.branch).staff
 const matches=staff.filter(s=>v.staffId?s.id===v.staffId:s.name===v.master)
 const local=matches.length===1?matches[0].image:''
 const src=[...new Set([v.photo,local].filter(Boolean))][attempt]
 return src?<img className="visit-photo" src={src} alt={v.master} loading="lazy" onError={()=>next(attempt+1)}/>:
  <div className="visit-photo" aria-hidden="true">{v.master.trim()[0]||'K'}</div>
}
export function History({login}:{login:()=>void}){
 const [data,setData]=useState<Result|'error'>()
 const [attempt,retry]=useState(0)
 useEffect(()=>{
  let active=true
  const ctrl=new AbortController()
  const timeout=setTimeout(()=>ctrl.abort(),10000)
  setData(undefined)
  if(!window.Telegram?.WebApp?.initData)setData({login:true})
  else cloud<Result>('history',{},ctrl.signal)
   .then(result=>{if(active)setData(result)})
   .catch(()=>{if(active)setData('error')})
   .finally(()=>clearTimeout(timeout))
  return ()=>{active=false;clearTimeout(timeout);ctrl.abort()}
 },[attempt])
 return <div className="paper" aria-live="polite">
  {!data?'Загружаем посещения…':data==='error'?<>
   <p>Не удалось получить историю из YCLIENTS.</p>
   <button className="retry" onClick={()=>retry(attempt+1)}>Повторить</button>
  </>:'login' in data?<>
   <p>Войдите в YCLIENTS, чтобы увидеть посещения KREMEN.</p>
   <button className="retry" onClick={login}>Перейти в профиль</button>
  </>:data.visits.length?data.visits.map(v=>
   <article key={v.branch+'-'+v.id} className="visit-row">
    <div>
    <time dateTime={new Date(v.at).toISOString()}>{msk(v.at,{dateStyle:'long',timeStyle:'short'})}</time>
    <strong>{v.services.join(' · ')||'Визит в KREMEN'}</strong>
    <span>{[shops.find(s=>s.id===v.branch)?.title,v.master].filter(Boolean).join(' · ')}</span>
    </div>
    <VisitPhoto visit={v}/>
   </article>):'В YCLIENTS пока нет завершённых посещений KREMEN.'}
 </div>
}
