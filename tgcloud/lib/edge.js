import {kv,fetch} from 'sdk'
export async function yclients(path,body,userToken){
 const key=await kv.get('edge:yc:v1')
 if(!key)throw Error('configuration')
 const headers={Authorization:'Bearer '+key,Accept:'application/vnd.yclients.v2+json'}
 if(userToken){
  if(path!=='user/records'||typeof userToken!=='string'||/[\r\n]/.test(userToken))throw Error('session')
  headers['X-Yc-Session']=userToken
 }
 const options=body?{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)}:{headers}
 const send=()=>fetch('https://kremen.31.77.145.206.sslip.io/api/v1/'+path,options)
 // SMS and code verification must never be retried automatically.
 if(body)return send()
 try{
  const response=await send()
  if(![502,503,504].includes(response.status))return response
 }catch{}
 return send()
}
