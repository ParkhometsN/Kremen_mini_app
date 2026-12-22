type Place={title:string;address:string;coords:[number,number]};
export function ShopMap<T extends Place>({items,choose}:{items:T[];choose:(item:T,source:HTMLElement)=>void}){
 const lat=items.map(p=>p.coords[0]);
 const lon=items.map(p=>p.coords[1]);
 const middle=(a:number[])=>(Math.min(...a)+Math.max(...a))/2;
 const cityView=Math.max(...lat)-Math.min(...lat)>.1;
 const params=new URLSearchParams({
  ll:middle(lon)+','+(middle(lat)-(cityView ? .02 : 0)),
  z:items.length===1?'15':cityView?'10':'12',
  pt:items.map(({coords:[y,x]},i)=>x+','+y+',pm2blm'+(i+1)).join('~'),
  l:'map',lang:'ru_RU'
 });
 return <div className="paper">
  <iframe className="shop-map" title="Филиалы в Санкт-Петербурге на Яндекс Картах"
   src={'https://yandex.ru/map-widget/v1/?'+params} allowFullScreen/>
  {items.map((p,i)=><button className="map-row" key={p.title} onClick={e=>choose(p,e.currentTarget)}><b>{i+1}</b><span>{p.title}<small>{p.address}</small></span>›</button>)}
 </div>
}
