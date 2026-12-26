import {cloud,preview} from './cloud'
import {useEffect,useRef,useState} from 'react';
import './gifts.css';

type Design={id:string;src:string};
import {DesignWheel} from './DesignWheel';
import {giftLink} from './GiftLink';
import {rub} from './Demo';
const amounts=[2000,3000,5000,10000,15000,20000];

const steps=['Дизайн','Номинал','Кому','Итог'];
export function Gifts({save,homePage}:{homePage:()=>void;save:(g:import('./Demo').Gift)=>void}){
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const tag=user?.username?'@'+user.username:user?.first_name||'';


 const modal=useRef<HTMLDialogElement>(null);
 const catalog={styles:amounts.map(n=>({id:String(n),src:'/upload/kremen/'+n+'.jpg'}))}
 const [style,pick]=useState(0),[step,go]=useState(0);
 const [opened,setOpened]=useState(false);const [self,setSelf]=useState(false),[error,fail]=useState('');
 const [name,setName]=useState(''),[message,setMessage]=useState(''),[link,setLink]=useState('');
 const design=catalog?.styles[style],sum=amounts[style];
 const valid=Number.isSafeInteger(sum)&&sum>0;
 const home=catalog?.styles.find(d=>d.id==='5322')||catalog?.styles[0];
 function start(){
  if(!catalog||!home)return;
  setOpened(true);setName(tag);setLink('');setMessage('');setSelf(true);
  pick(catalog.styles.indexOf(home));change(0);modal.current?.showModal();
 }
 function change(n:number){go(n);fail('');modal.current?.querySelector("section")?.scrollTo(0,0)}
 const [busy,wait]=useState(false),[prepared,prepare]=useState<string>()
 function finish(){modal.current?.close();homePage()}
 async function next(){
  if(!design)return;
  if(step===1&&!valid)return fail('Введите положительную сумму в целых рублях.');
  if(step<3)return change(step+1);
  if(step===4){
   const url='https://t.me/share/url?'+new URLSearchParams({url:link,text:'Поздравляем! Вам подарили демосертификат KREMEN на '+rub(sum)}).toString().replaceAll('+','%20');
   const tg=window.Telegram?.WebApp;
   if(prepared&&tg?.shareMessage){
    try{tg.shareMessage(prepared,ok=>{if(ok)finish()});return}catch{prepare(undefined)}
   }
   if(tg?.initData&&tg.openTelegramLink)tg.openTelegramLink(url);
   else window.open(url,'_blank','noopener,noreferrer');
   finish()
   return
  }
  const code='DEMO'+String(crypto.getRandomValues(new Uint32Array(1))[0]).padStart(10,'0');
  if(!self){
   wait(true)
   try{
    const result=await giftLink(design.src,sum,code,message.trim())
    if(modal.current?.open){setLink(result.link);prepare(result.prepared);change(4)}
   }catch{fail('Не удалось создать ссылку. Попробуйте ещё раз.')}
   finally{wait(false)}
   return
  }
  modal.current?.close();save({image:preview(design.src),value:rub(sum),self,code})
 }
 return <>
  <section className="gift-gallery"><h2>Подарочные сертификаты</h2>
   <button className="one-gift" onClick={start}><img onLoad={()=>{for(const d of catalog.styles.slice(1)){const img=new Image();img.fetchPriority="low";img.src=preview(d.src)}}} src={preview(home.src)} alt="Сертификат KREMEN"/><span>Выбрать дизайн ↗</span></button>
  </section>
  <dialog onClose={()=>setOpened(false)} ref={modal} className={'giftbox'+(step===0?' choosing':'')+(sum===20000?' premium':'')} onCancel={e=>{if(step&&step<4){e.preventDefault();change(step-1)}}} aria-label="Электронный сертификат">
   <header><button onClick={()=>step&&step<4?change(step-1):modal.current?.close()} aria-label="К предыдущему шагу">‹</button><strong>Электронный сертификат</strong><button aria-label="Закрыть" onClick={()=>modal.current?.close()}>×</button></header>
   <div className="giftsteps">{steps.map((s,i)=><button key={s} disabled={i>=step||step===4} aria-current={i===step?'step':undefined} onClick={()=>change(i)}>{s}</button>)}</div>
   {catalog&&design?<><section>
    {step!==0&&<img className="giftpreview" src={preview(design.src)} alt={'Дизайн '+(style+1)}/>}
    <h2>{['Выберите дизайн','Выберите номинал','Кому отправить?','Проверьте заказ','Подарок готов!'][step]}</h2>
    {opened&&step===0&&<DesignWheel images={catalog.styles.map(d=>preview(d.src))} index={style} select={pick}/>}
    {step===1&&<>
     <div className="amounts">{amounts.map(n=><button key={n} aria-pressed={sum===n} onClick={()=>{pick(amounts.indexOf(n));fail('')}}>{rub(n)}</button>)}</div>

    </>}
    {step===2&&<>
     <div className="amounts targets">{['Себе','В подарок'].map((s,i)=><button key={s} aria-pressed={self===(i===0)} onClick={()=>{setSelf(i===0);setName(i?'':tag)}}>{s}</button>)}</div>
     {self?<label>Имя получателя<input value={name} maxLength={70} onChange={e=>setName(e.target.value)}/></label>:<>
      <p>Получателя выберете в Telegram после демооплаты.</p>
      <label>Поздравление · необязательно<textarea maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/></label></>}
    </>}
    {step===3&&<><h2>{rub(sum)}</h2><p>{self?'Себе':'В подарок'} {self?name:message}</p><p>Демооплата без списания денег. Сертификат нельзя использовать в филиале.</p></>}
    {step===4&&<><p>{rub(sum)} · Демосертификат</p><p>Выберите чат и подтвердите отправку. Поздравление и подарок доступны каждому, у кого есть ссылка. Ссылка действует 30 дней.</p>
     <button className="retry" onClick={async()=>{try{await navigator.clipboard.writeText(link);fail('Ссылка скопирована')}catch{fail(link)}}}>Скопировать ссылку</button></>}
   </section></>:!error&&<p>Загружаем дизайны…</p>}
   <footer><output className="gift-value" aria-live="polite">{sum===20000&&<span>PREMIUM</span>}{rub(sum)}</output>{error&&<p role="status">{error}</p>}
    {step>0&&step<4&&<button className="gift-back" disabled={busy} onClick={()=>change(step-1)}>Назад</button>}
    {catalog&&design&&<button disabled={busy} onClick={next}>{busy?'Готовим подарок…':''}{!busy&&(step===4?'Отправить подарок в Telegram':step===3?'Оплатить · демо':step===2?'Проверить заказ':'Далее')}</button>}
   </footer>
  </dialog>
 </>
}
