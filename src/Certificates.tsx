import {useEffect,useRef,useState} from 'react';
import {two,zeros,extraZero} from './certificateDigits';
import './certificates.css';

const values=[2000,3000,5000,10000];
const leading=[
 'M0 0',
 'M1 0H35Q53 0 53 16Q53 24 46 27Q54 30 54 40Q54 56 36 56H0V40H31Q36 40 36 37Q36 34 31 34H12V22H31Q35 22 35 19Q35 16 31 16H1Z',
 'M1 0H51V16H18V21H35Q54 21 54 38Q54 56 35 56H0V40H31Q36 40 36 37Q36 34 31 34H0Z',
 'M0 10L14 0H31V56H12V20L0 26Z'
];
const curves=[
 'M-25 98 C46 91 96 12 174 16 M-20 174 C75 125 194 76 95 148 S14 197 -20 246',
 'M-25 49 C60 -14 54 148 179 40 M-30 135 C34 185 87 49 127 119 S19 146 40 242',
 'M-30 15 C29 161 104 8 186 100 M-25 102 C138 34 8 201 104 164 S123 196 80 245',
 'M-20 137 C33 18 105 112 186 -15 M-22 158 C41 78 129 84 80 115 S-7 189 180 158'
];
function Ribbon({index}:{index:number}){
 const ref=useRef<SVGSVGElement>(null);
 useEffect(()=>{
  const svg=ref.current!;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false;
  const sync=()=>visible&&!motion.matches?svg.unpauseAnimations():svg.pauseAnimations();
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  observer.observe(svg);
  motion.addEventListener('change',sync);
  sync();
  return ()=>{observer.disconnect();motion.removeEventListener('change',sync)};
 },[]);
 const frames=[...curves.slice(index),...curves.slice(0,index),curves[index]];
 return <div className="ribbon-window" aria-hidden="true">
  <svg ref={ref} className="ribbon" viewBox="0 0 158 298" fill="none">
   <path d={frames[0]} stroke="#505050" strokeWidth="18" strokeLinecap="round">
    <animate attributeName="d" dur="10s" repeatCount="indefinite" values={frames.join(';')}
     calcMode="spline" keyTimes="0;.25;.5;.75;1" keySplines={curves.map(()=>'.38 0 .62 1').join(';')}/>
   </path>
  </svg>
 </div>
}
function Certificate({index,buy}:{index:number;buy:()=>void}){
 const premium=values[index]===10000;
 return <button onClick={buy} aria-haspopup="dialog" className={premium?'certificate premium':'certificate'} aria-label={'Сертификат на '+values[index].toLocaleString('ru-RU')+' рублей'+(premium?', PRIME, скидка 10%':'')}>
  <div className="foil"><span className="foil-shine"/></div>
  <Ribbon index={index}/>
  <svg viewBox="0 0 473 298" fill="white" aria-hidden="true">
   {premium?<>
    <svg x="0" y="0" width="157" height="32" viewBox="0 0 157 32" overflow="hidden">
     <image className="silver-print" href="/assets/certificates/print.svg" width="473" height="298"/>
    </svg>
    <text x="73" y="23.1" fill="#B7BAC0" fontWeight="750" fontSize="12.5" textLength="40" lengthAdjust="spacingAndGlyphs">PRIME</text>
    <text x="144" y="23.1" textAnchor="end" fill="#fff" fontWeight="650" fontSize="12.5" textLength="27" lengthAdjust="spacingAndGlyphs">−10%</text>
    <rect x="14" y="199" width="85" height="85" rx="6"/>
    <svg x="19" y="204" width="75" height="75" viewBox="14 208.5 75 75" overflow="hidden">
     <image href="/assets/certificates/print.svg" width="473" height="298"/>
    </svg>
    <path d="M107 225H144" stroke="#0073fa" strokeWidth="1.5"/>
    <svg x="107" y="270" width="37" height="14" viewBox="104 268 37 14" overflow="hidden">
     <image className="silver-print" href="/assets/certificates/print.svg" width="473" height="298"/>
    </svg>
    <svg x="365" y="0" width="40" height="298" viewBox="365 0 40 298" overflow="hidden">
     <image href="/assets/certificates/print.svg" width="473" height="298"/>
    </svg>
   </>:<image href="/assets/certificates/print.svg" width="473" height="298"/>}
   <rect x="14" y="34" width="130" height="34" rx="17" fill={premium?"#0073fa":"#14171c"}/>
   <text x="79" y="58" textAnchor="middle" fontSize="20" fontWeight="650">{values[index].toLocaleString('ru-RU')} ₽</text>
   <text x={premium?107:104} y={premium?216:225.5} textLength="37" lengthAdjust="spacingAndGlyphs" fill={premium?"white":"#3c3c3d"} fontSize="22" fontWeight="500">00{index+1}</text>
   <g transform={premium?'translate(-2 9) scale(1 .843)':'translate(-2 2) scale(1 .985)'}>
    {index===0?<path d={two}/>:<path d={leading[index]} transform={index===3?"translate(405 303) rotate(-90)":"translate(405 266) rotate(-90)"}/>}
    <path d={zeros}/>
    {index===3&&<path d={extraZero} transform="translate(0 60.7)"/>}
   </g>
  </svg>
 </button>
}
export function Certificates(){
 const sheet=useRef<HTMLDialogElement>(null);
 const [selected,select]=useState(0);
 const [gift,setGift]=useState(false);
 const amount=values[selected].toLocaleString('ru-RU')+' ₽';
 const prime=values[selected]===10000;
 const message='Здравствуйте! Хочу купить электронный сертификат KREMEN'+(prime?' PRIME':'')+' на '+amount+(gift?' в подарок':' для себя')+'. Подскажите, как оплатить онлайн и '+(gift?'передать сертификат получателю?':'получить сертификат?');
 const rail=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);
 function move(i:number){
  const el=rail.current;
  if(el)el.scrollTo({left:i*el.scrollWidth/values.length,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 return <section className="certificates" aria-label="Сертификаты" aria-roledescription="карусель">
  <h2>Подарочные сертификаты</h2>
  <div className="cert-rail" ref={rail} tabIndex={0} onKeyDown={e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(Math.min(3,Math.max(0,active+(e.key==='ArrowRight'?1:-1))))}
  }} onScroll={e=>{
   const el=e.currentTarget;
   setActive(Math.min(3,Math.max(0,Math.round(el.scrollLeft*values.length/el.scrollWidth))));
  }}>
   {values.map((value,i)=><Certificate key={value} index={i} buy={()=>{select(i);setGift(false);sheet.current?.showModal()}}/>)}
  </div>
  <div className="offer-dots">{values.map((value,i)=><button key={value} aria-label={'Показать сертификат на '+value+' рублей'} aria-current={i===active?'true':undefined} onClick={()=>move(i)}/>)}</div>
  <dialog ref={sheet} className="gift-sheet" aria-labelledby="gift-title" onClick={e=>{if(e.target===e.currentTarget)sheet.current?.close()}}>
   <div>
    <header><div><h2 id="gift-title">Сертификат KREMEN{prime?' PRIME':''}</h2><strong>{amount}</strong></div>
     <button aria-label="Закрыть" onClick={()=>sheet.current?.close()}>×</button></header>
    <div className="gift-options">{['Себе','В подарок'].map((label,i)=><button key={label} aria-pressed={gift===!!i} onClick={()=>setGift(!!i)}>
     <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={i?'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C1 8 5-4 12 8C19-4 23 8 12 8':'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z'}/></svg>{label}
    </button>)}</div>
    <dl><div><dt>Номинал</dt><dd>{amount}</dd></div>
     {prime&&<div><dt>Скидка PRIME</dt><dd>10%</dd></div>}
     <div><dt>Формат</dt><dd>Электронный</dd></div></dl>
    <p>{gift?'В WhatsApp уточните у администратора, как оплатить сертификат онлайн и передать его получателю.':'В WhatsApp администратор подскажет, как оплатить сертификат онлайн и получить его.'}</p>
    <footer><a href={'https://wa.me/79312994464?text='+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer">Оформить в WhatsApp</a></footer>
   </div>
  </dialog>
 </section>
}
