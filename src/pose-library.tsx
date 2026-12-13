import { useEffect, useRef, useState } from 'react'
import { Download, Plus, Search, Sparkles, Star, Trash2, Upload, X } from 'lucide-react'
import { bones, uid, type Pose } from './model'
import { poses } from './presets'
import { readPortable, savePoses } from './portable'
import { loadLibrary, saveLibrary, type SavedLibrary, type SavedPose } from './store'
import type { Language } from './preferences'

export type LibraryPose = { id?:string; name:string; category:string; pose:Pose }
const sections=['Alle','Hero','Reaktion','Action','Alltag','Eigene','Favoriten'] as const
const categories:Record<Language,Record<typeof sections[number],string>>={
 de:{Alle:'Alle',Hero:'Hero',Reaktion:'Reaktion',Action:'Action',Alltag:'Alltag',Eigene:'Eigene',Favoriten:'Favoriten'},
 en:{Alle:'All',Hero:'Hero',Reaktion:'Reaction',Action:'Action',Alltag:'Everyday',Eigene:'Custom',Favoriten:'Favorites'},
}
const messages={
 de:{
  file:'Posendatei',title:'Posenbibliothek',savePose:'Pose speichern',importPoses:'Posen importieren',
  importTitle:'Posen importieren (.rrpose oder .json)',exportPoses:'Eigene Posen exportieren',
  exportTitle:'Eigene Posen exportieren (.rrpose)',search:'Posen suchen',searchHint:'Pose suchen',
  name:'Name der Pose',category:'Posen-Kategorie',categoryHint:'Kategorie (optional)',save:'Speichern',cancel:'Speichern abbrechen',
  readLibrary:'Die lokale Posenbibliothek konnte nicht gelesen werden.',
  saveLibrary:'Die Posenbibliothek konnte nicht gespeichert werden.',saved:'Pose lokal gespeichert',
  invalidFile:'Das ist keine RealTM-Posendatei.',invalidPose:'Eine Pose in der Datei ist ungültig.',
  invalidJoint:'Die Datei enthält eine ungültige Gelenkrotation.',
  readFile:'Die Datei konnte nicht gelesen werden.',saveFile:'Die Posen konnten nicht gespeichert werden.',
  imported:(count:number)=>count===1?'Pose importiert':count+' Posen importiert',
  favorite:(name:string,selected:boolean)=>name+(selected?' aus Favoriten entfernen':' zu Favoriten hinzufügen'),
  remove:(name:string)=>name+' löschen',
  emptyCustom:'Speichere die aktuelle Pose für spätere Projekte.',emptyFavorites:'Markiere eine Pose mit dem Stern.',noMatch:'Keine passende Pose.',
 },
 en:{
  file:'Pose file',title:'Pose Library',savePose:'Save pose',importPoses:'Import poses',
  importTitle:'Import poses (.rrpose or .json)',exportPoses:'Export custom poses',
  exportTitle:'Export custom poses (.rrpose)',search:'Search poses',searchHint:'Find a pose',
  name:'Pose name',category:'Pose category',categoryHint:'Category (optional)',save:'Save',cancel:'Cancel saving',
  readLibrary:'The local pose library could not be loaded.',
  saveLibrary:'The pose library could not be saved.',saved:'Pose saved locally',
  invalidFile:'This is not a RealTM pose file.',invalidPose:'The file contains an invalid pose.',
  invalidJoint:'The file contains an invalid joint rotation.',
  readFile:'The pose file could not be read. Check the file format and size.',saveFile:'The poses could not be exported.',
  imported:(count:number)=>count===1?'Pose imported':count+' poses imported',
  favorite:(name:string,selected:boolean)=>selected?'Remove '+name+' from favorites':'Add '+name+' to favorites',
  remove:(name:string)=>'Delete '+name,
  emptyCustom:'Save the current pose for later projects.',emptyFavorites:'Select the star on a pose to add it to favorites.',noMatch:'No matching poses.',
 },
}
const empty:SavedLibrary={poses:[],favorites:[]}
const key=(entry:LibraryPose)=>entry.id??entry.name

function readEntries(raw:unknown,copy:typeof messages[Language]):SavedPose[]{
 const entries=(raw as {format?:string;poses?:unknown})?.format==='realtm-poses/1'?(raw as {poses:unknown}).poses:undefined
 if(!Array.isArray(entries)||!entries.length)throw new Error(copy.invalidFile)
 return entries.map(item=>{
  if(typeof item?.name!=='string'||!item.name.trim()||!item?.pose||typeof item.pose!=='object'||Array.isArray(item.pose))throw new Error(copy.invalidPose)
  const pose:Pose={}
  for(const [bone,value] of Object.entries(item.pose)){
   if(!bones.includes(bone as typeof bones[number])||!Array.isArray(value)||value.length!==3||!value.every(Number.isFinite))throw new Error(copy.invalidJoint)
   pose[bone as typeof bones[number]]=[value[0],value[1],value[2]]
  }
  return {id:uid(),name:item.name.trim().slice(0,70),category:typeof item.category==='string'?(item.category.trim().slice(0,35)||'Eigene'):'Eigene',pose}
 })
}

