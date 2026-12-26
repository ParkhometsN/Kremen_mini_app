import {giftImage} from './cloud'
import {useRef,useState} from 'react';
import './certificates.css';

const values=[2000,3000,5000,10000,15000,20000];
function Certificate({amount,buy}:{amount:number;buy:()=>void}){
 return <button onClick={buy} aria-haspopup="dialog" className="certificate" aria-label={'Сертификат на '+amount.toLocaleString('ru-RU')+' рублей'}>
  <img src={giftImage('/assets/certificates/kremen/'+amount+'.jpg')} alt={'Подарочный сертификат KREMEN на '+amount.toLocaleString('ru-RU')+' рублей'} loading="lazy" decoding="async" width="1200" height="1200"/>
 </button>
}
export function Certificates(){
 const sheet=useRef<HTMLDialogElement>(null);
 const rail=useRef<HTMLDivElement>(null);
 const [selected,select]=useState(0);
 const [gift,setGift]=useState(false);
 const [active,setActive]=useState(0);
 const amount=values[selected].toLocaleString('ru-RU')+' ₽';
 const message='Здравствуйте! Хочу купить электронный сертификат KREMEN на '+amount+(gift?' в подарок':' для себя')+'. Подскажите, как оплатить онлайн и '+(gift?'передать сертификат получателю?':'получить сертификат?');
 function move(i:number){
  const el=rail.current;
  if(el)el.scrollTo({left:i*el.scrollWidth/values.length,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 return <section className="certificates" aria-label="Сертификаты" aria-roledescription="карусель">
  <h2>Подарочные сертификаты</h2>
  <div className="cert-rail" ref={rail} tabIndex={0} onKeyDown={e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(Math.min(values.length-1,Math.max(0,active+(e.key==='ArrowRight'?1:-1))))}
  }} onScroll={e=>{
   const el=e.currentTarget;
   setActive(Math.min(values.length-1,Math.max(0,Math.round(el.scrollLeft*values.length/el.scrollWidth))));
  }}>
   {values.map((value,i)=><Certificate key={value} amount={value} buy={()=>{select(i);setGift(false);sheet.current?.showModal()}}/>)}
  </div>
  <div className="offer-dots">{values.map((value,i)=><button key={value} aria-label={'Показать сертификат на '+value+' рублей'} aria-current={i===active?'true':undefined} onClick={()=>move(i)}/>)}</div>
  <dialog ref={sheet} className="gift-sheet" aria-labelledby="gift-title" onClick={e=>{if(e.target===e.currentTarget)sheet.current?.close()}}>
   <div>
    <header><div><h2 id="gift-title">Сертификат KREMEN</h2><strong>{amount}</strong></div>
     <button aria-label="Закрыть" onClick={()=>sheet.current?.close()}>×</button></header>
    <div className="gift-options">{['Себе','В подарок'].map((label,i)=><button key={label} aria-pressed={gift===!!i} onClick={()=>setGift(!!i)}>
     <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={i?'M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C1 8 5-4 12 8C19-4 23 8 12 8':'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z'}/></svg>{label}
    </button>)}</div>
    <dl><div><dt>Номинал</dt><dd>{amount}</dd></div><div><dt>Формат</dt><dd>Электронный</dd></div></dl>
    <p>{gift?'В WhatsApp уточните у администратора, как оплатить сертификат онлайн и передать его получателю.':'В WhatsApp администратор подскажет, как оплатить сертификат онлайн и получить его.'}</p>
    <footer><a href={'https://wa.me/79312994464?text='+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer">Оформить в WhatsApp</a></footer>
   </div>
  </dialog>
 </section>
}
