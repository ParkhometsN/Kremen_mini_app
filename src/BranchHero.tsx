import {useRef,useState,useEffect,type ReactNode} from 'react';
import './branch.css';

const images:Record<number,string[]>={
 733381:['2025/10/dsc08631-24.jpg','2025/10/ij.jpg'],
 222373:['2026/03/dobavit.jpeg','2026/03/dobavit-3-1.jpeg'],
 1444327:['2025/10/fi-scaled.webp','2025/10/fo-scaled.webp']
};
export function BranchHero({id,cover,title,address,children}:{id:number;cover:string;title:string;address:string;children:ReactNode}){
 const [slide,show]=useState(0);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const id=setTimeout(()=>setReady(true),300);
  return ()=>clearTimeout(id);
 },[]);
 const start=useRef(0);
 const urls=[cover,...images[id].map(path=>'https://kremen-barbershop.ru/wp-content/uploads/'+path)];
 return <div className="branch-hero">
  <div className="hero-images" onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{
    const distance=start.current-e.changedTouches[0].clientX;
    if(Math.abs(distance)>40)show((slide+Math.sign(distance)+urls.length)%urls.length);
  }}>
   {urls.map((url,i)=><img key={url} alt="" decoding="async" src={ready||i===0||slide===i?url:undefined} className={slide===i?'visible':''} onError={e=>{if(i===0&&e.currentTarget.src!==urls[1])e.currentTarget.src=urls[1]}}/>)}
  </div>
  <img className="hero-brand" src="/assets/first-screen/wordmark.svg" alt="KREMEN"/>
  <div className="hero-details">
   <h1>{title}<span>{address}</span></h1>
   <div className="hero-dots">{urls.map((url,i)=><button key={url} aria-label={'Фото филиала '+(i+1)} aria-pressed={slide===i} onClick={()=>show(i)}/>)}</div>
   {children}
  </div>
 </div>
}
export function ChoiceIcon({type}:{type:'master'|'clock'|'cut'}){
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {type==='master'?<><circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></>:type==='clock'?<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>:<><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l13 12M8 16L21 4"/></>}
 </svg>
}
