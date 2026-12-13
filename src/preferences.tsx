import { useEffect, useRef, useState } from 'react'
import { Check, Keyboard, RotateCcw, X } from 'lucide-react'

const defaults={select:'Q',move:'W',rotate:'E',scale:'R',bone:'B',frame:'F',grid:'H',guides:'T',preview:'P'}
type Action=keyof typeof defaults
export type Language='de'|'en'
const labels:Record<Language,Record<Action,string>>={
 de:{select:'Auswählen',move:'Verschieben',rotate:'Drehen',scale:'Skalieren',bone:'Gelenk drehen',frame:'Charaktere einpassen',grid:'Bodengitter',guides:'Drittelraster',preview:'Render-Modus'},
 en:{select:'Select',move:'Move',rotate:'Rotate',scale:'Scale',bone:'Rotate joint',frame:'Frame characters',grid:'Floor grid',guides:'Rule-of-thirds grid',preview:'Render Mode'},
}
const actions=Object.keys(defaults) as Action[]
const themes=['Studio','Polar','Iris'] as const
const initial={mode:'Pro' as 'Basic'|'Pro',theme:'Studio' as typeof themes[number],beta:false,bastiMode:false,hints:true,autoEquip:true,keys:defaults,language:'de' as Language}
type Prefs=typeof initial
const storage='realtm.ui.v1'
function isLanguage(value:unknown):value is Language{return value==='de'||value==='en'}
function read():{prefs:Prefs;explicitLanguage:boolean}{
 try{
  const p=JSON.parse(localStorage.getItem(storage)??'null')
  if(!p)return {prefs:initial,explicitLanguage:false}
  const keys={...defaults}
  for(const a of actions){
   if(typeof p.keys?.[a]==='string'&&/^[A-Z0-9]$/.test(p.keys[a]))keys[a]=p.keys[a]
  }
  const explicitLanguage=isLanguage(p.language)
  return {explicitLanguage,prefs:{mode:p.mode==='Basic'?'Basic':'Pro',theme:themes.includes(p.theme)?p.theme:'Studio',beta:p.beta===true,bastiMode:p.bastiMode===true,hints:p.hints!==false,autoEquip:p.autoEquip!==false,keys:new Set(Object.values(keys)).size===actions.length?keys:defaults,language:explicitLanguage?p.language:'de'}}
 }catch{return {prefs:initial,explicitLanguage:false}}
}
let installerLanguage:Promise<Language>|undefined
function readInstallerLanguage(){
 return installerLanguage??=fetch('./setup-language.txt').then(async response=>{
  if(!response.ok)return 'de'
  const value=(await response.text()).trim().toLowerCase()
  return isLanguage(value)?value:'de'
 }).catch(()=>'de')
}
export function usePreferences(){
 const [saved]=useState(read)
 const [prefs,setPrefs]=useState(saved.prefs)
 const [failed,setFailed]=useState(false)
 const explicitLanguage=useRef(saved.explicitLanguage)
 useEffect(()=>{
  if(explicitLanguage.current)return
  let active=true
  void readInstallerLanguage().then(language=>{
   if(active&&!explicitLanguage.current)setPrefs(current=>current.language===language?current:{...current,language})
  })
  return ()=>{active=false}
 },[])
 useEffect(()=>{document.documentElement.lang=prefs.language},[prefs.language])
 useEffect(()=>{
  try{
   const {language,...values}=prefs
   localStorage.setItem(storage,JSON.stringify(explicitLanguage.current?{...values,language}:values))
   setFailed(false)
  }catch{setFailed(true)}
 },[prefs])
 return {prefs,failed,update:(patch:Partial<Prefs>)=>{
  if(isLanguage(patch.language))explicitLanguage.current=true
  setPrefs(p=>({...p,...patch}))
 }}
}
type Controls=ReturnType<typeof usePreferences>
export function ModeSwitch({prefs,update}:Controls){
 const de=prefs.language==='de'
 return <div role="group" aria-label={de?'Arbeitsmodus':'Workspace mode'} className="mode-switch">
  {(['Basic','Pro'] as const).map(mode=><button key={mode} aria-pressed={mode===prefs.mode} title={mode==='Basic'?(de?'Vereinfachte Werkzeuge und Tipps':'Simplified tools and tips'):(de?'Alle Werkzeuge und Detailregler':'All tools and advanced controls')} onClick={()=>update({mode})}>{mode}</button>)}
 </div>
}
export function Preferences({prefs,update,failed,close}:Controls&{close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const [conflict,setConflict]=useState<{key:string;action:Action}>()
 const de=prefs.language==='de'
 const label=labels[prefs.language]
 const settings=de?'Einstellungen':'Settings'
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
 function bind(action:Action,key:string){
  const other=actions.find(a=>a!==action&&prefs.keys[a]===key)
  if(other){setConflict({key,action:other});return}
  setConflict(undefined);update({keys:{...prefs.keys,[action]:key}})
 }
 return <dialog className="preferences" ref={ref} aria-label={settings} onCancel={close}
  onKeyDown={e=>e.stopPropagation()} onPaste={e=>e.stopPropagation()} onCopy={e=>e.stopPropagation()}>
  <header><h2>{settings}</h2><button className="icon-button" aria-label={de?'Einstellungen schließen':'Close settings'} onClick={close}><X size={18}/></button></header>
  <section><h3>{de?'Design':'Appearance'}</h3>
   <label>{de?'Sprache':'Language'} <select aria-label={de?'Sprache':'Language'} value={prefs.language} onChange={e=>{
    if(isLanguage(e.target.value))update({language:e.target.value})
   }}><option value="de" lang="de">Deutsch</option><option value="en" lang="en">English</option></select></label>
   <div className="theme-options">{themes.map(theme=><button key={theme} data-theme={theme} aria-pressed={theme===prefs.theme} onClick={()=>update({theme})}><i/>{theme}{theme===prefs.theme&&<Check size={14}/>}</button>)}</div>
   <label className="toggle"><input type="checkbox" checked={prefs.beta} onChange={e=>update({beta:e.target.checked})}/> {de?'Beta-Modus · Thumbnail-Editor':'Beta Mode · Thumbnail Editor'}</label>
   <label className="toggle"><input type="checkbox" checked={prefs.bastiMode} onChange={e=>update({bastiMode:e.target.checked})}/> {de?'Basti-Modus · BastiGHG Thumbnail-Stil':'Basti Mode · BastiGHG thumbnail style'}</label>
   <label className="toggle"><input type="checkbox" checked={prefs.hints} onChange={e=>update({hints:e.target.checked})}/> {de?'Bedienhinweise anzeigen':'Show tool tips'}</label>
   <label className="toggle"><input type="checkbox" checked={prefs.autoEquip} onChange={e=>update({autoEquip:e.target.checked})}/> {de?'Passende Items bei Posenwechsel ausrüsten':'Equip matching items when changing poses'}</label>
  </section>
  <section><div className="section-heading"><h3><Keyboard size={16}/> Hotkeys</h3>
   <button className="quiet" onClick={()=>{update({keys:defaults});setConflict(undefined)}}><RotateCcw size={13}/> {de?'Standard':'Reset to defaults'}</button></div>
   <p>{de?'Feld anklicken und A–Z oder 0–9 drücken. Im Flug steuern WASD und Q/E die Kamera.':'Click a field and press A–Z or 0–9. Use WASD and Q/E to move the flight camera.'}</p>
   <div className="key-map">{actions.map(a=><label key={a}>{label[a]}<input aria-label={'Hotkey '+label[a]} readOnly value={prefs.keys[a]} onKeyDown={e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!(/^[a-zA-Z0-9]$/).test(e.key))return
    e.preventDefault();bind(a,e.key.toUpperCase())
   }}/></label>)}</div>
   {conflict&&<p role="alert">{de?conflict.key+' ist bereits für „'+label[conflict.action]+'“ vergeben.':conflict.key+' is already assigned to “'+label[conflict.action]+'”.'}</p>}
   <p>{de?'Strg+C / V · Kopieren und einfügen   Entf · Entfernen':'Ctrl+C / V · Copy and paste   Delete · Remove'}<br/>{de?'Strg+Z / Y · Rückgängig und wiederholen':'Ctrl+Z / Y · Undo and redo'}</p>
   <p>{de?'Mit der mittleren Maustaste drehst du die 3D-Ansicht. Halte Umschalt zum Verschieben und Strg zum Zoomen, oder nutze das Mausrad. Num 1/3/7 rastet Vorder-, Seiten- und Draufsicht ein, Strg+Num zeigt die Gegenansicht und Num . passt die Szene ein. Num 5 wechselt zwischen Perspektive und Orthografie. Num 0 wechselt zwischen freier Ansicht und Export-Kamera, Umschalt+Num 0 übernimmt die freie Ansicht.':'Orbit the 3D view with the middle mouse button. Hold Shift to pan or Ctrl to zoom, or use the mouse wheel. Num 1/3/7 snaps to front, side and top view, Ctrl+Num shows the opposite view and Num . frames the scene. Num 5 toggles between perspective and orthographic view. Num 0 switches between the free view and export camera, Shift+Num 0 adopts the free view.'}</p>
  </section>
  <footer><span role="status">{failed?(de?'Speichern nicht möglich. Änderungen gelten nur bis zum Neuladen.':'Unable to save. Changes last until the page reloads.'):(de?'Automatisch lokal gespeichert':'Automatically saved on this device')}</span><button className="primary" onClick={close}>{de?'Fertig':'Done'}</button></footer>
 </dialog>
}
