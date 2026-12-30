import type {Catalog} from './types'
import {cachedCatalog} from './catalogCache'
const photos='https://kremen-barbershop.ru/wp-content/uploads/2025/10/';
const shops=[
 {id:733381,coords:[59.866643,30.387942] as [number,number],rating:5.0,title:'М. Международная',address:'Ул. Турку, 13 к1',image:'dsc08622-22.jpg'},
 {id:222373,coords:[59.871886,30.321622] as [number,number],rating:5.0,title:'М. Парк Победы',address:'Ул. Кузнецовская, 34',image:'image-1-scaled.jpg'},
 {id:1444327,coords:[60.032559,30.200881] as [number,number],rating:5.0,title:'М. Комендантский',address:'Ул. Планерная, 91 к2',image:'fi-scaled.webp'},
 {id:216348,coords:[59.834021,30.359641] as [number,number],title:'М. Звёздная',address:'Ул. Звёздная, 9 к1',image:'image-scaled-1.jpg'},
];
const cover=(item:typeof shops[number])=>"/team/branch-"+item.id+".jpg";

export function decorate(item:typeof shops[number],data:Catalog|undefined=cachedCatalog(item.id)){
 const services=data?.services||[]
 const rates:Record<string,string[]>={}
 for(const x of services)rates[x.title]=Array(3).fill((x.priceMax>x.priceMin?'от ':'')+x.priceMin)
 return {...item,image:cover(item),team:data?.staff||[],phone:data?.branch.phone||'',services,rates,regions:[] as string[]}
}
export default shops.map(item=>decorate(item))
