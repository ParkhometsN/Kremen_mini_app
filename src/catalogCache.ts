import {cloud,hosted} from './cloud'
import type {Catalog} from './types';

const cache=new Map<number,{expires:number;data?:Catalog;request:Promise<Catalog>}>();
export function cachedCatalog(id:number){
 const item=cache.get(id);
 return item&&item.expires>Date.now()?item.data:undefined;
}
async function remoteCatalog(id:number){
 for(let attempt=0;attempt<3;attempt++){
  try{return await cloud<Catalog>('catalog',{id})}catch{}
 }
 return cloud<Catalog>('catalog',{id,saved:true})
}
export function loadCatalog(id:number){
 const item=cache.get(id);
 if(item&&item.expires>Date.now())return item.request;
 const request=(hosted?remoteCatalog(id):fetch('/api/catalog/'+id).then(async response=>{
  if(!response.ok)throw Error();
  return response.json() as Promise<Catalog>
 })).then(data=>{
  cache.set(id,{data,request,expires:Date.now()+60000});
  return data;
 }).catch(error=>{cache.delete(id);throw error});
 cache.set(id,{expires:Date.now()+60000,request});
 return request;
}
