import {cloud,hosted} from './cloud'
import type {Catalog} from './types';

import snapshots from './data/catalog.json'
const fallback=snapshots as unknown as Record<number,Catalog>
function latest(id:number,other?:Catalog){
 const base=fallback[id]
 return other&&other.branch.id===id&&other.staff?.length&&other.services?.length&&Date.parse(other.updatedAt)>Date.parse(base.updatedAt)?other:base
}
const cache=new Map<number,{expires:number;data?:Catalog;request:Promise<Catalog>}>();
const storageKey=(id:number)=>`kremen-catalog-${id}`;
function storedCatalog(id:number):Catalog|undefined{
 try{
  const value=localStorage.getItem(storageKey(id));
  if(!value)return;
  const data=JSON.parse(value) as Catalog;
  if(!Array.isArray(data.services)||!data.branch)return;
  return {...data,stale:true};
 }catch{return}
}
export function cachedCatalog(id:number){
 const item=cache.get(id);
 if(item?.data)return item.data;
 return latest(id,storedCatalog(id));
}
async function remoteCatalog(id:number){
 try{return await cloud<Catalog>('catalog',{id})}
 catch{
  try{return await cloud<Catalog>('catalog',{id,saved:true})}
  catch{const stale=storedCatalog(id);if(stale)return stale;throw Error('Не удалось загрузить каталог')}
 }
}
export function loadCatalog(id:number){
 const item=cache.get(id);
 if(item&&item.expires>Date.now())return item.request;
 if(hosted&&!window.Telegram?.WebApp?.initData)return Promise.resolve(cachedCatalog(id))
 const request=(hosted?remoteCatalog(id):fetch('/api/catalog/'+id).then(async response=>{
  if(!response.ok)throw Error();
  return response.json() as Promise<Catalog>
 })).then(data=>{
  const fresh=data.stale?latest(id,data):data;
  cache.set(id,{data:fresh,request,expires:Date.now()+300000});
  try{localStorage.setItem(storageKey(id),JSON.stringify(fresh))}catch{}
  return fresh;
 }).catch(error=>{cache.delete(id);return cachedCatalog(id)});
 cache.set(id,{expires:Date.now()+300000,request});
 return request;
}
