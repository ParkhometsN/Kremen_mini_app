import {catalog,part} from '../lib/catalog.js'
export default async function({id,path,saved}){
 if(path){await part(id,path);return true}
 return catalog(id,saved)
}
