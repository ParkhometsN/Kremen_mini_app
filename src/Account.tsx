import {useEffect,useLayoutEffect,useState,useRef,type ComponentProps} from 'react'
import {Profile} from './Profile'
import {cloud} from './cloud'
import './account.css'

type Response={state?:'profile'|'code'|'login';suffix?:string;retryAfter?:number;error?:string;}
const messages:Record<string,string>={
 phone:'Введите мобильный номер в формате +7 900 000 00 00.',
 code:'Проверьте код из SMS.',
 expired:'Срок кода истёк. Запросите новый.',
 cooldown:'Повторная отправка пока недоступна.',
 hourly:'Достигнут часовой лимит запросов SMS. Попробуйте позже.',
 attempts:'Попытки для этого кода закончились. Запросите новый код.',
 provider:'YCLIENTS временно ограничил попытки входа. Попробуйте позже.',
 configuration:'Подключение YCLIENTS ещё не настроено.',
 connection:'Нет связи с YCLIENTS. Попробуйте ещё раз.'
}
type Props=Omit<ComponentProps<typeof Profile>,'sessionControl'|'logout'>
export function loginPreview(){
 const start=(window.Telegram?.WebApp?.initDataUnsafe as {start_param?:string}|undefined)?.start_param
 return start==='yc_login'||new URLSearchParams(location.search).get('tgWebAppStartParam')==='yc_login'
}
export function Account({onAction,...props}:Props&{onAction:(action:string)=>void}){
 const [stage,setStage]=useState<'checking'|'login'|'code'|'profile'>('checking')
 const [phone,setPhone]=useState(''),[code,setCode]=useState(''),[suffix,setSuffix]=useState('')
 const [error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [until,setUntil]=useState(0)
 const [seconds,setSeconds]=useState(0)
 useEffect(()=>{
  if(!until)return
  const tick=()=>{
   const left=Math.max(0,Math.ceil((until-Date.now())/1000))
   setSeconds(left)
   if(!left)setUntil(0)
  }
  tick()
  const timer=setInterval(tick,1000)
  return ()=>clearInterval(timer)
 },[until])
 const latest=useRef(0)
 const input=useRef<HTMLInputElement>(null)
 const [focused,setFocused]=useState(false)
 const [sending,setSending]=useState(false)
 const [quick,setQuick]=useState(false)
 async function run(action:string,extra:object={}){
  const seq=++latest.current
  setBusy(true);setError('')
  const ctrl=new AbortController()
  const timeout=setTimeout(()=>ctrl.abort(),10000)
  try{
   const data=await cloud<Response>('session',{action,...extra},ctrl.signal)
   if(seq!==latest.current)return
   if(data.retryAfter!==undefined){
    setSeconds(data.retryAfter)
    setUntil(data.retryAfter?Date.now()+data.retryAfter*1000:0)
   }
   if(data.error){
    setError(messages[data.error]||messages.connection)
    if(data.error==='expired')setStage('login')
    return
   }
   if(!data.state)throw Error()
   setStage(data.state)
   if(data.state==='code'){
    setSuffix(data.suffix||'')
    if(action==='status')setPhone('')
   }
   if(data.state!=='code'){setCode('');setQuick(false)}
   if(data.state==='profile')setFocused(false)
   if(data.state!=='code'){if(action!=='status'||data.state==='profile')setPhone('');setSuffix(data.suffix||'')}
  }catch{if(seq===latest.current&&action==='status'&&stage==='checking'){setStage('login');return}if(seq===latest.current)setError(window.Telegram?.WebApp?.initData?messages.connection:'Для входа откройте KREMEN в Telegram.')}
  finally{clearTimeout(timeout);if(seq===latest.current){setBusy(false);setSending(false)}}
 }
 useEffect(()=>{if(window.Telegram?.WebApp?.initData)run('status');else setStage('login');return ()=>{latest.current++}},[])
 useEffect(()=>{
  if(stage!=='profile')return
  const refresh=()=>{if(!document.hidden)run('status')}
  document.addEventListener('visibilitychange',refresh)
  const timer=setInterval(refresh,60000)
  return ()=>{document.removeEventListener('visibilitychange',refresh);clearInterval(timer)}
 },[stage])
 const sms=stage==='code'||sending
 const active=stage!=='profile'&&(focused||sms||!!phone.trim())
 useLayoutEffect(()=>{
  onAction(active?(busy?'busy':'ready'):'')
 },[active,busy,onAction])
 useLayoutEffect(()=>()=>onAction(''),[onAction])
 useEffect(()=>{
  if(!quick||busy||stage!=='code')return
  setQuick(false)
  if(/^\d{4,8}$/.test(code))run('verify',{code})
 },[quick,busy,stage,code])
 useLayoutEffect(()=>{
  const viewport=window.visualViewport
  const shell=document.querySelector<HTMLElement>('.app-shell')
  if(!active||!viewport||!shell)return
  let frame=0
  const resize=()=>{
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    const covered=shell.clientHeight-viewport.height-viewport.offsetTop
    shell.style.setProperty('--keyboard-overlap',Math.max(0,Math.round(covered))+'px')
   })
  }
  resize()
  viewport.addEventListener('resize',resize)
  return ()=>{
   cancelAnimationFrame(frame)
   viewport.removeEventListener('resize',resize)
   shell.style.removeProperty('--keyboard-overlap')
  }
 },[active])
 const alert=error&&<p role="alert">{error}</p>
 if(stage==='profile')return <Profile {...props} sessionControl={<div className="session">
  <span>YCLIENTS · +7 ••• ••• {suffix.slice(0,2)} {suffix.slice(2)}</span>{alert}
 </div>} logout={<button className="logout" disabled={busy} onClick={()=>run('logout')}>Выйти из аккаунта</button>}/>
 return <Profile {...props} sessionControl={<form id="yc-login" className="inline-login" onSubmit={e=>{
   e.preventDefault()
   if(busy)return
   if(!sms&&seconds){setError(messages.cooldown);return}
   input.current?.focus({preventScroll:true})
   if(!window.Telegram?.WebApp?.initData){setError('Для входа откройте KREMEN в Telegram.');return}
   const digits=phone.replace(/\D/g,'')
   const normalized=digits.length===10?'7'+digits:digits.replace(/^8/,'7')
   if(!sms&&!/^79\d{9}$/.test(normalized)){setError(messages.phone);return}
   if(sms&&!/^\d{4,8}$/.test(code)){setError(messages.code);return}
   if(sms)run('verify',{code})
   else {setSending(true);setCode('');setQuick(false);run('send',{phone:normalized})}
  }}>
   <label htmlFor="yc-credential">{sms?'Код из SMS':'Вход в YCLIENTS'}</label>
   <div className="phone-field">
    <input ref={input} id="yc-credential" type="tel" inputMode="numeric" enterKeyHint="done"
     placeholder={sms?'Код из SMS':'Номер телефона'} autoComplete={sms?'one-time-code':'tel'}
     maxLength={24} value={sms?code:phone}
     onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
     onChange={e=>{
      setError('')
      if(!sms){setPhone(e.target.value);return}
      if(busy&&!sending)return
      const next=e.target.value.replace(/\D/g,'').slice(0,8)
      setQuick(next.length>=4&&next.length-code.length>1)
      setCode(next)
     }}/>
    {(sms||phone)&&<button type="button" aria-label={sms?'Изменить номер':'Очистить номер'} disabled={busy} onClick={()=>{
      input.current?.blur();setFocused(false);setPhone('');setCode('');setQuick(false);setStage('login');setError('')
    }}>×</button>}
   </div>
   {sms&&<p>{sending?'Отправляем код…':'Код отправлен на '+(phone||'+7 ••• ••• '+suffix.slice(0,2)+' '+suffix.slice(2))}</p>}
   {!sending&&(sms||seconds>0)&&(seconds>0?<p aria-live="off">Повторная отправка через {seconds} с</p>:
    <button className="resend" type="button" disabled={busy} onPointerDown={e=>e.preventDefault()} onClick={()=>{
     input.current?.focus({preventScroll:true})
     setCode('');setQuick(false);setSending(true);run('resend')
    }}>Отправить код ещё раз</button>)}
   {alert}
  </form>}/>
}
