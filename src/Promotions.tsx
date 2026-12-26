import {useRef,useState} from 'react';

const offers=[
 {badge:'−20%',title:'Первое посещение',terms:'Для новых клиентов на одну услугу от 1 000 ₽. Скидка не действует на комплексы, детские стрижки и услуги топ-экспертов. Совмещать с другими акциями нельзя.'},
 {badge:'1 190 ₽',title:'Стрижка для студентов',terms:'С понедельника по четверг с 12:00 до 15:00 покажите студенческий билет. Предложение не действует на удлинённую стрижку.'}
];

export function Promotions(){
 const track=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);
 const [expanded,expand]=useState<number>();
 function move(index:number){
  const el=track.current;
  if(!el)return;
  el.scrollTo({left:el.clientWidth*index,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 return <section className="promos" aria-label="Акции" aria-roledescription="карусель">
  <h2>Акции</h2>
  <div className="offers" ref={track} onScroll={event=>{
   const el=event.currentTarget;
   const index=Math.round(el.scrollLeft/el.clientWidth);
   if(index!==active&&offers[index]){setActive(index);expand(undefined)}
  }} onKeyDown={event=>{
   if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault();
    const index=(active+(event.key==='ArrowRight'?1:-1)+offers.length)%offers.length;
    move(index);
    track.current?.querySelectorAll('button')[index].focus({preventScroll:true});
   }
  }}>
   {offers.map(({badge,title},i)=><button className="offer" key={title} aria-expanded={expanded===i} onClick={()=>expand(expanded===i?undefined:i)}>
    <strong>{badge}</strong><span>{title}<small>{expanded===i?'Скрыть условия':'Условия акции'}</small></span>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10h14"/>{expanded!==i&&<path d="M10 3v14"/>}</svg>
   </button>)}
  </div>
  {expanded!==undefined&&<p>{offers[expanded].terms}</p>}
  <div className="offer-dots">{offers.map(({title},i)=><button key={title} aria-label={'Показать акцию «'+title+'»'} aria-current={i===active?'true':undefined} onClick={()=>move(i)}/>)}</div>
 </section>
}
