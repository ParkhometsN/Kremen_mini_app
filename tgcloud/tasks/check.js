import {catalog} from '../lib/catalog.js'
export default async function({id}){
 const c=await catalog(id)
 return [c.branch.id,c.staff.length,c.services.length,c.updatedAt,c.stale||false]
}
