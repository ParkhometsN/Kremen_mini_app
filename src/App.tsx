import {ShopMap} from './ShopMap';
import {Certificates} from './Certificates';
import {loadCatalog,cachedCatalog} from './catalogCache';
import {BranchHero,ChoiceIcon} from './BranchHero';
import {Times,availability,displayTime} from './Times';
import './times.css';
import {Promotions} from './Promotions';
import {Lookbook} from './Lookbook';
import {Preferences} from './Preferences';
import './directory.css';
import {Profile} from './Profile';
import {Countdown,Visit,type Appointment} from './Countdown';
import {Navigation,pin,type Page} from './Navigation';
import type {Catalog,Staff} from './types';
import {useMemo,useLayoutEffect,useEffect,useState,useRef, type KeyboardEvent} from 'react';

// Only the brand artwork and pictograms are SVG. All content is native HTML.
const icon=(name:string)=>`/assets/first-screen/${name}.svg`;
function count(n:number,forms:string[]){
 const form=new Intl.PluralRules('ru').select(n);
 return n+' '+forms[form==='one'?0:form==='few'?1:2];
}
function Photo({src}:{src:string}){
 return <div className="branch-cover">{src&&<img src={src} alt="" onError={e=>e.currentTarget.hidden=true}/>}</div>
}
function Arrow(){return <svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true"><path d="M2 10h13M9 4l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
const groups=[{id:28623175,title:'Комплексы',image:'sets'},{id:12017026,title:'Доп. услуги',image:'extra'}];
const photos='https://kremen-barbershop.ru/wp-content/uploads/2025/10/';
const shops=[
 {id:733381,coords:[59.866643,30.387942] as [number,number],rating:5.0,title:'М. Международная',address:'Ул. Турку, 13 к1',image:'dsc08622-22.jpg'},
 {id:222373,coords:[59.871886,30.321622] as [number,number],rating:5.0,title:'М. Парк Победы',address:'Ул. Кузнецовская, 34',image:'image-1-scaled.jpg'},
 {id:1444327,coords:[60.032559,30.200881] as [number,number],rating:5.0,title:'М. Комендантский',address:'Ул. Планерная, 91 к2',image:'fi-scaled.webp'},
];
const cover=(item:typeof shops[number])=>item.id===1444327?'https://avatars.mds.yandex.net/get-altay/19843176/2a000001a169040e231b75d9d3c0afb17431/XXL_height':photos+item.image;
export function App(){
 const [query,setQuery]=useState('');
 const normalize=(text:string)=>text.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
 const [mapView,setMapView]=useState(false);
 const filtered=useMemo(()=>shops.filter(item=>normalize(item.title+item.address).includes(normalize(query))),[query]);
 const carousel=useRef<HTMLDivElement>(null);
 const content=useRef<HTMLDivElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const [shop,selectShop]=useState(shops[0]);
 const [data,setData]=useState<Catalog>();
 const [failed,setFailed]=useState(false);
 const [attempt,retry]=useState(0);
 const [panel,setPanel]=useState<'staff'|Staff>('staff');
 const [fromBranch,setFromBranch]=useState(false);
 const [page,setPage]=useState<Page>('home');
 const [service,setService]=useState<number>();
 const [masterId,setMaster]=useState(0);
 const [notice,setNotice]=useState('');
 const [when,setWhen]=useState('');
 const [appointment]=useState<Appointment|undefined>(()=>{
  if(new URLSearchParams(location.search).get('preview')==='empty')return;
  const now=Date.now();
  return {start:now-143*60000,end:now+45*60000,shop:'KREMEN · Международная',address:'Санкт-Петербург, ул. Турку, 13 к1',service:'Стрижка',master:'Людмила',phone:'+79990506555',lat:59.866557,lon:30.38788};
 });
 const [avatarError,setAvatarError]=useState(false);
 const [group,setGroup]=useState(0);
 function go(next:Page){
  if(next!=='services')setGroup(0);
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
  if(item.id!==shop.id){
   setData(cachedCatalog(item.id));setFailed(false);selectShop(item);setService(undefined);setWhen("");setMaster(0);setNotice("");
  }
  go('branch');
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
 useEffect(()=>{
  let current=true;
  setFailed(false);
  const cached=cachedCatalog(shop.id);
  if(cached)setData(cached);
  loadCatalog(shop.id).then(result=>{
   if(current)setData(result);
  }).catch(()=>{if(current)setFailed(true)});
  return ()=>{current=false};
 },[attempt,shop]);
 useEffect(()=>{
  if(!data)return;
  const timer=setTimeout(()=>{
   for(const item of shops)if(item.id!==data.branch.id)void loadCatalog(item.id).catch(()=>{});
  },400);
  return ()=>clearTimeout(timer);
 },[data]);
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
 const branch=data?.branch;
 const staff=data?.staff??[];
 const services=data?.services??[];
 const serviceCount=count(services.length,['услуга','услуги','услуг']);
 const price=Math.min(...services.map(s=>s.priceMin).filter(p=>p>0));
 const subtitle=Number.isFinite(price)?'От '+price.toLocaleString('ru')+' ₽':'Услуги и комплексы';
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const initials=user?`${user.first_name[0]||''}${user.last_name?.[0]||''}`:'К';
 const nickname=user?.username?'@'+user.username:user?.first_name;
 const avatar=<span className="user-avatar">{user?.photo_url&&!avatarError?<img src={user.photo_url} alt="" onError={()=>setAvatarError(true)}/>:initials}</span>;
 const identity=<span className="identity"><span>{nickname}</span>{avatar}</span>;
 const master=staff.find(p=>p.id===masterId);
 const chosen=services.find(s=>s.id===service);
 function pickMaster(id:number){
  setMaster(id);
  dialog.current?.close();
  if(page==='profile')go('branch');
 }
 useEffect(()=>{
  if(!when)return;
  const controller=new AbortController();
  setNotice('Проверяем время…');
  availability(shop.id,when.slice(0,10),masterId,service,controller.signal).then(slots=>{
   if(controller.signal.aborted)return;
   if(!slots.includes(when.slice(11))){
    setWhen('');
    setNotice('Это время недоступно. Выберите другое.');
   }else setNotice('Время выбрано. Запись ещё не создана.');
  }).catch(()=>{if(!controller.signal.aborted)setNotice('Не удалось проверить доступность времени.')});
  return ()=>controller.abort();
 },[shop.id,when,masterId,service]);
 const loading=failed?<button className="retry" onClick={()=>retry(attempt+1)}>Повторить загрузку</button>:<p>Загрузка…</p>;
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
     <h1 className="brand"><img src={icon('wordmark')} alt="KREMEN" width="142" height="25"/></h1>
     <button aria-label="Открыть профиль" onClick={()=>go('profile')}>{identity}</button>
    </div>
    {appointment&&<Countdown appointment={appointment} onOpen={()=>go("appointment")}/>}
   {data?.stale&&<small>Сохранённый каталог от {new Date(data.updatedAt).toLocaleDateString("ru-RU")}. Цены могут измениться.</small>}
   {failed&&<button className="retry" onClick={()=>retry(attempt+1)}>Не удалось загрузить каталог. Повторить</button>}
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
   <Certificates/>
   <section className="services-section" aria-labelledby="services-title">
    <div className="section-heading services-heading">

     <div className="section-copy"><h2 id="services-title">Услуги и комплексы</h2></div>
     <button className="services-arrow" aria-label="К блоку услуг" disabled={!data} onClick={()=>{setFromBranch(false);go('services')}}><Arrow/></button>
    </div>
    <button className="services-card media-card" disabled={!data} onClick={()=>{setFromBranch(false);go('services')}}>
     <video muted autoPlay loop playsInline preload="metadata" aria-hidden="true" poster="/assets/services/extra.jpg" src="/assets/services/cut.mp4"/>
     <span className="section-copy"><strong>{data?serviceCount:"Услуги и комплексы"}</strong><small>{data?subtitle:""}</small></span>
    </button>
    <div className="service-pair">
     {groups.map(({id,title,image})=>{
      const min=Math.min(...services.filter(s=>s.categoryId===id&&s.priceMin>0).map(s=>s.priceMin));
      return <button className="media-card" key={id} disabled={!data} onClick={()=>{setGroup(id);setFromBranch(false);go('services')}}>
       <img alt="" loading="lazy" src={'/assets/services/'+image+'.jpg'}/>
       <span className="section-copy"><strong>{title}</strong>{Number.isFinite(min)&&<small>От {min.toLocaleString('ru')} ₽</small>}</span>
      </button>
     })}
    </div>
   </section>
   </>}
   {page==='profile'&&<Profile go={next=>{setFromBranch(false);go(next)}} avatar={avatar} staff={()=>data?open('staff'):go('branch')}/>}
   {page==='branch'&&<BranchHero id={shop.id} cover={cover(shop)} title={shop.title.slice(3)} address={shop.address}>
    {!branch?<div className="pending-branch">{loading}</div>:<>
     <p>{branch.schedule}</p>
     <div className="hero-actions">
      <button aria-pressed={!!master} onClick={()=>open('staff')}><ChoiceIcon type="master"/>{master?.name||'Выбрать мастера'}</button>
      <button aria-pressed={!!when} onClick={()=>go('times')}><ChoiceIcon type="clock"/>{when?displayTime(when):'Выбрать время'}</button>
      <button aria-pressed={!!chosen} onClick={()=>{setFromBranch(true);go('services')}}><ChoiceIcon type="cut"/>{chosen?.title||'Выбрать услугу'}</button>
     </div>
     {notice&&<p role="status">{notice}</p>}
     <div className="hero-links"><a href={'tel:'+branch.phone.replace(/[^+0-9]/g,'')}>Позвонить</a>
      <a href={`https://yandex.ru/maps/?pt=${branch.longitude},${branch.latitude}&z=17`} target="_blank" rel="noreferrer">Яндекс Карты ↗</a></div>
    </>}
    <button className="all-shops" onClick={()=>go('shops')}>Все барбершопы</button>
   </BranchHero>}
   {page!=='home'&&page!=='profile'&&page!=='branch'&&<section key={page} className={page==='times'?'page booking':'page'}>
    {page==='appointment'&&appointment&&<Visit item={appointment} back={()=>go('home')}/>}
    {page==='shops'&&<>
     <header className="directory-header">
      <div className="directory-title"><h1>Барбершопы</h1>
       <div className="view-switch">{['Список','Карта'].map((title,i)=><button key={title} aria-label={title} aria-pressed={mapView===!!i} onClick={()=>setMapView(!!i)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={i?'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17':'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5'}/></svg>
       </button>)}</div></div>
      <label className="searchbox">
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
       <input type="search" aria-label="Поиск филиала" placeholder="Метро или адрес" value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
     </header>
     {mapView&&filtered.length>0?<ShopMap items={filtered} choose={visit}/>:<div className="directory">
      {filtered.map(item=><button className="shop-poster" style={{backgroundImage:`url("${cover(item)}"),url("${photos+item.image}")`}} key={item.id} onClick={e=>visit(item,e.currentTarget)}>

       <span className="poster-title">{item.title.slice(3)}<small>★ {item.rating.toFixed(1).replace('.',',')} · Яндекс Карты</small></span>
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
     <div className="paper"><h2>Нет данных о визитах</h2><p>Здесь появятся завершённые визиты после подключения истории YCLIENTS.</p>
     <button className="retry" onClick={()=>go('shops')}>Посмотреть филиалы →</button></div>
    </>}
    {page==='alerts'&&<>
     <button className="retry" onClick={()=>go('profile')}>‹ Аккаунт</button><h1>Уведомления</h1>
     <div className="paper"><Preferences/></div>
    </>}
    {page==='times'&&<Times id={shop.id} staff={masterId} service={service} subtitle={[master?.name||'Любой мастер',chosen?.title].filter(Boolean).join(' · ')} value={when} back={()=>go('branch')} choose={time=>{setWhen(time);go('branch')}}/>}
    {page==='services'&&<>
     <h1>{groups.find(g=>g.id===group)?.title||'Услуги и комплексы'}</h1>
     <button className="retry" onClick={()=>go(fromBranch?'branch':'shops')}>‹ {shop.title}</button>
     <div className="paper">{!data?loading:services.filter(s=>!group||s.categoryId===group).map(s=><button className="row" key={s.id} onClick={()=>{setService(s.id);go('branch')}}>
      {s.image&&<Photo src={s.image}/>}<span>{s.title}</span>
      <b>{s.priceMin?(s.priceMax>s.priceMin?'от ':'')+s.priceMin.toLocaleString('ru')+' ₽':'По запросу'}</b>
     </button>)}</div>
    </>}
   </section>}
  </main>
  {page!=='branch'&&<Navigation page={page} go={next=>{setFromBranch(false);go(next)}}/>}
  <dialog ref={dialog} className="masters" aria-labelledby="sheet-title" onCancel={e=>{if(panel!=='staff'){e.preventDefault();setPanel('staff')}}}>
   {panel==='staff'?<div className="roster">
    <header><h2 id="sheet-title">Мастера <span>«{shop.title.slice(3)}»</span></h2><button aria-label="Закрыть" onClick={()=>dialog.current?.close()}>×</button></header>
    <button className="master-action" aria-pressed={!masterId} onClick={()=>pickMaster(0)}>Любой мастер</button>
    <div className="master-grid">{staff.map(person=><button key={person.id} aria-pressed={masterId===person.id} onClick={e=>{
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
     {panel.rating!=null&&panel.rating>0&&<p>★ {panel.rating} · Отзывов {panel.reviews}</p>}
     {panel.description&&<><h3>О мастере</h3><p>{panel.description}</p></>}
    </div>
    <footer><button className="master-action" onClick={()=>pickMaster(panel.id)}>Выбрать мастера</button></footer>
   </article>}
  </dialog>
 </div>;
}
