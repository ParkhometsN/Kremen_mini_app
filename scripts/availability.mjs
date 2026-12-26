// node --env-file=.env scripts/availability.mjs before npm run deploy
import fs from 'node:fs'
const token=process.env.YCLIENTS_PARTNER_TOKEN
if(!token)throw Error('Missing YCLIENTS_PARTNER_TOKEN')
const shops=Object.values(JSON.parse(fs.readFileSync('src/data/catalog.json')))
const updated=Date.now(),days={}
const queue=shops.flatMap(shop=>Array.from({length:7},(_,i)=>[shop,new Date(updated+10800000+86400000*i).toISOString().slice(0,10),0]))
async function worker(){
 while(queue.length){
  const [shop,date,staff]=queue.shift()
  const id=shop.branch.id
  const response=await fetch('https://api.yclients.com/api/v1/book_times/'+id+'/'+staff+'/'+date,{
   headers:{Authorization:'Bearer '+token,Accept:'application/vnd.api.v2+json'},signal:AbortSignal.timeout(8000)
  })
  if(!response.ok)throw Error('YCLIENTS '+response.status)
  const {success,data}=await response.json()
  if(!success||!Array.isArray(data))throw Error('Invalid schedule')
  const key=id+'/'+date+(staff?'/'+staff:'')
  days[key]=data.map(x=>x.time)
  if(!staff&&data.length)queue.push(...shop.staff.map(m=>[shop,date,m.id]))
  await new Promise(resolve=>setTimeout(resolve,550))
 }
}
await Promise.all([worker(),worker(),worker()])
fs.writeFileSync('src/data/availability.json',JSON.stringify({updated,days})+'\n')
