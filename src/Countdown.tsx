import {useEffect,useState} from 'react';
export type Appointment={start:number;end:number;address:string;shop:string;service:string;master:string;phone:string;lat:number;lon:number};
export function Countdown({appointment,onOpen}:{appointment:Appointment;onOpen:()=>void}){
 const [now,tick]=useState(Date.now);
 useEffect(()=>{
  const id=setInterval(()=>tick(Date.now()),1000);
  return ()=>clearInterval(id);
 },[]);
 const {start,end}=appointment;
 const left=Math.ceil((end-now)/60000);
 if(left<=0)return null;
 const progress=Math.max(0,Math.min(1,(now-start)/(end-start)));
 const remaining=left>=1440?Math.floor(left/1440)+' д '+Math.floor(left%1440/60)+' ч':left>=60?Math.floor(left/60)+' ч '+left%60+' м':left+' мин';
 return <button className="timer" aria-label={'До стрижки '+remaining+'. Открыть запись'} onClick={onOpen}>
   <span className="track"><span className="fill" style={{width:progress*100+'%'}}/>
    <span className="marker" style={{left:'calc('+progress*100+'% + '+(24-48*progress)+'px)'}}>
     <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg>{Math.floor(progress*100)}
    </span>
   </span>
   <span className="estimate">~{remaining.replace(" мин","м")}</span>
 </button>
}
export function Visit({item,back}:{item:Appointment;back:()=>void}){
 const date=new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'}).format(item.end);
 return <>
  <button className="retry" onClick={back}>‹ Главная</button>
  <h1>Пример записи</h1><p>Это пример визита. Запись в YCLIENTS не создана.</p>
  <div className="visit"><small>{item.shop}</small><strong>{date}</strong><p>{item.address}</p></div>
  <div className="row">Услуга<b>{item.service}</b></div>
  <div className="row">Мастер<b>{item.master}</b></div>
  <a className="route" target="_blank" rel="noreferrer" href={`https://yandex.ru/maps/?rtext=~${item.lat},${item.lon}&rtt=auto`}>Построить маршрут в Яндекс Картах ↗</a>
  <a className="retry" href={'tel:'+item.phone.replace(/[^+0-9]/g,'')}>Позвонить в барбершоп</a>
 </>
}
