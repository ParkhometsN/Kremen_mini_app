import {useRef,useState} from 'react';
import './lookbook.css';
const styles=['Fade','Crop','Undercut','Mullet'];
const photo=(name:string)=>'https://flavus-barbershop.ru/src/assests/img/lookbookhaircuts/newSchool/'+name+'.webp';
export function Lookbook(){
 const modal=useRef<HTMLDialogElement>(null);
 function unfold(source:HTMLButtonElement){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof source.animate==="function"){
   const stack=source.querySelectorAll('.folder img');
   stack.forEach((img,i)=>img.animate([
    {translate:'0 0',rotate:'0deg'},
    {translate:(1-i)*18+'% -24%',rotate:(1-i)*12+'deg'}
   ],{duration:155,easing:'ease-out',direction:'alternate',iterations:2}));

  }
  modal.current?.showModal();
 }
 const [index,select]=useState(0);
 return <section className="book">
  <button className="book-toggle" onClick={e=>unfold(e.currentTarget)}>
   <span className="folder" aria-hidden="true">
    <svg width="0" height="0"><defs><clipPath id="pocket" clipPathUnits="objectBoundingBox"><path d="M0 .11Q0 0 .07 0H.45C.55 0 .56 .22 .65 .22H.93Q1 .22 1 .34L.96 .89Q.95 1 .89 1H.11Q.04 1 .04 .89Z"/></clipPath></defs></svg>
    {styles.slice(0,3).map(name=><img key={name} src={photo(name)} alt=""/>)}
    <span className="glass"/>
   </span>
   <span>Lookbook<small>Идеи для новой стрижки</small></span><b>›</b>
  </button>
  <dialog ref={modal} aria-label="Lookbook" onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
   <div className="sheet"><header><h2>{styles[index]}</h2><button aria-label="Закрыть" onClick={()=>modal.current?.close()}>×</button></header>
   <img key={index} className="large-cut" src={photo(styles[index])} alt={styles[index]}/>
   <div className="cuts">{styles.map((name,i)=><button key={name} aria-pressed={i===index} onClick={()=>select(i)}><img src={photo(name)} alt=""/>{name}</button>)}</div>
   <a href="https://flavus-barbershop.ru/lookbook.html" target="_blank" rel="noreferrer">Фото · Flavus ↗</a></div>
  </dialog>
 </section>
}
