import {createReadStream} from 'node:fs';
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fetchCatalog} from './catalog.mjs';
try { process.loadEnvFile('.env'); } catch {}
const root=resolve('dist');
const catalogs=new Map();
function catalog(id){
 const cached=catalogs.get(id);
 if(cached && Date.now()-cached.time<300000)return cached.request;
 const request=fetchCatalog(id).catch(error=>{catalogs.delete(id);throw error});
 catalogs.set(id,{time:Date.now(),request});
 return request;
}
const types={'.jpg':'image/jpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
 try{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const times=pathname.match(/^\/api\/times\/(733381|222373|1444327|216348)\/(\d{4}-\d{2}-\d{2})\/(\d{1,10})\/(\d{1,10}(?:,\d{1,10}){0,39})$/);
 if(times){
  res.setHeader('Access-Control-Allow-Origin','https://app8811346423.tgcloud.ai');
  const [,company,date,staff,service]=times;
  const ids=service==='0'?[]:service.split(',');
  const delta=Date.parse(date)-Date.parse(new Date(Date.now()+10800000).toISOString().slice(0,10));
  if(!Number.isFinite(delta)||delta<0||delta>=56*86400000){res.writeHead(400);return res.end()}
  const data=await catalog(company);
  if((staff!=='0'&&!data.staff.some(s=>s.id===Number(staff)))||ids.some(id=>!data.services.some(s=>s.id===Number(id)))){res.writeHead(400);return res.end()}
  const url=new URL(`https://api.yclients.com/api/v1/book_times/${company}/${staff}/${date}`);
  for(const id of ids)url.searchParams.append('service_ids[]',id);
  const response=await fetch(url,{headers:{Authorization:'Bearer '+process.env.YCLIENTS_PARTNER_TOKEN,Accept:'application/vnd.api.v2+json'},signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error();
  const result=await response.json();
  if(!result.success||!Array.isArray(result.data))throw Error();
  const slots=result.data.map(item=>item.time).filter(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)&&Date.parse(date+'T'+t+':00+03:00')>Date.now());
  res.writeHead(200,{'Content-Type':types['.json'],'Cache-Control':'no-store'});
  return res.end(JSON.stringify([...new Set(slots)].sort()));
 }
 const id=pathname==='/api/catalog'?process.env.YCLIENTS_BRANCH_ID:pathname.match(/^\/api\/catalog\/(222373|1444327|216348|733381)$/)?.[1];
 if(id){res.setHeader('Cache-Control','no-store');try{const data=await catalog(id);res.writeHead(200,{'Content-Type':types['.json']});return res.end(JSON.stringify(data));}catch{res.writeHead(503,{'Content-Type':types['.json']});return res.end(JSON.stringify({error:'Не удалось загрузить каталог. Попробуйте ещё раз.'}));}}
 if(pathname==='/health'){res.writeHead(200,{'Content-Type':types['.json']});return res.end('{"ok":true}');}
 if(pathname.startsWith('/api/')){res.writeHead(404);return res.end();}
 let file=resolve(root,'.'+pathname);if(!file.startsWith(root+sep)&&file!==root){res.writeHead(403);return res.end();}
 try {if(!(await stat(file)).isFile())file=resolve(root,'index.html');}catch{if(extname(pathname)){res.writeHead(404);return res.end();}file=resolve(root,'index.html');}
 if(extname(file)==='.mp4'){
  const {size}=await stat(file);
  const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
  const start=match?(match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))):0;
  const end=match?.[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
  if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
  if(match)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`);
  res.writeHead(match?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,'Cache-Control':'public, max-age=3600'});
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(file,{start,end});
  res.on('close',()=>stream.destroy());
  stream.on('error',()=>res.destroy()).pipe(res);
  return;
 }
 const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':file.endsWith('.html')||file.endsWith('.svg')?'no-cache':'public, max-age=3600'});res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(500);res.end('Server error');}
});
server.listen(Number(process.env.PORT)||8092,process.env.HOST||'127.0.0.1',()=>console.log('Kremen server ready'));
