import {useEffect,useRef,useState} from 'react'
import {lookupThumbnailPlayer} from './thumbnail-players'
import type {Roster} from './thumbnail-roster'
import type {Language} from './preferences'

export function ThumbnailPlayerPanel({roster,count,onChange,language}:{roster:Roster;count:number;onChange:(slot:number,skin:Roster[number])=>void;language:Language}){
 const update=useRef(onChange)
 update.current=onChange
 return <details className="thumb-players" open>
  <summary>{language==='en'?'Player skins':'Spieler-Skins'}</summary>
  <p>{language==='en'?'Enter a Java username for this thumbnail.':'Java-Name eingeben. Die Änderung gilt nur für das Thumbnail.'}</p>
  {Array.from({length:count},(_,slot)=><PlayerField key={slot} slot={slot} skin={roster[slot]} language={language} update={(skin)=>update.current(slot,skin)}/>)}
 </details>
}

function PlayerField({slot,skin,update,language}:{slot:number;skin:Roster[number];update:(skin:Roster[number])=>void;language:Language}){
 const t=(de:string,en:string)=>language==='en'?en:de
 const [name,setName]=useState(skin?.name??'')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const alive=useRef(true)
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false}},[])
 useEffect(()=>setName(skin?.name??''),[skin])
 async function apply(){
  if(!name.trim()||busy)return
  setBusy(true);setError('')
  try{
   const next=await lookupThumbnailPlayer(name,language)
   if(alive.current)update(next)
  }catch(e){if(alive.current)setError(e instanceof Error?e.message:t('Skin konnte nicht geladen werden.','Could not load the skin.'))}
  finally{if(alive.current)setBusy(false)}
 }
 return <div className="thumb-player">
  <form onSubmit={event=>{event.preventDefault();void apply()}}>
   <input aria-label={t('Minecraft-Name · Figur ','Minecraft username · Player ')+(slot+1)} value={name} placeholder={t('Figur ','Player ')+(slot+1)} onChange={event=>setName(event.target.value)} maxLength={16} disabled={busy}/>
   <button type="submit" disabled={!name.trim()||busy} aria-label={t('Skin laden · Figur ','Load skin · Player ')+(slot+1)}>{busy?t('Lädt …','Loading …'):t('Laden','Load')}</button>
   {skin&&<button type="button" disabled={busy} onClick={()=>{update(undefined);setError('')}} aria-label={t('Skin zurücksetzen · Figur ','Reset skin · Player ')+(slot+1)}>×</button>}
  </form>
  {skin&&<small>{t('Skin geladen','Skin loaded')} · {skin.name}</small>}
  {error&&<small role="alert">{error}</small>}
 </div>
}
