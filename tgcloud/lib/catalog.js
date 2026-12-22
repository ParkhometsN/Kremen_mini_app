const text = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const image = value => typeof value === 'string' && value.startsWith('https://assets.yclients.com/') ? value : '';
export function normalizeCatalog(company, staff, book) {
  const services = (book.services || []).filter(s => s.active).map(s => ({id:s.id, title:text(s.title).replace(/\\/g,'').trim(), categoryId:s.category_id, priceMin:s.price_min, priceMax:s.price_max, description:text(s.comment), image:image(s.image || s.images?.[0]), duration:s.seance_length ? Math.round(s.seance_length/60) : null}));
  return {
    updatedAt:new Date().toISOString(),
    branch:{id:company.id,name:text(company.title),city:text(company.city),address:text(company.address),phone:text(company.phone),schedule:text(company.schedule),latitude:Number(company.coordinate_lat),longitude:Number(company.coordinate_lon),photos:(company.company_photos || []).map(image).filter(Boolean)},
    staff:staff.filter(s=>!s.fired&&!s.hidden).map(s=>({id:s.id,name:text(s.name),role:text(s.specialization),description:text(s.information),image:image(s.avatar_big||s.avatar),rating:s.show_rating?Number(s.rating):null,reviews:Number(s.comments_count)||0})),
    services,
    categories:(book.category||[]).filter(c=>services.some(s=>s.categoryId===c.id)).map(c=>({id:c.id,title:text(c.title)}))
  };
}
import {fetch,kv,cache} from 'sdk'
export async function read(path){
 const token=await kv.get('yclients')
 const res=await fetch('https://api.yclients.com/api/v1/'+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.api.v2+json'}})
 if(!res.ok)throw Error('YCLIENTS '+res.status)
 const body=await res.json()
 if(!body.success)throw Error('YCLIENTS error')
 return body.data
}
export async function part(id,path){
 if(![733381,222373,1444327].includes(id)||!['company','staff','book_services'].includes(path))throw Error('input')
 const key=path+':'+id
 const hit=await cache.get(key)
 if(hit&&(path==='company'?hit.name:path==='staff'?(!hit.length||'role' in hit[0]):hit.updatedAt))return hit
 const raw=hit||await read(path+'/'+id)
 const normalized=path==='company'?normalizeCatalog(raw,[],{}).branch:path==='staff'?normalizeCatalog({},raw,{}).staff:normalizeCatalog({},[],raw)
 const value=JSON.parse(JSON.stringify(normalized))
 if(path==='book_services'){delete value.branch;delete value.staff}
 if(path==='company'&&(!value.latitude||!value.longitude)){
  const coords={733381:[59.866643,30.387942],222373:[59.871886,30.321622],1444327:[60.032559,30.200881]}
  ;[value.latitude,value.longitude]=coords[id]
 }
 await cache.set(key,value,{ttl:300})
 return value
}
export async function catalog(id,saved=false){
 if(![733381,222373,1444327].includes(id))throw Error('branch')
 const key='normalized:'+id
 if(saved){
  const value=await kv.get(key)
  if(!value)throw Error('no snapshot')
  return {...value,stale:true}
 }
 const [branch,staff,book]=await Promise.all(['company','staff','book_services'].map(path=>part(id,path)))
 const result={...book,branch,staff}
 try{await kv.set(key,result)}catch{}
 return result
}
