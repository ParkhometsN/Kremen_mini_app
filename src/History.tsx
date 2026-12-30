import {useEffect,useState} from 'react'
import {cloud} from './cloud'
import {msk} from './Demo'
import shops from './shops'

type Visit={id:number;branch:number;at:number;services:string[];master:string}
type Result={login:true}|{visits:Visit[]}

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
    <time dateTime={new Date(v.at).toISOString()}>{msk(v.at,{dateStyle:'long',timeStyle:'short'})}</time>
    <strong>{v.services.join(' · ')||'Визит в KREMEN'}</strong>
    <span>{[shops.find(s=>s.id===v.branch)?.title,v.master].filter(Boolean).join(' · ')}</span>
   </article>):'В YCLIENTS пока нет завершённых посещений KREMEN.'}
 </div>
}
