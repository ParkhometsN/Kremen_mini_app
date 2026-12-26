export function cloud<T>(name:string,data:object,signal?:AbortSignal){
 return new Promise<T>((resolve,reject)=>{
  const app=window.Telegram?.WebApp as {Serverless?:{call:(name:string,input:object,cb:(error:unknown,result:T)=>void)=>void}}|undefined
  if(!app?.Serverless)return reject(Error('Откройте приложение в Telegram'))
  const abort=()=>reject(new DOMException('Aborted','AbortError'))
  if(signal?.aborted)return abort()
  signal?.addEventListener('abort',abort,{once:true})
  app.Serverless.call(name,data,(err,value)=>{signal?.removeEventListener('abort',abort);if(err)reject(err);else resolve(value)})
 })
}
export const giftImage=(src:string)=>src.endsWith('/15000.jpg')?src+'?v=2':src
export const preview=(path:string)=>giftImage('/assets/certificates/kremen/'+path.split('/').pop())
export const hosted=location.hostname==='app8811346423.tgcloud.ai'
