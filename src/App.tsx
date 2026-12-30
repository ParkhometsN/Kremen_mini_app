import {remaining,premiumGift} from './Demo'
import {cloud,preview} from './cloud'
import {invitation} from './Coupons'
import {Phone} from './Phone';
import {Incoming} from './GiftLink';
import {loadCatalog,cachedCatalog} from './catalogCache';
import type {Catalog} from './types';
import {Slots,priceFor,levelOf,levels,regions,useSaved,rub,msk,type Gift} from './Demo';
import type {Appointment} from './Countdown';
import {Countdown,Visit} from './Countdown';
import {Gifts} from "./Gifts";
import {ShopMap} from './ShopMap';
import {BranchHero,ChoiceIcon} from './BranchHero';
import './times.css';
import {Promotions} from './Promotions';
import {Lookbook} from './Lookbook';
import {Preferences} from './Preferences';
import './directory.css';
import {History} from './History';
import {Account,loginPreview} from './Account';
import {Navigation,pin,type Page} from './Navigation';
import {useMemo,useLayoutEffect,useEffect,useState,useRef, type KeyboardEvent} from 'react';
import shops,{decorate} from './shops';
function count(n:number,forms:string[]){
 const form=new Intl.PluralRules('ru').select(n);
 return n+' '+forms[form==='one'?0:form==='few'?1:2];
}
const groups=[{id:28623175,title:'Комплексы',image:'sets'},{id:12017026,title:'Доп. услуги',image:'extra'}];