export function PoseLibrary({current,active,choose,notify,fail,language='de'}:{current?:Pose;active:string;choose:(entry:LibraryPose)=>void;notify:(message:string)=>void;fail:(message:string)=>void;language?:Language}){
 const copy=messages[language]
 const categoryLabels=categories[language]
 const categoryLabel=(name:string)=>Object.hasOwn(categoryLabels,name)?categoryLabels[name as typeof sections[number]]:name
 const [library,setLibrary]=useState<SavedLibrary>(empty),[ready,setReady]=useState(false)
 const [category,setCategory]=useState('Alle'),[query,setQuery]=useState('')
 const [editing,setEditing]=useState(false),[name,setName]=useState(''),[group,setGroup]=useState('')
 const input=useRef<HTMLInputElement>(null)
 const writes=useRef(Promise.resolve())
 const latest=useRef<SavedLibrary>(empty)
 useEffect(()=>{
  let live=true
  void loadLibrary().then(data=>{if(live&&data){latest.current=data;setLibrary(data)}}).catch(()=>{if(live)fail(copy.readLibrary)}).finally(()=>{if(live)setReady(true)})
  return ()=>{live=false}
 },[])
 const persist=(next:SavedLibrary)=>{
  latest.current=next
  setLibrary(next)
  const saved=writes.current.catch(()=>{}).then(()=>saveLibrary(next))
  writes.current=saved
  void saved.catch(()=>fail(copy.saveLibrary))
  return saved
 }
 const save=()=>{
  if(!current||!name.trim()||!ready)return
  const entry:SavedPose={id:uid(),name:name.trim(),category:group.trim()||'Eigene',pose:structuredClone(current)}
  const state=latest.current
  void persist({...state,poses:[...state.poses,entry]}).then(()=>notify(copy.saved)).catch(()=>{})
  setEditing(false);setName('');setGroup('');setCategory('Eigene');setQuery('')
 }
 async function importFile(file?:File){
  if(!file||!ready)return
  try{
   const incoming=readEntries(await readPortable(file,'pose').catch((error:unknown)=>{
    throw language==='de'?error:new Error(copy.readFile)
   }),copy)
   const state=latest.current
   await persist({...state,poses:[...state.poses,...incoming]})
   setCategory('Eigene');setQuery('');notify(copy.imported(incoming.length))
  }catch(e){fail(e instanceof Error?e.message:copy.readFile)}
 }
 function exportFile(){
  try{savePoses(library.poses)}
  catch(e){fail(language==='de'&&e instanceof Error?e.message:copy.saveFile)}
 }
 const all:LibraryPose[]=[...poses,...library.poses]
 const searched=query.toLowerCase().trim()
 const visible=all.filter(p=>{
  const matches=category==='Alle'||(category==='Eigene'?Boolean(p.id):category==='Favoriten'?library.favorites.includes(key(p)):category===p.category)
  return matches&&(p.name+' '+p.category+' '+categoryLabel(p.category)).toLowerCase().includes(searched)
 })
 return <section className="library">
  <input hidden type="file" accept=".rrpose,.json,application/json" aria-label={copy.file} ref={input} onChange={event=>{void importFile(event.target.files?.[0]);event.target.value=''}}/>
  <header><div className="library-title"><Sparkles size={16}/><h2>{copy.title}</h2><span>{all.length}</span></div>
   <div className="library-actions">
    <button className="library-save" onClick={()=>setEditing(v=>!v)} disabled={!current||!ready} aria-expanded={editing}><Plus size={14}/> {copy.savePose}</button>
    <button className="icon-button" aria-label={copy.importPoses} title={copy.importTitle} disabled={!ready} onClick={()=>input.current?.click()}><Upload size={15}/></button>
    <button className="icon-button" aria-label={copy.exportPoses} title={copy.exportTitle} disabled={!library.poses.length} onClick={exportFile}><Download size={15}/></button>
    <label className="search"><Search size={15}/><input aria-label={copy.search} placeholder={copy.searchHint} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   </div>
  </header>
  {editing&&<form className="pose-save" onSubmit={e=>{e.preventDefault();save()}}>
   <input aria-label={copy.name} placeholder={copy.name} value={name} onChange={e=>setName(e.target.value)} autoFocus maxLength={70} required/>
   <input aria-label={copy.category} placeholder={copy.categoryHint} value={group} onChange={e=>setGroup(e.target.value)} maxLength={35}/>
   <button className="primary" type="submit" disabled={!name.trim()}>{copy.save}</button>
   <button type="button" className="icon-button" aria-label={copy.cancel} onClick={()=>setEditing(false)}><X size={15}/></button>
  </form>}
  <div className="categories">{sections.map(name=><button key={name} onClick={()=>setCategory(name)} aria-pressed={category===name} className={category===name?'current':''}>{categoryLabels[name]}</button>)}</div>
  <div className="pose-grid">{visible.map(p=>{
   const id=key(p),favorite=library.favorites.includes(id)
   return <div key={id} className={id===active?'pose-tile current':'pose-tile'}>
    <button className="pose" title={categoryLabel(p.category)} disabled={!current} onClick={()=>choose(p)} aria-pressed={id===active}><span className="pose-label">{p.name}</span></button>
    <button type="button" className="pose-star" disabled={!ready} aria-label={copy.favorite(p.name,favorite)} aria-pressed={favorite} onClick={()=>{
     const state=latest.current
     void persist({...state,favorites:favorite?state.favorites.filter(item=>item!==id):[...state.favorites,id]}).catch(()=>{})
    }}><Star size={13} fill={favorite?'currentColor':'none'}/></button>
    {category==='Eigene'&&p.id&&<button type="button" className="pose-star" aria-label={copy.remove(p.name)} onClick={()=>{
     const state=latest.current
     void persist({poses:state.poses.filter(item=>item.id!==id),favorites:state.favorites.filter(item=>item!==id)}).catch(()=>{})
    }}><Trash2 size={13}/></button>}
   </div>
  })}{!visible.length&&<div className="empty">{category==='Eigene'?copy.emptyCustom:category==='Favoriten'?copy.emptyFavorites:copy.noMatch}</div>}</div>
 </section>
}
