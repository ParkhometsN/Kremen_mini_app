import {cloud,hosted} from './cloud'
import {useEffect,useState} from 'react';
const dayMs=86400000;
export function moscowDay(){return new Date(Date.now()+10800000).toISOString().slice(0,10)}
function fmt(day:string,format:Intl.DateTimeFormatOptions){
 return new Date(day).toLocaleDateString('ru-RU',{...format,timeZone:'UTC'});
}
export function displayTime(value:string){
 return fmt(value.slice(0,10),{day:'numeric',month:'long'})+' · '+value.slice(11);
}
export async function availability(id:number,day:string,staff:number,service:number|number[]|undefined,signal:AbortSignal):Promise<string[]>{
 const origin=import.meta.env.VITE_SCHEDULE_ORIGIN || ''
 if(hosted&&!origin){
  const input={id,day,staff,service:service||0}
  return cloud<string[]>('times',input,signal)
 }
 return fetch(origin+'/api/times/'+id+'/'+day+'/'+staff+'/'+(service||0),{signal,cache:'no-store'}).then(r=>{
  if(!r.ok)throw Error();
  return r.json();
 });
}
type Props={id:number;staff:number;service?:number;subtitle:string;value:string;choose:(time:string)=>void;back:()=>void};
export function Times({id,staff,service,subtitle,value,choose,back}:Props){
 const today=moscowDay();
 const [day,pick]=useState(value.slice(0,10)>=today?value.slice(0,10):today);
 const [result,setResult]=useState<{day:string;times?:string[]}>();
 const [attempt,retry]=useState(0);
 const start=Date.parse(today);
 const week=Math.floor((Date.parse(day)-start)/dayMs/7);
 const dateAt=(n:number)=>new Date(start+(week*7+n)*dayMs).toISOString().slice(0,10);
 useEffect(()=>{
  const controller=new AbortController();
  setResult(undefined);
  availability(id,day,staff,service,controller.signal)
   .then(times=>{if(!controller.signal.aborted)setResult({day,times})})
   .catch(()=>{if(!controller.signal.aborted)setResult({day})});
  return ()=>controller.abort();
 },[id,day,staff,service,attempt]);
 return <section className="calendar">
  <button className="back-link" onClick={back}>‹ К филиалу</button>
  <header><h1>{fmt(day,{weekday:'short'})}</h1><span>{fmt(day,{day:'numeric',month:'long'})}<small>{day.slice(0,4)}</small></span></header>
  <div className="week">{Array.from({length:7},(_,i)=>{
   const d=dateAt(i);
   return <button key={d} aria-pressed={day===d} aria-label={fmt(d,{day:'numeric',month:'long',weekday:'long'})} onClick={()=>pick(d)}>{Number(d.slice(8))}<small>{fmt(d,{weekday:'short'})}</small></button>
  })}</div>
  <div className="weeks"><button disabled={week<=0} onClick={()=>pick(dateAt(-7))}>‹ Назад</button><button onClick={()=>pick(today)}>Сегодня</button><button disabled={week>=7} onClick={()=>pick(dateAt(7))}>Далее ›</button></div>
  <h2>Свободное время</h2><p>{subtitle} · МСК</p>
  <div aria-live="polite">
   {result?.day!==day?<p>Проверяем расписание…</p>:!result.times?<button className="retry" onClick={()=>retry(attempt+1)}>Не удалось загрузить часы. Повторить</button>:!result.times.length?<p>Нет свободного времени. Выберите другой день.</p>:
    ['Утро','День','Вечер'].map((label,i)=>{
     const slots=result.times!.filter(t=>i===(t<'12:00'?0:t<'18:00'?1:2));
     return slots.length?<div key={label} className="period"><h3>{label}</h3><div>{slots.map(time=><button key={time} aria-pressed={value===day+'T'+time} onClick={()=>choose(day+'T'+time)}>{time}</button>)}</div></div>:null;
    })}
  </div>
 </section>
}
