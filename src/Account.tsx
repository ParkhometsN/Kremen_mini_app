import {useEffect,useState,useRef,type ComponentProps} from 'react'
import {Profile} from './Profile'
import {cloud} from './cloud'
import './account.css'

type Response={state?:'profile'|'code'|'login';suffix?:string;error?:string;}
const messages:Record<string,string>={
 phone:'Введите мобильный номер в формате +7 900 000 00 00.',
 code:'Проверьте код из SMS.',
 expired:'Срок кода истёк. Запросите новый.',
 limit:'Слишком много попыток. Попробуйте позже.',
 configuration:'Подключение YCLIENTS ещё не настроено.',
 connection:'Нет связи с YCLIENTS. Попробуйте ещё раз.'
}
type Props=Omit<ComponentProps<typeof Profile>,'sessionControl'>
export function loginPreview(){
 const start=(window.Telegram?.WebApp?.initDataUnsafe as {start_param?:string}|undefined)?.start_param
 return start==='yc_login'||new URLSearchParams(location.search).get('tgWebAppStartParam')==='yc_login'
}
export function Account(props:Props){
 // The current profile only contains Telegram demo data. Never put YCLIENTS data here.
 if(import.meta.env.VITE_YC_LOGIN!=='enabled'&&!loginPreview())return <Profile {...props} sessionControl={null}/>
 return <SignIn {...props}/>
}
function SignIn(props:Props){
 const [stage,setStage]=useState<'checking'|'login'|'code'|'profile'>('checking')
 const [phone,setPhone]=useState(''),[code,setCode]=useState(''),[suffix,setSuffix]=useState('')
 const [error,setError]=useState(''),[busy,setBusy]=useState(false)
 const latest=useRef(0)
 async function run(action:string,extra:object={}){
  const seq=++latest.current
  setBusy(true);setError('')
  const ctrl=new AbortController()
  const timeout=setTimeout(()=>ctrl.abort(),10000)
  try{
   const data=await cloud<Response>('session',{action,...extra},ctrl.signal)
   if(seq!==latest.current)return
   if(data.error){
    setError(messages[data.error]||messages.connection)
    if(data.error==='expired')setStage('login')
    return
   }
   if(!data.state)throw Error()
   setStage(data.state);setCode('')
   if(data.state!=='code'){setPhone('');setSuffix(data.suffix||'')}
  }catch{if(seq===latest.current&&action==='status')setStage('checking');if(seq===latest.current)setError(window.Telegram?.WebApp?.initData?messages.connection:'Для входа откройте KREMEN в Telegram.')}
  finally{clearTimeout(timeout);if(seq===latest.current)setBusy(false)}
 }
 useEffect(()=>{if(window.Telegram?.WebApp?.initData)run('status');else setStage('login');return ()=>{latest.current++}},[])
 useEffect(()=>{
  if(stage!=='profile')return
  const refresh=()=>{if(!document.hidden)run('status')}
  document.addEventListener('visibilitychange',refresh)
  const timer=setInterval(refresh,60000)
  return ()=>{document.removeEventListener('visibilitychange',refresh);clearInterval(timer)}
 },[stage])
 const alert=error&&<p role="alert">{error}</p>
 if(stage==='profile')return <Profile {...props} sessionControl={<div className="session">
  <span>YCLIENTS · +7 ••• ••• {suffix.slice(0,2)} {suffix.slice(2)}</span>
  <button disabled={busy} onClick={()=>run('logout')}>Выйти</button>{alert}
 </div>}/>
 const sms=stage==='code'
 return <section className="login">
  <img src="/assets/first-screen/wordmark.svg" alt="KREMEN"/>
  <div><h1>{sms?'Код из SMS':'Вход в YCLIENTS'}</h1>
  <p>{sms?'Введите код, отправленный на '+phone:'Войдите по номеру, который указывали при записи в KREMEN. На него придёт SMS с кодом.'}</p></div>
  {stage==='checking'?<>{alert}{busy?<p>Проверяем вход…</p>:<button onClick={()=>run('status')}>Повторить</button>}</>:
  <form onSubmit={e=>{
   e.preventDefault()
   if(busy)return
   if(!window.Telegram?.WebApp?.initData){setError('Для входа откройте KREMEN в Telegram.');return}
   const digits=phone.replace(/\D/g,'')
   const normalized=digits.length===10?'7'+digits:digits.replace(/^8/,'7')
   if(!sms&&!/^79\d{9}$/.test(normalized)){setError(messages.phone);return}
   if(sms)run('verify',{code})
   else run('send',{phone:normalized})
  }}>
   {sms?<label>Код подтверждения<input disabled={busy} key="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{4,8}" maxLength={8} value={code} onChange={e=>setCode(e.target.value)}/></label>:
   <label>Телефон<input disabled={busy} key="phone" type="tel" autoComplete="tel" placeholder="+7 900 000 00 00" required maxLength={20} value={phone} onChange={e=>setPhone(e.target.value)}/></label>}
   {alert}
   <button disabled={busy}>{busy?'Подождите…':sms?'Войти':'Получить код'}</button>
   {sms&&<button type="button" disabled={busy} onClick={()=>{setCode('');setStage('login');setError('')}}>Изменить номер или запросить новый код</button>}
   {!window.Telegram?.WebApp?.initData&&<small><a href="https://t.me/kremen_barbershop_app?startapp=yc_login">Открыть в Telegram</a></small>}
  </form>}
 </section>
}