type Staff=typeof shops[number]['team'][number];
const cover=(shop:typeof shops[number])=>shop.image;
function Photo({src}:{src:string}){
 return <div className="branch-cover">{src&&<img loading="lazy" src={src} alt="" onError={e=>e.currentTarget.hidden=true}/>}</div>
}
function Arrow(){return <svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true"><path d="M2 10h13M9 4l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function ServiceVideo(){
 const ref=useRef<HTMLVideoElement>(null)
 useEffect(()=>{
  const video=ref.current!
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){
    if(!video.hasAttribute('src'))video.src='/assets/services/cut.mp4'
    video.play().catch(()=>{})
   }else video.pause()
  })
  observer.observe(video)
  return ()=>observer.disconnect()
 },[])
 return <video ref={ref} muted loop playsInline preload="none" aria-hidden="true" poster="/assets/services/extra.jpg"/>
}
export function App(){
 const [query,setQuery]=useState('');
 const normalize=(text:string)=>text.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
 const [mapView,setMapView]=useState(false);
 const [area,setArea]=useState('');
 const [visits,saveVisits]=useSaved<Appointment[]>('visits',[]);
 const [gifts,saveGifts]=useSaved<Gift[]>('gifts',[]);
 const activeGift=gifts.find(premiumGift)
 const [linkedTime]=useState(()=>Number(new URLSearchParams(location.search).get('visit')))
 const [detail,showVisit]=useState<Appointment|undefined>(()=>visits.find(v=>v.end===linkedTime));
 const [status,setStatus]=useState('');
 const [now,tick]=useState(Date.now);
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),15000);return ()=>clearInterval(id)},[]);
 const upcoming=visits.filter(v=>!v.completed&&v.end>now).sort((a,b)=>a.end-b.end);
 const filtered=useMemo(()=>shops.filter(item=>(!area||item.regions.includes(area))&&normalize(item.title+item.address).includes(normalize(query))),[query,area]);
 const carousel=useRef<HTMLDivElement>(null);
 const content=useRef<HTMLDivElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const [chosenShop,selectShop]=useState(shops[0]);
 const [data,setData]=useState<Catalog|undefined>(()=>cachedCatalog(chosenShop.id));
 const [failed,setFailed]=useState(false),[attempt,retry]=useState(0);
 useEffect(()=>{
  let active=true;
  setFailed(false);
  loadCatalog(chosenShop.id).then(result=>{if(active)setData(result)}).catch(()=>{if(active)setFailed(true)});
  return ()=>{active=false}
 },[chosenShop,attempt]);
 const shop=useMemo(()=>decorate(chosenShop,data),[chosenShop,data]);
 const services=shop.services;
 const rows=services.map(x=>({name:x.title,category:data?.categories.find(c=>c.id===x.categoryId)?.title||String(x.categoryId)}));
 const setGroup=(id:number)=>setCategory(data?.categories.find(c=>c.id===id)?.title||String(id));
  const serviceCount=count(services.length,['услуга','услуги','услуг']);
 const price=Math.min(...services.map(s=>s.priceMin).filter(p=>p>0));
 const subtitle=Number.isFinite(price)?'От '+price.toLocaleString('ru')+' ₽':'Услуги и комплексы';

 const [panel,setPanel]=useState<'staff'|Staff>('staff');
 const [fromBranch,setFromBranch]=useState(false);
 const [loginAction,setLoginAction]=useState('');
 const [page,setPage]=useState<Page>(loginPreview()?'profile':linkedTime?(detail?'appointment':'profile'):invitation?'profile':'home');
 const [avatarError,setAvatarError]=useState(false);
 const [slot,pickSlot]=useState(0);
 const [selected,choose]=useState<string[]>([]);
 const [person,setPerson]=useState<Staff|null>();
 const [tier,setTier]=useState(0);
 const amount=selected.reduce((sum,n)=>sum+Number(priceFor(shop,n,tier).replace(/\s/g,'').match(/\d+/)?.[0]||0),0);
 const total=(selected.some(n=>/от|до/i.test(priceFor(shop,n,tier)))?'от ':'')+rub(amount);
 function confirm(a:Appointment){
  pickSlot(0);saveVisits([a,...visits]);showVisit(a);go('appointment');choose([]);setPerson(undefined);setTier(0)
  const initData=window.Telegram?.WebApp?.initData;
  if(!initData){setStatus('Сохранено на этом устройстве. Уведомления доступны при записи из Telegram.');return}
  setStatus('Отправляем подтверждение…')
  cloud<{ok:boolean}>('visit',{branch:shop.id,names:selected,master:a.master,time:a.end,tier}).then(r=>setStatus(r.ok?'Подтверждение отправлено в Telegram.':'Запись сохранена. Не удалось отправить сообщение в Telegram.')).catch(()=>setStatus('Нет связи с Telegram. Запись сохранена.'))
 }
 const [category,setCategory]=useState('');
 function go(next:Page){
  setCategory('');if(next!=='shops')setArea('');
  if(next!=='branch'&&next!=='shops')setQuery('');
  setPage(next);
  content.current?.scrollTo(0,0);
  if(next==='home')carousel.current?.scrollTo(0,0);
 }
 const origin=useRef<DOMRect|null>(null);
 useLayoutEffect(()=>{
  const rect=origin.current;
  origin.current=null;
  const hero=content.current?.querySelector<HTMLElement>('.branch-hero');
  if(!rect||!hero||!hero.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const scale=rect.width/hero.offsetWidth;
  const y=rect.top+(rect.height-hero.offsetHeight*scale)/2;
  const motion=hero.animate([
   {transform:'translate3d('+rect.left+'px,'+y+'px,0) scale('+scale+')'},
   {transform:'translate3d(0,0,0) scale(1)'}
  ],{duration:280,easing:'cubic-bezier(.18,.8,.24,1)'});
  return ()=>motion.cancel();
 },[page]);
 function visit(item:typeof shop,source:HTMLElement){
  origin.current=source.getBoundingClientRect();
   if(shop.id!==item.id){pickSlot(0);setPerson(undefined);setTier(0);choose(selected.filter(n=>Object.hasOwn(item.rates,n)))}
   setData(cachedCatalog(item.id));selectShop(item);go('branch')
 }
 useEffect(()=>{
  const tg=window.Telegram?.WebApp;
  if(!tg?.isVersionAtLeast('6.1'))return;
  if(tg.isVersionAtLeast('6.9'))tg.setHeaderColor?.(page==='home'||page==='appointment'||page==='times'?'#ffffff':'#101010');
  if(tg.isVersionAtLeast('7.10'))tg.setBottomBarColor?.(page==='branch'?'#161417':'#ffffff');
  const back=()=>{
   if(dialog.current?.open){if(panel==='staff')dialog.current.close();else setPanel('staff');return}
   go(page==='times'?'branch':page==='alerts'||page==='history'?'profile':page==='branch'?'shops':page==='services'&&fromBranch?'branch':'home');
  };
  if(page==='home')tg.BackButton.hide();else tg.BackButton.show();
  tg.BackButton.onClick(back);
  return ()=>tg.BackButton.offClick(back);
 },[page,fromBranch,panel]);
 const cardRect=useRef<DOMRect|null>(null);
 const gridScroll=useRef(0);
 useLayoutEffect(()=>{
  const el=dialog.current;
  if(!el?.open)return;
  el.scrollTop=panel==='staff'?gridScroll.current:0;
  const hero=el.querySelector<HTMLElement>('.artist-photo');
  const from=cardRect.current;
  if(!hero||!from||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const to=hero.getBoundingClientRect();
  hero.animate([{transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')',borderRadius:'36px'},{transform:'none',borderRadius:'0'}],{duration:300,easing:'cubic-bezier(.18,.8,.24,1)'});
 },[panel]);
 function open(view:typeof panel){
  if(view==='staff')gridScroll.current=0;
  setPanel(view);
  dialog.current?.showModal();
  dialog.current?.scrollTo(0,0);
 }
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const initials=user?`${user.first_name?.[0]||''}${user.last_name?.[0]||''}`:'К';
 const fullName=user?[user.first_name,user.last_name].filter(Boolean).join(' '):'Профиль';
 const avatar=<span className="user-avatar">{user?.photo_url&&!avatarError?<img src={user.photo_url} alt="" onError={()=>setAvatarError(true)}/>:initials}</span>;
 const identity=<span className="identity"><span>{fullName}</span>{avatar}</span>;

 const hasTime=slot>Date.now();
 const staff=shop.team.filter(p=>!/администратор/i.test(p.role));
 function pickMaster(p?:Staff){
  setPerson(p??null);setTier(levelOf(p?.role||''));dialog.current?.close();
  if(page==='profile')go('branch')
 }
 function book(){
  go('times')
 }
 function scrollBranches(direction=1){
  const el=carousel.current;if(!el)return;
  const card=el.querySelector('article');if(!card)return;
  const step=card.getBoundingClientRect().width+9;
  const end=el.scrollWidth-el.clientWidth;
  const next=direction>0&&el.scrollLeft>=end-2?0:el.scrollLeft+step*direction;
  el.scrollTo({left:next,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 function carouselKey(event:KeyboardEvent<HTMLDivElement>){
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();scrollBranches(event.key==='ArrowRight'?1:-1);}
 }
 return <div className="app-shell">
  <main className={page==='branch'?'home hero-screen':page==='profile'?'home account-screen':page==='home'||page==='appointment'||page==='times'?'home':'home dark-screen'} ref={content} aria-label="KREMEN">
   {page==='home'&&<>
   <header className="home-header">
    <div className="identity-row">
     <h1 className="brand"><img src={'/assets/first-screen/wordmark.svg'} alt="KREMEN" width="142" height="25"/></h1>
     <button aria-label="Открыть профиль" onClick={()=>go('profile')}>{identity}</button>
    </div>
    <Countdown visits={upcoming} onOpen={visit=>{showVisit(visit);go('appointment')}} onBook={()=>{setArea('');setQuery('');setMapView(false);go('shops')}}/>
   </header>
   <section className="branch-section" aria-labelledby="branches-title">
    <div className="section-heading branch-heading">

     <h2 id="branches-title">Барбершопы</h2>
     <button className="next-branches" aria-label="Все барбершопы" onClick={()=>go("shops")}><span>{shops.length}</span><Arrow/></button>
    </div>
    <div className="branch-carousel" ref={carousel} tabIndex={0} onKeyDown={carouselKey} aria-label="Филиалы — горизонтальная прокрутка">
     {shops.map(item=><article className="branch-card" key={item.id}>
      <button onClick={e=>visit(item,e.currentTarget)}>
       <Photo src={cover(item)}/>
       <span className="place"><strong>{item.title.replace('М. ','')}</strong><small>{item.address}</small></span>
      </button>
     </article>)}
    </div>
   </section>
   <Promotions/>
   <Lookbook/>

   <Gifts homePage={()=>go("home")} save={g=>{saveGifts([g,...gifts]);go('profile')}}/>
   <section className="services-section" aria-labelledby="services-title">
    <div className="section-heading services-heading">

     <div className="section-copy"><h2 id="services-title">Услуги и комплексы</h2></div>
     <button className="services-arrow" aria-label="К блоку услуг" disabled={!data} onClick={()=>{setFromBranch(false);go('services')}}><Arrow/></button>
    </div>
    <button className="services-card media-card" disabled={!data} onClick={()=>{setFromBranch(false);go('services')}}>
     <ServiceVideo/>
     <span className="section-copy"><strong>{data?serviceCount:"Услуги и комплексы"}</strong><small>{data?subtitle:""}</small></span>
    </button>
    <div className="service-pair">
     {groups.map(({id,title,image})=>{
      const min=Math.min(...services.filter(s=>s.categoryId===id&&s.priceMin>0).map(s=>s.priceMin));
      return <button className="media-card" key={id} disabled={!data} onClick={()=>{setFromBranch(false);go('services');setGroup(id)}}>
       <img alt="" loading="lazy" src={'/assets/services/'+image+'.jpg'}/>
       <span className="section-copy"><strong>{title}</strong>{Number.isFinite(min)&&<small>От {min.toLocaleString('ru')} ₽</small>}</span>
      </button>
     })}
    </div>
   </section>

   </>}
   {page==='profile'&&<Account onAction={setLoginAction} visits={upcoming} gifts={gifts} show={v=>{showVisit(v);go('appointment')}} go={next=>{setFromBranch(false);go(next)}} avatar={avatar} staff={()=>open('staff')}/>}
   {page==='branch'&&<><BranchHero id={shop.id} cover={cover(shop)} title={shop.title} address={shop.address}>

    <button className="return" onClick={()=>go('shops')} aria-label="Все филиалы">‹</button>
    {!data&&<button className="retry" onClick={()=>retry(attempt+1)}>{failed?"Повторить загрузку":"Загрузка…"}</button>}<div className="hero-actions"><button aria-pressed={person!==undefined} onClick={()=>open('staff')}>{person===null?'Любой мастер':person?.name||'Мастера'}</button>
     <button aria-pressed={selected.length>0} onClick={()=>{setFromBranch(true);go('services')}}>{selected.length?total:'Услуги и цены'}</button>
     <button className="reserve" aria-pressed={hasTime} onClick={book}>{hasTime?msk(slot,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Выбрать время'}</button></div>
    <div className="hero-links"><Phone phone={shop.phone}/><a href={'https://yandex.ru/maps/?rtext=~'+shop.coords.join(',')} target="_blank">Маршрут</a><button onClick={()=>document.getElementById('about')?.scrollIntoView({behavior:'smooth'})}>О филиале</button></div>
   </BranchHero><section className="about" id="about"><h2>KREMEN · {shop.title}</h2><p>{shop.address}</p><Phone phone={shop.phone} label={shop.phone}/>
    {data?.stale&&<p className="note">Цены на {new Date(data.updatedAt).toLocaleDateString("ru-RU")}</p>}<div className="facts"><span>Услуги<b>{shop.services.length}</b></span><span>Мастера<b>{staff.length||'—'}</b></span><span>Стоимость<b>{subtitle}</b></span></div>
   <a href={'https://yandex.ru/maps/?rtext=~'+shop.coords.join(',')}>Маршрут до филиала ↗</a>
   <h3>Команда филиала</h3><div>{staff.map((p,i)=><button key={i} onClick={()=>open(p)}><img loading="lazy" src={p.image} alt=""/>{p.name}</button>)}</div>
   <button className="master-action" onClick={()=>{setFromBranch(true);go('services')}}>Услуги и цены</button></section></>}
   {page!=='home'&&page!=='profile'&&page!=='branch'&&<section key={page} className={page==='times'?'page booking':page==='appointment'?'page visit-page':'page'}>
    {page==='appointment'&&detail&&<><Visit balance={activeGift?remaining(activeGift):0} done={v=>{
      if(activeGift&&v.giftPaid)saveGifts(gifts.map(g=>g===activeGift?{...g,balance:Math.max(0,remaining(g)-v.giftPaid!)}:g))
      saveVisits(visits.map(old=>old.start===v.start?v:old));showVisit(v);setStatus('')
     }} key={detail.start} cancel={()=>{
      saveVisits(visits.filter(v=>v.start!==detail.start));showVisit(undefined);go('profile')
     }} item={detail} back={()=>go('home')}/>{!detail.completed&&<p role="status">{status}</p>}</>}
    {page==='times'&&<Slots slot={slot} pick={pickSlot} services={()=>{setFromBranch(true);go('services')}} shop={shop} names={selected} occupied={visits.filter(v=>!v.completed)} master={person?.name||'Любой мастер'} total={total} open={()=>open('staff')} back={()=>go('branch')} confirm={confirm}/>}
    {page==='shops'&&<>
     <header className="directory-header">
      <div className="directory-title"><h1>Барбершопы</h1>
       <div className="view-switch">{['Список','Карта'].map((title,i)=><button key={title} aria-label={title} aria-pressed={mapView===!!i} onClick={()=>setMapView(!!i)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={i?'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17':'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5'}/></svg>
       </button>)}</div></div>
      {area&&<button className="retry" onClick={()=>setArea('')}>{regions[area as keyof typeof regions]} ×</button>}<label className="searchbox">
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
       <input type="search" aria-label="Поиск филиала" placeholder="Метро или адрес" value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
     </header>
     {mapView&&filtered.length>0?<ShopMap items={filtered}/>:<div className="directory">
      {filtered.map(item=><button className="shop-poster" style={{backgroundImage:`url("${cover(item)}")`}} key={item.id} onClick={e=>visit(item,e.currentTarget)}>

       <span className="poster-title">{item.title}<small>KREMEN</small></span>
       <span className="poster-bottom">
        <span className="poster-address"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={pin}/></svg>{item.address}</span>
        <span className="more">＋ Подробнее</span>
       </span>
      </button>)}
      {!filtered.length&&<div><p>Филиалы не найдены</p><button className="retry" onClick={()=>setQuery('')}>Сбросить поиск</button></div>}
     </div>}
    </>}
    {page==='history'&&<>
     <button className="retry" onClick={()=>go('profile')}>‹ Аккаунт</button><h1>История посещений</h1>
     <History login={()=>go('profile')}/></>}
    {page==='alerts'&&<>
     <button className="retry" onClick={()=>go('profile')}>‹ Аккаунт</button><h1>Уведомления</h1>
     <div className="paper"><Preferences/></div>
    </>}

    {page==='services'&&<><h1>{category||'Услуги и цены'}</h1><button className="retry" onClick={()=>go('shops')}>{shop.title} · Сменить филиал</button><div className="paper">
    {category&&<button className="retry" onClick={()=>setCategory('')}>Все услуги</button>}
     {data?.stale&&<p className="note">Цены на {new Date(data.updatedAt).toLocaleDateString("ru-RU")}</p>}<div className="tiers">{levels.map((l,i)=><button key={l} aria-pressed={tier===i} onClick={()=>{setTier(i);if(tier!==i)setPerson(undefined)}}>{l}</button>)}</div>
    <p className="note">Можно выбрать несколько услуг</p>
    {rows.filter(r=>!category||category===r.category).map(r=>{
     const on=selected.includes(r.name),available=Object.hasOwn(shop.rates,r.name);
     return <button key={r.name} disabled={!available} className="map-row" aria-pressed={on} onClick={()=>choose(on?selected.filter(n=>n!==r.name):[...selected,r.name])}><b>{on?'✓':'+'}</b><span>{r.name}<small>{available?priceFor(shop,r.name,tier)+' ₽':'Нет в прайсе филиала'}</small></span></button>
    })}
    <div className="checkout"><button onClick={()=>open('staff')}>{person?.name||'Выбрать мастера'} ›</button><button className="master-action" disabled={!selected.length} onClick={book}>{selected.length?(slot>Date.now()?'К записи · ':'Выбрать время · ')+total:'Выберите услуги'}</button></div>
    </div></>}
   </section>}
  </main>
  {page==='profile'&&loginAction?<button className="bottom-navigation login-action" type="submit" form="yc-login" onPointerDown={e=>e.preventDefault()} aria-busy={loginAction==='busy'} aria-disabled={loginAction==='busy'}>Подтвердить</button>:page!=='branch'&&page!=='times'&&<Navigation page={page} go={next=>{setFromBranch(false);go(next)}}/>}
  <Incoming accept={gift=>{if(!gifts.some(g=>g.code===gift.code))saveGifts([gift,...gifts]);go("profile")}}/>
  <dialog ref={dialog} className="masters" aria-labelledby="sheet-title" onCancel={e=>{if(panel!=='staff'){e.preventDefault();setPanel('staff')}}}>
   {panel==='staff'?<div className="roster">
    <header><h2 id="sheet-title">Мастера <span>«{shop.title}»</span></h2><button aria-label="Закрыть" onClick={()=>dialog.current?.close()}>×</button></header>
    <button className="master-action" aria-pressed={!person} onClick={()=>pickMaster()}>Любой мастер</button>
    <div className="master-grid">{staff.map((person,i)=><button key={i} onClick={e=>{
     gridScroll.current=dialog.current?.scrollTop||0;
     cardRect.current=e.currentTarget.getBoundingClientRect();open(person)
    }}>
     {person.image&&<img src={person.image} alt=""/>}
     <span>{person.name}<small>{person.role.replace(/ *\(Стрижка от (.*)\)/i,' · от $1')}</small></span>
    </button>)}</div>
    {!staff.length&&<p>В этом филиале пока нет доступных мастеров.</p>}
   </div>:<article className="artist">
    <div className="artist-photo">{panel.image&&<img src={panel.image} alt=""/>}</div>
    <button className="artist-back" aria-label="Все мастера" onClick={()=>setPanel('staff')}>‹</button>
    <div className="artist-info"><h2 id="sheet-title">{panel.name}</h2><p>{panel.role}</p>
     <div>{shop.title} · {shop.address}</div>
    </div>
    <footer><button className="master-action" onClick={()=>pickMaster(panel)}>Выбрать мастера</button></footer>
   </article>}
  </dialog>
 </div>;
}

