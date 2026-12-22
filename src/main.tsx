import React from 'react';
import {createRoot} from 'react-dom/client';
import {App} from './App';
import './styles.css';
const tg=window.Telegram?.WebApp;
if(tg){
 tg.ready();
 tg.expand();
 if(tg.isVersionAtLeast('6.1')){
  tg.setHeaderColor?.('#ffffff');
  tg.setBackgroundColor?.('#ffffff');
 }
 if(tg.isVersionAtLeast('7.10'))tg.setBottomBarColor?.('#ffffff');
 if(tg.isVersionAtLeast('8.0')&&!tg.isFullscreen){
  try{tg.requestFullscreen?.()}catch{tg.expand()}
 }
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
