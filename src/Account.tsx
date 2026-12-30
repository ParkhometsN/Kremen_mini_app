import {useEffect,useLayoutEffect,useState,useRef,type ComponentProps} from 'react'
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
export function Account({onAction,...props}:Props&{onAction:(action:string)=>void}){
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
   if(data.state!=='code'){if(action!=='status'||data.state==='profile')setPhone('');setSuffix(data.suffix||'')}
  }catch{if(seq===latest.current&&action==='status'&&stage==='checking'){setStage('login');return}if(seq===latest.current)setError(window.Telegram?.WebApp?.initData?messages.connection:'Для входа откройте KREMEN в Telegram.')}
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
 const sms=stage==='code'
 const active=sms||!!phone.trim()
 useLayoutEffect(()=>{
  onAction(active?(busy?'Подождите…':sms?'Подтвердить':'Войти'):'')
  return ()=>onAction('')
 },[active,busy,sms,onAction])
 useLayoutEffect(()=>{
  const viewport=window.visualViewport
  const shell=document.querySelector<HTMLElement>('.app-shell')
  if(!active||!viewport||!shell)return
  function resize(){
   if(!shell||!viewport)return
   const covered=shell.getBoundingClientRect().bottom-viewport.height-viewport.offsetTop
   shell.style.setProperty('--keyboard-overlap',Math.max(0,covered)+'px')
  }
  resize()
  viewport.addEventListener('resize',resize)
  viewport.addEventListener('scroll',resize)
  return ()=>{
   viewport.removeEventListener('resize',resize)
   viewport.removeEventListener('scroll',resize)
   shell.style.removeProperty('--keyboard-overlap')
  }
 },[active])
 const alert=error&&<p role="alert">{error}</p>
 if(stage==='profile')return <Profile {...props} sessionControl={<div className="session">
  <span>YCLIENTS · +7 ••• ••• {suffix.slice(0,2)} {suffix.slice(2)}</span>
  <button disabled={busy} onClick={()=>run('logout')}>Выйти</button>{alert}
 </div>}/>
 return <Profile {...props} sessionControl={<form id="yc-login" className="inline-login" onSubmit={e=>{
   e.preventDefault()
   if(busy)return
   if(!window.Telegram?.WebApp?.initData){setError('Для входа откройте KREMEN в Telegram.');return}
   const digits=phone.replace(/\D/g,'')
   const normalized=digits.length===10?'7'+digits:digits.replace(/^8/,'7')
   if(!sms&&!/^79\d{9}$/.test(normalized)){setError(messages.phone);return}
   if(sms&&!/^\d{4,8}$/.test(code)){setError(messages.code);return}
   if(sms)run('verify',{code})
   else run('send',{phone:normalized})
  }}>
   <label htmlFor="yc-credential">Вход в YCLIENTS</label>
   <div className="phone-field">
    {sms?<input id="yc-credential" key="code" aria-label="Код из SMS" placeholder="Код из SMS" inputMode="numeric" autoComplete="one-time-code" maxLength={8} readOnly={busy} autoFocus value={code} onChange={e=>{setCode(e.target.value);setError('')}}/>:
     <input id="yc-credential" key="phone" aria-label="Телефон для входа в YCLIENTS" placeholder="Номер телефона" type="tel" autoComplete="tel" maxLength={24} readOnly={busy&&stage!=='checking'} value={phone} onChange={e=>{setPhone(e.target.value);setError('')}}/>}
    {active&&<button type="button" aria-label={sms?'Изменить номер':'Очистить номер'} disabled={busy} onClick={()=>{setPhone('');setCode('');setStage('login');setError('')}}>×</button>}
   </div>
   {sms&&<p>Код отправлен на {phone}</p>}
   {alert}
  </form>}/>
}
