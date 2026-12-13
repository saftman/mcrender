import {encodeProject,decodeProject} from './project-file'
import {projectFilename,getProjectFileTypes,useProjectDisk,type OpenPicker,type ProjectFileHandle} from './project-disk'
import {itemLabel} from './item-labels'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ModeSwitch, Preferences, usePreferences } from './preferences'
import {LiveViewOrientation} from './live-view'
import { Settings, Aperture, Box, Camera as CameraIcon, Check, ChevronDown, Copy, Download, Eye, EyeOff, FlipHorizontal, Focus, FolderOpen, Grid2X2, ImagePlus, Layers3, Maximize, MousePointer2, Move, Plus, Redo2, Rotate3D, RotateCcw, Save, Scaling, Search, SlidersHorizontal, Sparkles, Sun, Swords, Trash2, Undo2, Upload, UserRound, X } from 'lucide-react'
import { armorSlots, attachment, boneNames, freeItem, makeActor, mirror, uid, zero, type Actor, type ArmorMaterial, type Attachment, type Camera, type Light, type SceneItem, type Vec, type Bone } from './model'
import { cameras, lighting, presetItem } from './presets'
import { PoseLibrary, type LibraryPose } from './pose-library'
import { applyThumbnailStyle, thumbnailStyles } from './thumbnail-styles'
import { defaultEnchantStrength } from './vanilla-armor'
import { defaultLook, editableBones, Viewport, type CameraNavigation, type EditTool, type Look } from './render'
import { decodeSkin, defaultSkin, headPreview, readFile } from './skins'
import { cacheSkin, fresh, recordSkinHistory, saveProject, savedProject, savedSkin, savedSkinHistory, updateActor, updatePose, useStudio, type CachedSkin, type Project } from './store'
import './style.css'
import './preferences.css'
import {ThumbnailEditor} from './thumbnail-editor'

const fallbackPreview=headPreview(defaultSkin)
const saveBlob=(blob:Blob,name:string)=>{
 const url=URL.createObjectURL(blob), a=document.createElement('a')
 a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function saveSkin(data:string,name:string){
 const payload=data.split(',')[1]
 const bytes=Uint8Array.from(atob(payload),char=>char.charCodeAt(0))
 saveBlob(new Blob([bytes],{type:'image/png'}),name+'.png')
}
const message=(error:unknown)=>error instanceof Error?error.message:String(error)
function IconButton({title,children,onClick,active=false,disabled=false}:{title:string;children:ReactNode;onClick:()=>void;active?:boolean;disabled?:boolean}){
 return <button type="button" className={'icon-button'+(active?' active':'')} title={title} aria-label={title} aria-pressed={active||undefined} disabled={disabled} onClick={onClick}>{children}</button>
}
function NumberBox({value,label,onChange,onPreview,step=1,min,max}:{value:number;label:string;onChange:(n:number)=>void;onPreview?:(n:number)=>void;step?:number;min?:number;max?:number}){
 const display=String(Number(value.toFixed(2)))
 const [draft,setDraft]=useState(display)
 const cancelled=useRef(false)
 const input=useRef<HTMLInputElement>(null)
 const drag=useRef<{pointer:number;y:number;number:number;start:number}|undefined>(undefined)
 const clamp=(n:number)=>Math.max(min??-Infinity,Math.min(max??Infinity,n))
 const scrub=(delta:number)=>{
  const active=drag.current
  if(!active)return
  active.number=clamp(active.number+delta)
  const next=Number(active.number.toFixed(3))
  setDraft(String(next));onPreview?.(next)
 }
 useEffect(()=>{
  const control=input.current
  const wheel=(event:WheelEvent)=>{if(drag.current){event.preventDefault();scrub(-Math.sign(event.deltaY)*step*(event.shiftKey?.2:1))}}
  control?.addEventListener('wheel',wheel,{passive:false})
  return ()=>control?.removeEventListener('wheel',wheel)
 },[step,min,max,onPreview])
 useEffect(()=>setDraft(display),[value,display])
 const commit=()=>{
  if(cancelled.current||draft===display){
   cancelled.current=false
   setDraft(display)
   return
  }
  const number=Number(draft)
  if(draft.trim()&&Number.isFinite(number)){
   const v=Math.max(min??-Infinity,Math.min(max??Infinity,number))
   if(v!==value)onChange(v)
  }
  setDraft(String(Number((draft.trim()&&Number.isFinite(number)?Math.max(min??-Infinity,Math.min(max??Infinity,number)):value).toFixed(2))))
 }
 const finish=(cancel:boolean)=>{
  const active=drag.current
  if(!active)return
  drag.current=undefined
  const next=cancel?active.start:Number(active.number.toFixed(3))
  if(cancel)onPreview?.(active.start)
  else if(next!==active.start)onChange(next)
  setDraft(String(Number(next.toFixed(2))))
 }
 return <input ref={input} aria-label={label} type="number" step={step} min={min} max={max} value={draft} onChange={event=>setDraft(event.target.value)} onBlur={commit}
  onPointerDown={e=>{if(e.button===1){e.preventDefault();drag.current={pointer:e.pointerId,y:e.clientY,number:value,start:value};e.currentTarget.setPointerCapture(e.pointerId)}}}
  onPointerMove={e=>{const active=drag.current;if(active?.pointer===e.pointerId){scrub((active.y-e.clientY)*step*(e.shiftKey?.065:.33));active.y=e.clientY}}}
  onPointerUp={e=>{if(drag.current?.pointer===e.pointerId){finish(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}}
  onPointerCancel={()=>finish(true)} onLostPointerCapture={()=>finish(true)} onAuxClick={e=>{if(e.button===1)e.preventDefault()}}
  onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();if(event.key==='Escape'){cancelled.current=true;event.currentTarget.blur()}}}/>
}
function Vector({value,label,onChange,onPreview,step=1,min,max}:{value:Vec;label:string;onChange:(v:Vec)=>void;onPreview?:(v:Vec)=>void;step?:number;min?:number;max?:number}){
 return <div className="vector">{['X','Y','Z'].map((axis,i)=><label className={'axis axis'+i} key={axis}><span>{axis}</span><NumberBox label={label+' '+axis} value={value[i]} step={step} min={min} max={max} onPreview={onPreview?n=>onPreview(value.map((x,j)=>i===j?n:x) as Vec):undefined} onChange={n=>onChange(value.map((x,j)=>i===j?n:x) as Vec)}/></label>)}</div>
}
function Range({label,value,min=0,max,onChange,unit='',step=1}:{label:string;value:number;min?:number;max:number;onChange:(n:number)=>void;unit?:string;step?:number}){
 const [draft,setDraft]=useState<number>()
 return <label className="range"><span>{label}<output>{draft??value}{unit}</output></span><input aria-label={label} type="range" min={min} max={max} step={step} value={draft??value} onChange={e=>setDraft(Number(e.target.value))} onPointerUp={e=>{onChange(Number(e.currentTarget.value));setDraft(undefined)}} onKeyUp={e=>{if(draft!==undefined){onChange(Number(e.currentTarget.value));setDraft(undefined)}}} onBlur={()=>{if(draft!==undefined){onChange(draft);setDraft(undefined)}}}/></label>
}
const noSceneItems:SceneItem[]=[]
type SceneClipboard={token:string;kind:'actor';entry:Actor}|{token:string;kind:'item';entry:SceneItem}
const armorNames={head:'Helm',chest:'Brustplatte',legs:'Beinschutz',feet:'Stiefel'}
const englishArmorNames={head:'Helmet',chest:'Chestplate',legs:'Leggings',feet:'Boots'}
const englishArmorMaterials={diamond:'Diamond',iron:'Iron',gold:'Gold',netherite:'Netherite',chainmail:'Chainmail'}
const englishBones:Record<Bone,string>={root:'Root',torso:'Torso',neck:'Neck',head:'Head',armL:'Upper arm L',forearmL:'Forearm L',handL:'Hand L',armR:'Upper arm R',forearmR:'Forearm R',handR:'Hand R',legL:'Thigh L',shinL:'Shin L',footL:'Foot L',legR:'Thigh R',shinR:'Shin R',footR:'Foot R'}
const armorLabels:Record<ArmorMaterial,string>={diamond:'Diamant',iron:'Eisen',gold:'Gold',netherite:'Netherit',chainmail:'Kette'}
const mountBones:Bone[]=['handR','handL','head','torso','armR','armL','legR','legL','root']
const toolButtons=[['select','Auswählen',MousePointer2],['move','Verschieben',Move],['rotate','Drehen',Rotate3D],['scale','Skalieren',Scaling],['bone','Gelenk drehen',UserRound]] as const
const nudgeSteps:Record<string,Vec>={ArrowLeft:[-1,0,0],ArrowRight:[1,0,0],ArrowUp:[0,0,-1],ArrowDown:[0,0,1],PageUp:[0,1,0],PageDown:[0,-1,0]}
function App(){
 const controls=usePreferences(),{prefs,update}=controls
 const text=(de:string,en:string)=>prefs.language==='en'?en:de
 const boneLabel=(bone:Bone)=>text(boneNames[bone],englishBones[bone])
 const itemName=(name:string)=>itemLabel(name,prefs.language)
 const {keys,autoEquip}=prefs,pro=prefs.mode==='Pro'
 const [thumb,setThumb]=useState<Blob|null>(null)
 async function openThumbnail(){
  if(!engine.current||busy)return
  setBusy(true)
  try{setThumb(await engine.current.capture(1920,1080,{...outputLook,background:'transparent'},supersampling))}
  catch(e){setProblem(message(e))}finally{setBusy(false)}
 }
 const [settings,setSettings]=useState(false)
 const {project,actorId,bone,past,future,ready,select,change,undo,redo,load}=useStudio()
 const initialProject=useRef<Project|null>(null)
 const actor=project.actors.find(a=>a.id===actorId)
 const host=useRef<HTMLDivElement>(null)
 const engine=useRef<Viewport|undefined>(undefined)
 const skinInput=useRef<HTMLInputElement>(null), projectInput=useRef<HTMLInputElement>(null),itemInput=useRef<HTMLInputElement>(null)
 const itemDestination=useRef<'actor'|'scene'>('actor')
 const clipboard=useRef<SceneClipboard|undefined>(undefined)
 const [panel,setPanel]=useState<'Pose'|'Kamera'|'Look'|'Items'>('Look')
 const [grid,setGrid]=useState(false),[tool,setTool]=useState<EditTool>('select'),[guides,setGuides]=useState(false)
 const [activePose,setActivePose]=useState('Classic Hero')
 const [cameraName,setCameraName]=useState(cameras[0].name),[lightName,setLightName]=useState(lighting[0].name)
 const [notice,setNotice]=useState(''),[problem,setProblem]=useState(''),[saveStatus,setSaveStatus]=useState('Lokal')
 const disk=useProjectDisk(setProblem,saveBlob,prefs.language)
 const diskSave=useRef(disk.save)
 diskSave.current=disk.save
 useEffect(()=>{
  function saveKey(event:KeyboardEvent){
   if(!(event.ctrlKey||event.metaKey)||event.altKey||event.key.toLowerCase()!=='s')return
   event.preventDefault()
   if(event.repeat||document.querySelector('.thumb[open]'))return
   void diskSave.current(useStudio.getState().project,false,event.shiftKey)
  }
  window.addEventListener('keydown',saveKey,true)
  return ()=>window.removeEventListener('keydown',saveKey,true)
 },[])
 const savedRevision=useRef<Project|null>(null)
 const [filesOpen,setFilesOpen]=useState(false),[exportOpen,setExportOpen]=useState(false),[busy,setBusy]=useState(false)
 const [width,setWidth]=useState(1920),[height,setHeight]=useState(1080)
 const [supersampling,setSupersampling]=useState<1|2>(2)
 const [renderView,setRenderView]=useState(false),[renderUrl,setRenderUrl]=useState(''),[rendering,setRendering]=useState(false)
 const [navBusy,setNavBusy]=useState(false)
 const navTimer=useRef<number|undefined>(undefined)
 const [mark,setMark]=useState(0)
 const [dragging,setDragging]=useState(false),[viewHeight,setViewHeight]=useState(600)
 const [username,setUsername]=useState(''),[lookingUp,setLookingUp]=useState(false),[skinHistory,setSkinHistory]=useState<string[]>([])
 const [items,setItems]=useState<{version:string|null;items:string[];armor?:ArmorMaterial[];elytra?:boolean;glint?:boolean}>()
 const [selectedItem,setSelectedItem]=useState(''),[newItem,setNewItem]=useState(''),[itemSearch,setItemSearch]=useState('')
 const [sceneItemId,setSceneItemId]=useState(''),[equipmentTab,setEquipmentTab]=useState<'gear'|'items'>('gear')
 const [navigation,setNavigation]=useState<CameraNavigation>('orbit')
 const [cameraMode,setCameraMode]=useState<'free'|'export'>('export')
 const [freeView,setFreeView]=useState<Camera>()
 const [selectedLight,setSelectedLight]=useState('')
 const [selectedStyle,setSelectedStyle]=useState(thumbnailStyles[0].id),[styleBackground,setStyleBackground]=useState(false)
 const [skinPreview,setSkinPreview]=useState(fallbackPreview)
 const look=project.look
 const sceneItems=project.sceneItems??noSceneItems
 const sceneItem=sceneItems.find(item=>item.id===sceneItemId)
 const matchingItems=items?.items.filter(kind=>(kind+' '+itemName(kind)).toLowerCase().includes(itemSearch.trim().toLowerCase()))??[]
 const rigLight=project.lights.find(light=>light.id===selectedLight)??project.lights[0]
 const thumbnailStyle=thumbnailStyles.find(style=>style.id===selectedStyle)??thumbnailStyles[0]
 const outputLook=useMemo<Look>(()=>look.postProcessing?look:{...look,edgeMode:'off',shadow:0},[look])
 const equipped=actor?.attachments.find(item=>item.id===selectedItem)??actor?.attachments[0]
 const updateLook=(values:Partial<Look>)=>change(p=>({...p,look:{...p.look,...values}}))
 function updateSceneItem(id:string,values:Partial<SceneItem>){
  change(p=>({...p,sceneItems:(p.sceneItems??[]).map(item=>item.id===id?{...item,...values,styleOwner:undefined}:item)}))
 }
 function pickSceneItem(id:string){setSceneItemId(id);setPanel('Items');setEquipmentTab('items')}
 function editLight(id:string,values:Partial<Light>){
  change(p=>({...p,lights:p.lights.map(light=>light.id===id?{...light,...values}:light)}))
  setLightName('')
 }
 useEffect(()=>{
  let running=true
  savedProject().then(p=>{if(running&&p)load(p)}).catch(e=>{if(running){initialProject.current=project;setProblem(text("Lokaler Speicher: ","Local storage: ")+message(e))}}).finally(()=>{if(running)useStudio.getState().start()})
  return ()=>{running=false}
 },[load])
 useEffect(()=>{
  if(!ready||project===initialProject.current)return
  initialProject.current=null
  let current=true
  setSaveStatus('Wird gespeichert …')
  saveProject(project).then(()=>{if(current){savedRevision.current=project;setSaveStatus('Lokal gespeichert')}}).catch(e=>{
   if(current){setSaveStatus('Speicherfehler');setProblem(message(e))}
  })
  return ()=>{current=false}
 },[project,ready])
 useEffect(()=>{
  if(!host.current)return
  try{
   const v=new Viewport(host.current,useStudio.getState().project.camera)
   engine.current=v
   v.onPick=(id,joint)=>{
    setSceneItemId('');select(id,joint);setPanel('Pose')
    setTool(current=>current==='select'?'bone':current)
   }
   v.onPickTorso=id=>{
    const state=useStudio.getState()
    select(id,state.actorId===id&&state.bone==='root'?'torso':'root')
    setSceneItemId('');setPanel('Pose');setTool('bone')
   }
   v.onPose=(id,joint,rotation)=>{updatePose(id,joint,rotation);setActivePose('')}
   v.onTransform=(id,transform)=>updateActor(id,current=>({...current,...transform}))
   v.onObjectTransform=(id,transform)=>updateSceneItem(id,transform)
   v.onObjectPick=pickSceneItem
   v.onCamera=camera=>{useStudio.getState().setCamera(camera);setCameraName('')}
   v.onFreeCamera=setFreeView
   v.onError=e=>setProblem(message(e))
   const observe=new ResizeObserver(([entry])=>setViewHeight(entry.contentRect.height))
   observe.observe(host.current)
   return ()=>{observe.disconnect();v.dispose();engine.current=undefined}
  }catch(e){setProblem(text("WebGL konnte nicht gestartet werden: ","WebGL failed to start: ")+message(e))}
 },[select])
 useEffect(()=>engine.current?.setActors(project.actors),[project.actors])
 useEffect(()=>engine.current?.setSceneItems(sceneItems),[sceneItems])
 useEffect(()=>engine.current?.setLights(project.lights),[project.lights])
 useEffect(()=>engine.current?.setLook(outputLook),[outputLook])
 useEffect(()=>engine.current?.setCamera(project.camera),[project.camera])
 useEffect(()=>{if(sceneItem)engine.current?.setSceneSelection(sceneItem.id,tool)
  else engine.current?.setSelection(actorId,bone,tool)
 },[actorId,bone,tool,project.actors,sceneItem])
 useEffect(()=>engine.current?.setNavigation(navigation),[navigation])
 useEffect(()=>engine.current?.setCameraMode(cameraMode),[cameraMode])
 useEffect(()=>engine.current?.setGrid(grid&&look.background==='transparent'),[grid,look.background])
 useEffect(()=>{
  const renderer=engine.current
  if(!renderView||!renderer)return
  let active=true
  setRendering(true)
  const start=window.setTimeout(()=>{
   const factor=Math.min(1,1280/Math.max(width,height))
   const w=Math.max(1,Math.round(width*factor)),h=Math.max(1,Math.round(height*factor))
   void renderer.capture(w,h,outputLook,supersampling).then(png=>{
    if(active)setRenderUrl(URL.createObjectURL(png))
   }).catch(e=>{if(active)setProblem(message(e))}).finally(()=>{if(active)setRendering(false)})
  },110)
  return ()=>{active=false;window.clearTimeout(start)}
 },[renderView,project.actors,project.camera,project.lights,outputLook,width,height,supersampling,project.sceneItems])
 useEffect(()=>()=>{if(renderUrl)URL.revokeObjectURL(renderUrl)},[renderUrl])
 useEffect(()=>()=>{if(navTimer.current)window.clearTimeout(navTimer.current)},[])
 useEffect(()=>{if(!renderView)setNavBusy(false)},[renderView])
 const beginNav=()=>{
  if(!renderView)return
  if(navTimer.current)window.clearTimeout(navTimer.current)
  setNavBusy(true)
 }
 const endNav=()=>{
  if(!renderView)return
  if(navTimer.current)window.clearTimeout(navTimer.current)
  navTimer.current=window.setTimeout(()=>setNavBusy(false),70)
 }
 const wheelNav=()=>{
  if(!renderView)return
  if(navTimer.current)window.clearTimeout(navTimer.current)
  setNavBusy(true)
  navTimer.current=window.setTimeout(()=>setNavBusy(false),260)
 }
 const switchCamera=(mode:'free'|'export')=>{
  setCameraMode(mode)
  if(mode==='free'){setRenderView(false);setRenderUrl('')}
 }
 const adoptView=()=>{
  const shot=engine.current?.freeShot()
  if(!shot)return
  useStudio.getState().setCamera(shot);setCameraName('');setCameraMode('export');setRenderView(false)
  inform(text("Freie Ansicht als Export-Kamera übernommen","Free view adopted as the export camera."))
 }
 useEffect(()=>{
  fetch('./api/items').then(r=>r.ok?r.json():Promise.reject()).then(setItems).catch(()=>setItems({version:null,items:[]}))
 },[])
 useEffect(()=>{void savedSkinHistory().then(setSkinHistory).catch(()=>{})},[])
 const currentSkin=actor?.skin
 useEffect(()=>{
  let live=true
  if(currentSkin)void decodeSkin(currentSkin).then(({canvas})=>{if(live)setSkinPreview(headPreview(canvas))}).catch(()=>{if(live)setSkinPreview(fallbackPreview)})
  else setSkinPreview(fallbackPreview)
  return ()=>{live=false}
 },[currentSkin])
 useEffect(()=>{
  if(!notice)return
  const t=setTimeout(()=>setNotice(''),4200)
  return ()=>clearTimeout(t)
 },[notice,mark])
 const inform=(text:string)=>{setNotice(text);setMark(m=>m+1)}
 async function importSkin(files:File[],id=useStudio.getState().actorId){
  if(!files.length)return
  setProblem('')
  for(const [index,file] of files.entries()){
   try{
    const signature=new Uint8Array(await file.slice(0,8).arrayBuffer())
    if(signature.join(',')!=='137,80,78,71,13,10,26,10')throw new Error(text("Bitte eine PNG-Datei auswählen.","Choose a PNG file."))
    const skin=await readFile(file),{model}=await decodeSkin(skin)
    const name=file.name.replace(/\.png$/i,'')||'Skin'
    if(index===0&&id){updateActor(id,a=>({...a,name,skin,model}));inform(text("Skin angewendet","Skin applied"))}
    else {
     const next=makeActor(name,[useStudio.getState().project.actors.length*1.1,0,0]);next.skin=skin;next.model=model;next.rig='classic'
     change(p=>({...p,actors:[...p.actors,next]}));select(next.id);inform(text("Skin hinzugefügt","Skin added"))
    }
   }catch(e){setProblem(file.name+' · '+message(e))}
  }
 }
 const skinAction=()=>skinInput.current?.click()
 function editWith(mode:EditTool){setTool(mode);if(mode!=='select')setPanel(sceneItem?'Items':'Pose')}
 async function lookupUsername(input=username){
  const name=input.trim()
  if(!actor||lookingUp)return
  if(!/^[A-Za-z0-9_]{3,16}$/.test(name)){setProblem(text("Bitte einen gültigen Minecraft-Java-Username eingeben.","Enter a valid Minecraft Java username."));return}
  setProblem('');setLookingUp(true)
  try{
   const cached=await savedSkin(name).catch(()=>undefined)
   let skin=cached
   if(!cached||Date.now()-cached.fetched>900000){
    const response=await fetch('./api/skin?username='+encodeURIComponent(name),{signal:AbortSignal.timeout(14000)}).catch(()=>null)
    if(response?.ok){
     const remote=await response.json() as Omit<CachedSkin,'fetched'>
     await decodeSkin(remote.data)
     skin={...remote,fetched:Date.now()}
     void cacheSkin(name,skin).catch(()=>{})
    }else if(!cached||response?.status===404){
     const body=await response?.json().catch(()=>null)
     throw new Error(body?.error??text("Der Skin konnte nicht geladen werden. Prüfe deine Internetverbindung.","Could not load the skin. Check your internet connection."))
    }
   }
   if(!skin)throw new Error(text("Der Skin konnte nicht geladen werden.","Could not load the skin."))
   const applied=skin
   updateActor(actor.id,current=>({...current,name:applied.name,skin:applied.data,model:applied.model}))
   void recordSkinHistory(applied.name).then(setSkinHistory).catch(()=>{})
   inform(applied.name+(skin===cached?text(" · Skin aus lokalem Cache"," · Skin from local cache"):text(" · Skin geladen"," · Skin loaded")))
  }catch(e){setProblem(message(e))}
  finally{setLookingUp(false)}
 }
 useEffect(()=>{
  const shortcuts=(e:KeyboardEvent)=>{
   if(document.querySelector('dialog[open]'))return
   if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='Numpad0'){
    e.preventDefault()
    if(e.shiftKey){if(cameraMode==='free')adoptView()}
    else{
     const next=cameraMode==='free'?'export':'free'
     setCameraMode(next)
     if(next==='free'){setRenderView(false);setRenderUrl('')}
    }
    return
   }
   if(e.code.startsWith('Numpad'))return
   if(e.key==='Delete'){
    if(sceneItem){e.preventDefault();change(p=>({...p,sceneItems:(p.sceneItems??[]).filter(item=>item.id!==sceneItem.id)}));setSceneItemId('')}
    else if(actor){
     e.preventDefault()
     if(panel==='Items'&&equipmentTab==='items'&&equipped)updateActor(actor.id,a=>({...a,attachments:a.attachments.filter(item=>item.id!==equipped.id)}))
     else change(p=>({...p,actors:p.actors.filter(a=>a.id!==actor.id)}))
    }
    return
   }
   if(e.key==='Escape'){setExportOpen(false);setFilesOpen(false);setTool('select');if(navigation==='fly')setNavigation('fixed')}
   if(navigation==='fly')return
   const key=e.key.toUpperCase()
   const mode=toolButtons.find(([id])=>keys[id]===key)?.[0]??(key==='G'&&!Object.values(keys).includes('G')?'move':undefined)
   if(!e.repeat){
    if(key===keys.grid)setGrid(v=>!v)
    if(key===keys.guides)setGuides(v=>!v)
    if(key===keys.preview){setCameraMode('export');setRenderUrl('');setRenderView(v=>!v)}
   }
   if(mode){e.preventDefault();editWith(mode)}
   if(key===keys.frame){
    if(engine.current){e.preventDefault();engine.current.frameActors()}
   }
   const delta=nudgeSteps[e.key]
   const id=useStudio.getState().actorId
   if(delta&&sceneItem){
    e.preventDefault()
    updateSceneItem(sceneItem.id,{position:sceneItem.position.map((v,i)=>Math.round((v+delta[i]*(e.shiftKey?1:.1))*10000)/10000) as Vec})
   }else if(delta&&id){
    e.preventDefault()
    updateActor(id,current=>({...current,position:current.position.map((v,i)=>Math.round((v+delta[i]*(e.shiftKey?1:.1))*10000)/10000) as Vec}))
   }
  }
  const paste=(e:ClipboardEvent)=>{
   if(document.querySelector('dialog[open]'))return
   if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return
   const list=Array.from(e.clipboardData?.files??[])
   if(list.length){e.preventDefault();void importSkin(list);return}
   const data=clipboard.current
   const plain=e.clipboardData?.getData('text/plain')
   if(!data||(plain&&plain!==data.token))return
   e.preventDefault()
   const position:Vec=[data.entry.position[0]+.68,data.entry.position[1],data.entry.position[2]]
   if(data.kind==='item'){
    const next={...structuredClone(data.entry),id:uid(),name:data.entry.name+' Kopie',position,styleOwner:undefined}
    change(p=>({...p,sceneItems:[...(p.sceneItems??[]),next]}));pickSceneItem(next.id)
   }else{
    const next={...structuredClone(data.entry),id:uid(),name:data.entry.name+' Kopie',position}
    change(p=>({...p,actors:[...p.actors,next]}));setSceneItemId('');select(next.id)
   }
   inform(text("In Szene eingefügt","Pasted into the scene"))
  }
  const copy=(e:ClipboardEvent)=>{
   if(document.querySelector('dialog[open]'))return
   if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]')||window.getSelection()?.toString())return
   if(!sceneItem&&!actor)return
   const token='RealTM · '+(sceneItem?.name??actor?.name)+' · '+uid()
   clipboard.current=sceneItem?{token,kind:'item',entry:structuredClone(sceneItem)}:{token,kind:'actor',entry:structuredClone(actor!)}
   e.clipboardData?.setData('text/plain',token)
   e.preventDefault()
   inform(text("Szenenauswahl kopiert","Scene selection copied"))
  }
  window.addEventListener('keydown',shortcuts);window.addEventListener('paste',paste);window.addEventListener('copy',copy)
  return ()=>{window.removeEventListener('keydown',shortcuts);window.removeEventListener('paste',paste);window.removeEventListener('copy',copy)}
 },[keys,undo,redo,navigation,sceneItem,actor,panel,equipmentTab,equipped,cameraMode])
 function addActor(){
  const next=makeActor('Charakter '+(project.actors.length+1),[project.actors.length*1.05,0,0]);next.rig='classic'
  change(p=>({...p,actors:[...p.actors,next]}));setSceneItemId('');select(next.id);setPanel('Pose')
 }
 function duplicate(){
  if(!actor)return
  const next={...structuredClone(actor),id:uid(),name:actor.name+' Kopie',position:[actor.position[0]+1.05,actor.position[1],actor.position[2]] as Vec}
  change(p=>({...p,actors:[...p.actors,next]}));setSceneItemId('');select(next.id)
 }
 function setPreset(p:LibraryPose){
  if(!actor)return
  const equip=autoEquip&&!p.id?presetItem(p.name,items?.items??[]):undefined
  updateActor(actor.id,a=>{
   const manual=a.attachments.filter(item=>!item.preset)
   const attachments=autoEquip?(equip&&!manual.some(item=>item.bone===equip.bone)?[equip,...manual]:manual):a.attachments
   return {...a,pose:structuredClone(p.pose),attachments}
  })
  setActivePose(p.id??p.name)
 }
 function setThumbnailStyle(){
  if(!actor)return
  const next=applyThumbnailStyle(thumbnailStyle,actor,look,items?.items??[],items?.armor??[],styleBackground,Boolean(items?.glint))
  change(p=>({...p,camera:next.camera,lights:next.lights,look:next.look,actors:p.actors.map(value=>value.id===actor.id?next.actor:value),
   sceneItems:[...(p.sceneItems??[]).filter(item=>item.styleOwner!==actor.id),...next.props]}))
  setNavigation('fixed');setCameraName(thumbnailStyle.name);setLightName('');setActivePose(thumbnailStyle.pose)
  inform(thumbnailStyle.name+' angewendet')
 }
 function addItem(item:Attachment,id=actor?.id){
  if(!id)return
  updateActor(id,a=>({...a,attachments:[...a.attachments,item]}))
  setSelectedItem(item.id)
  setEquipmentTab('items')
 }
 function addSceneItem(source:Attachment){
  const next=freeItem(source,[1.15+sceneItems.length*.65,.85,0])
  change(p=>({...p,sceneItems:[...(p.sceneItems??[]),next]}))
  pickSceneItem(next.id)
 }
 function editItem(values:Partial<Attachment>){
  if(!actor||!equipped)return
  updateActor(actor.id,a=>({...a,attachments:a.attachments.map(item=>item.id===equipped.id?{...item,...values,preset:false}:item)}))
 }
 async function importItem(file?:File){
  const id=actor?.id
  const destination=itemDestination.current
  if(!file||destination==='actor'&&!id)return
  try{
   const sig=new Uint8Array(await file.slice(0,8).arrayBuffer())
   if(sig.join(',')!=='137,80,78,71,13,10,26,10')throw new Error(text("Das Item muss als PNG vorliegen.","The item must be a PNG."))
   const decoded=await createImageBitmap(file)
   decoded.close()
   const name=file.name.replace(/\.png$/i,'')||'Eigenes Item'
   const custom=attachment(name,'custom','handR',await readFile(file))
   if(destination==='scene')addSceneItem(custom)
   else addItem(custom,id)
  }catch(e){setProblem('Item · '+message(e))}
 }
 async function exportImage(asset=false){
  const renderer=engine.current
  if(!renderer||busy)return
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1){setProblem(text("Bitte ganze positive Pixelmaße eingeben.","Enter positive whole pixel dimensions."));return}
  setBusy(true);setProblem('')
  try{
   await new Promise(requestAnimationFrame)
   const look=asset?{...outputLook,background:'transparent' as const}:outputLook
   const png=await renderer.capture(width,height,look,supersampling)
   saveBlob(png,(project.name.trim()||'render')+(asset?'-asset':'')+'.png')
   setExportOpen(false)
   inform(asset?text("Asset-PNG mit transparentem Hintergrund exportiert","Asset PNG with a transparent background exported"):text("PNG exportiert","PNG exported"))
  }catch(e){setProblem(message(e))}
  finally{setBusy(false)}
 }
 async function openProjectFile(file:File,binding?:ProjectFileHandle){
  try{
   const data=await decodeProject(file)
   load(data)
   if(binding&&file.name.toLowerCase().endsWith('.rrender'))disk.bind(binding)
   else disk.clear()
   setActivePose('');setCameraName('');setLightName('');inform(text("Projekt geöffnet","Project opened"))
  }catch(e){setProblem(message(e))}
 }
 async function openProjectDialog(){
  const chooser=(window as Window&{showOpenFilePicker?:OpenPicker}).showOpenFilePicker
  if(chooser){
   try{
    const [handle]=await chooser.call(window,{types:getProjectFileTypes(prefs.language),multiple:false})
    if(handle)await openProjectFile(await handle.getFile(),handle)
    return
   }catch(error){if(error instanceof DOMException&&error.name==='AbortError')return}
  }
  projectInput.current?.click()
 }
 function onDrop(e:DragEvent){
  e.preventDefault();setDragging(false)
  void importSkin(Array.from(e.dataTransfer.files))
 }
 const radius=(outputLook.edgeMode==='stroke'?outputLook.outline:0)*viewHeight/1080
 const background=look.background==='color'?look.a:look.background==='gradient'?'linear-gradient(135deg,'+look.a+','+look.b+')':undefined
 const exportView=renderView&&cameraMode==='export'
 const activeCamera=cameraMode==='free'?freeView??project.camera:project.camera
 return <main className="workbench" data-theme={prefs.theme} data-mode={prefs.mode}>
  {thumb&&<ThumbnailEditor scene={thumb} design={project.thumbnail} language={prefs.language} bastiMode={prefs.bastiMode} onSaveProject={(thumbnail,saveAs)=>{
   change(p=>({...p,thumbnail}))
   void disk.save(useStudio.getState().project,false,saveAs)
  }}
   capture={()=>engine.current!.capture(1920,1080,{...outputLook,background:'transparent'},supersampling)}
   close={()=>setThumb(null)} save={thumbnail=>{change(p=>({...p,thumbnail}));setThumb(null)}} download={blob=>saveBlob(blob,project.name+'-Thumbnail.png')}/>}
  {settings&&<Preferences {...controls} close={()=>setSettings(false)}/>}
  <input type="file" accept=".png,image/png" aria-label={text("Skin-PNG","Skin PNG")} multiple hidden ref={skinInput} onChange={e=>{void importSkin(Array.from(e.target.files??[]));e.target.value=''}}/>
  <input type="file" accept=".png,image/png" aria-label={text("Eigenes PNG-Item","Custom PNG item")} hidden ref={itemInput} onChange={e=>{void importItem(e.target.files?.[0]);e.target.value=''}}/>
  <input type="file" accept=".rrender,.json,application/json" aria-label={text("Projektdatei","Project file")} hidden ref={projectInput} onChange={e=>{
   const file=e.target.files?.[0];e.target.value='';if(file)void openProjectFile(file)
  }}/>
  <header className="top">
   <div className="brand"><div className="brand-icon"><Aperture size={23}/></div><div><strong>RealTM</strong><span> Render Studio</span></div></div>
   <div className="filezone">
    <input aria-label={text('Projektname','Project name')} value={project.name} onChange={e=>{const name=e.target.value;change(p=>({...p,name}))}}/>
    <IconButton title={text('Projektmenü','Project menu')} active={filesOpen} onClick={()=>{setFilesOpen(!filesOpen);setExportOpen(false)}}><ChevronDown size={14}/></IconButton>
    {filesOpen&&<div className="popover file-pop">
     <button onClick={()=>{disk.clear();load(fresh());setActivePose('Classic Hero');setCameraName(cameras[0].name);setLightName(lighting[0].name);setFilesOpen(false)}}><Plus size={16}/> {text('Neues Projekt','New project')}</button>
     <button onClick={()=>{setFilesOpen(false);void openProjectDialog()}}><FolderOpen size={16}/> {text('Projekt öffnen','Open project')}</button>
     <button onClick={()=>{setFilesOpen(false);void disk.save(project)}}><Save size={16}/> {text('Speichern','Save')} <kbd>{text('Strg+S','Ctrl+S')}</kbd></button>
     <button onClick={()=>{setFilesOpen(false);void disk.save(project,false,true)}}><Save size={16}/> {text('Speichern unter','Save as')}</button>
     <button onClick={()=>{try{saveBlob(encodeProject(project),projectFilename(project.name,prefs.language));setFilesOpen(false);inform(text('Projektdatei heruntergeladen','Project downloaded'))}catch(e){setProblem(message(e))}}}><Download size={16}/> {text('Projektdatei herunterladen','Download project file')}</button>
    </div>}
   </div>
   <div className="top-tools">
    <ModeSwitch {...controls}/>
    <IconButton title={text('Projekt speichern (Strg+S)','Save project (Ctrl+S)')} onClick={()=>void disk.save(project)}><Save size={16}/></IconButton>
    <IconButton title={text('Einstellungen','Settings')} onClick={()=>{setExportOpen(false);setFilesOpen(false);setSettings(true)}}><Settings size={17}/></IconButton><span className="save-state" title={disk.filename?disk.filename+' · '+disk.diskStatus:undefined}><i/>{saveStatus==='Lokal gespeichert'&&savedRevision.current===project?text('Lokal gespeichert','Saved locally'):saveStatus==='Speicherfehler'?text('Speicherfehler','Save failed'):text('Wird gespeichert …','Saving …')}</span>
    <div className="history"><IconButton title={text("Rückgängig","Undo")} onClick={undo} disabled={!past.length}><Undo2 size={17}/></IconButton><IconButton title={text("Wiederholen","Redo")} onClick={redo} disabled={!future.length}><Redo2 size={17}/></IconButton></div>
    <button className="primary" onClick={()=>{setExportOpen(!exportOpen);setFilesOpen(false)}} aria-expanded={exportOpen}><Download size={17}/> {text('PNG exportieren','Export PNG')} <ChevronDown size={14}/></button>
    {exportOpen&&<section className="popover export-pop" aria-label={text("PNG-Einstellungen","PNG settings")}>
     <header><h2>{text('PNG exportieren','Export PNG')}</h2><IconButton title={text('Export schließen','Close export')} onClick={()=>setExportOpen(false)}><X size={16}/></IconButton></header>
     <div className="export-settings">
      <h3>{text("Render-Einstellungen","Render settings")}</h3>
      <label className="field">Format<select aria-label={text("Exportformat","Export format")} value={width+'×'+height} onChange={e=>{const [w,h]=e.target.value.split('×').map(Number);setWidth(w);setHeight(h)}}>
       <option value={width+'×'+height} hidden>{width} × {height}</option><option value="1280×720">YouTube · 1280 × 720</option><option value="1920×1080">Full HD · 1920 × 1080</option><option value="3840×2160">4K · 3840 × 2160</option><option value="1080×1080">{text("Quadrat · 1080 × 1080","Square · 1080 × 1080")}</option><option value="1080×1920">{text("Hochformat · 1080 × 1920","Portrait · 1080 × 1920")}</option>
      </select></label>
      <div className="paired"><label className="field">{text("Breite","Width")}<NumberBox value={width} min={1} label={text("Exportbreite","Export width")} onChange={setWidth}/></label><label className="field">{text("Höhe","Height")}<NumberBox value={height} min={1} label={text("Exporthöhe","Export height")} onChange={setHeight}/></label></div>
      <div className="export-meta"><span className="checker sample"/>{look.background==='transparent'?text("Transparenter Hintergrund","Transparent background"):text("Hintergrund wird mit exportiert","Background will be included")}</div>
      <label className="field">{text("Kantenglättung","Antialiasing")}<select aria-label={text("Kantenglättung","Antialiasing")} value={supersampling} onChange={e=>setSupersampling(e.target.value==='1'?1:2)}><option value={2}>{text("Hoch · 2× Supersampling","High · 2× supersampling")}</option><option value={1}>{text("Schnell · WebGL","Fast · WebGL")}</option></select></label>
      <p className="export-note"><CameraIcon size={13}/>{cameraMode==='free'?text("Export nutzt die Export-Kamera.","Exports use the export camera."):text("Aktive Kamera: Export-Kamera","Active camera: export camera")}</p>
     </div>
     <div className="export-actions">
      <button className="primary wide" disabled={busy} onClick={()=>void exportImage()}><Download size={17}/>{busy?text('PNG wird berechnet …','Rendering PNG …'):text('PNG herunterladen','Download PNG')}</button>
      <button className="secondary wide" disabled={busy} onClick={()=>void exportImage(true)}><ImagePlus size={17}/>{busy?text('PNG wird berechnet …','Rendering PNG …'):text('Asset-PNG · transparent','Asset PNG · transparent')}</button>
      <p className="export-note">{text("Das Asset-PNG enthält Figur und Items ohne Hintergrund.","The asset PNG contains characters and items without a background.")}</p>
     </div>
    </section>}
   </div>
  </header>
  <div className="workspace">
   <aside className="left pane">
    <header className="pane-title"><Layers3 size={16}/><h2>{text('Szene','Scene')}</h2><IconButton title={text('Charakter hinzufügen','Add character')} onClick={addActor}><Plus size={18}/></IconButton></header>
    <div className="actor-list">
     {project.actors.map(a=><div key={a.id} className={'actor-row'+(a.id===actorId&&!sceneItem?' selected':'')}>
      <button className="actor-button" onClick={()=>{setSceneItemId('');select(a.id);setActivePose('')}}><span className="actor-icon"><UserRound size={15}/></span><span>{a.name}</span></button>
      <IconButton title={a.visible?text("Ausblenden","Hide"):text("Einblenden","Show")} onClick={()=>updateActor(a.id,current=>({...current,visible:!current.visible}))}>{a.visible?<Eye size={14}/>:<EyeOff size={14}/>}</IconButton>
     </div>)}
     {sceneItems.map(item=><div key={item.id} className={'actor-row'+(item.id===sceneItem?.id?' selected':'')}>
      <button className="actor-button" onClick={()=>pickSceneItem(item.id)}><span className="actor-icon"><Box size={15}/></span><span>{item.name}</span></button>
      <IconButton title={item.visible?text("Szenenitem ausblenden","Hide scene item"):text("Szenenitem einblenden","Show scene item")} onClick={()=>updateSceneItem(item.id,{visible:!item.visible})}>{item.visible?<Eye size={14}/>:<EyeOff size={14}/>}</IconButton>
     </div>)}
     {project.actors.length===0&&<div className="empty">{text("Füge einen Charakter hinzu.","Add a character to get started.")}</div>}
    </div>
    {actor&&<>
     <div className="row-actions"><button onClick={duplicate}><Copy size={14}/> {text("Duplizieren","Duplicate")}</button><IconButton title={text("Charakter löschen","Delete character")} onClick={()=>change(p=>({...p,actors:p.actors.filter(a=>a.id!==actor.id)}))}><Trash2 size={15}/></IconButton></div>
     <section className="skin-panel">
      <h3>Skin</h3>
      <div className="skin-current"><span className="skin-head" style={{backgroundImage:'url('+JSON.stringify(skinPreview)+')'}}/><div><strong>{actor.name}</strong><span>{actor.skin?text("Eigener Skin","Custom skin"):text("Aster · Studio-Skin","Aster · Studio skin")}</span></div></div>
      <form className="username-form" onSubmit={e=>{e.preventDefault();void lookupUsername()}}>
       <label className="field">{text("Minecraft-Username","Minecraft username")}<input type="text" aria-label={text("Minecraft-Username","Minecraft username")} placeholder={text("z. B. Notch","e.g. Notch")} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={16} value={username} onChange={e=>setUsername(e.target.value)}/></label>
       <button className="primary wide" type="submit" disabled={lookingUp||!username.trim()}><Download size={15}/>{lookingUp?text("Skin wird geladen …","Loading skin …"):text("Skin laden","Load skin")}</button>
      </form>
      {skinHistory.length>0&&<label className="field">{text("Zuletzt geladene Skins","Recently loaded skins")}<select aria-label={text("Zuletzt geladene Skins","Recently loaded skins")} value="" disabled={lookingUp} onChange={e=>{
       const name=e.target.value
       if(name){setUsername(name);void lookupUsername(name)}
      }}><option value="">{text("Skin wiederverwenden","Reuse skin")}</option>{skinHistory.map(name=><option key={name}>{name}</option>)}</select></label>}
      <div className="skin-actions"><button className="quiet" onClick={skinAction}><Upload size={14}/> {text("PNG importieren","Import PNG")}</button>{actor.skin&&<IconButton title={text("Aktuellen Skin als PNG speichern","Save current skin as PNG")} onClick={()=>{try{saveSkin(actor.skin!,actor.name)}catch(e){setProblem(message(e))}}}><Download size={15}/></IconButton>}</div>
      {prefs.bastiMode&&<button className="secondary wide" disabled={lookingUp||!actor} onClick={()=>{setUsername('BastiGHG');void lookupUsername('BastiGHG')}}><Download size={14}/> {text("BastiGHG Skin laden","Load BastiGHG skin")}</button>}
      <label className="field">{text("Modell","Model")}<select value={actor.model} onChange={e=>updateActor(actor.id,a=>({...a,model:e.target.value as 'classic'|'slim'}))}><option value="classic">Steve · Classic</option><option value="slim">Alex · Slim</option></select></label>
      <label className="toggle"><input type="checkbox" checked={actor.overlay} onChange={e=>updateActor(actor.id,a=>({...a,overlay:e.target.checked}))}/> {text("Außenlayer anzeigen","Show outer skin layers")}</label>
     </section>
     <section className="skin-panel"><h3>Item</h3>
      <select aria-label={text("Gehaltenes Item","Held item")} value={actor.attachments[0]?.kind??''} onChange={e=>{
       const kind=e.target.value
       updateActor(actor.id,a=>({...a,attachments:kind?[attachment(kind,kind,a.attachments[0]?.bone),...a.attachments.slice(1)]:a.attachments.slice(1)}))
      }}><option value="">{text("Kein Item","No item")}</option>{actor.attachments[0]?.kind==='custom'&&<option value="custom" disabled>{actor.attachments[0].name}</option>}{items?.items.map(kind=><option key={kind} value={kind}>{itemName(kind)}</option>)}</select>
      {actor.attachments.length>0&&<label className="field">Hand<select aria-label="Hand" value={actor.attachments[0].bone} onChange={e=>{const bone=e.target.value as Bone;updateActor(actor.id,a=>({...a,attachments:a.attachments.map((item,index)=>index?item:{...item,bone,preset:false})}))}}><option value="handR">{text("Rechts","Right")}</option><option value="handL">{text("Links","Left")}</option>{!['handR','handL'].includes(actor.attachments[0].bone)&&<option value={actor.attachments[0].bone}>{boneLabel(actor.attachments[0].bone)}</option>}</select></label>}
      <button className="secondary wide" aria-label={text("Rüstung öffnen","Open armor")} onClick={()=>{setSceneItemId('');setEquipmentTab('gear');setPanel('Items')}}><SlidersHorizontal size={14}/> {text("Rüstung & Elytra","Armor & Elytra")}</button>
      <label className="toggle"><input type="checkbox" checked={autoEquip} onChange={e=>update({autoEquip:e.target.checked})}/> {text("Passend zur Pose ausrüsten","Equip items to match pose")}</label>
      <p className="asset-source">{items?.version?'Minecraft Java '+items.version:items?text("Keine lokale Minecraft-Installation gefunden.","No local Minecraft installation found."):text("Minecraft-Items werden gesucht …","Looking for Minecraft items …")}</p>
     </section>
    </>}
    <div className="left-foot"><Box size={14}/> {text("Lokal · Offline","Local · Offline")}</div>
   </aside>
   <section className="center">
    <div className="viewport" onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setDragging(true)}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDragging(false)}} onDrop={onDrop}>
     <div className="stage-head"><div className="view-switch" role="group" aria-label={text("Vorschaumodus","Preview mode")}>
      <button aria-pressed={!renderView} onClick={()=>{setRenderView(false);setRenderUrl('')}}><Box size={14}/> {text('Live-Ansicht','Live view')}</button>
      <button aria-pressed={renderView} onClick={()=>{setCameraMode('export');setRenderView(true)}}><Aperture size={14}/> {text('Render-Modus','Render view')}</button>
      {prefs.beta&&<button disabled={!ready||busy} onClick={openThumbnail}><Layers3 size={14}/> {text('Thumbnail-Modus','Thumbnail editor')}</button>}
     </div>
      <div className="cam-switch" role="group" aria-label={text("Kameras","Cameras")}>
       <button aria-pressed={cameraMode==='export'} title={text("Export-Kamera · Num 0 wechselt","Export camera · Num 0 switches")} onClick={()=>switchCamera('export')}><CameraIcon size={12}/>{text('Export-Cam','Export cam')}</button>
       <button aria-pressed={cameraMode==='free'} title={text("Freie Ansicht · Num 0 wechselt","Free view · Num 0 switches")} onClick={()=>switchCamera('free')}><Move size={12}/>{text('Freie Cam','Free cam')}</button>
       {cameraMode==='free'&&<button className="adopt" title={text("Freie Ansicht als Export-Kamera übernehmen (Umschalt+Num 0)","Use free view as export camera (Shift+Num 0)")} aria-label={text("Ansicht als Export-Kamera übernehmen","Use view as export camera")} onClick={adoptView}><Check size={13}/></button>}
      </div>
      <span className="view-camera"><CameraIcon size={14}/>{cameraMode==='free'?text("Freie Ansicht","Free view"):cameraName||text("Export-Kamera","Export camera")}</span></div>
     <div className="stage">
      <div className={'artboard'+(!background?' checker':'')+(exportView?' render-view':'')+(exportView&&(navBusy||rendering||navigation==='fly')?' navigating':'')} style={{background,'--ratio':Math.max(width,1)/Math.max(height,1)} as CSSProperties} ref={host}
       onPointerDown={beginNav} onPointerUp={endNav} onPointerCancel={endNav} onWheel={wheelNav}>
       <svg className="filter-def" aria-hidden="true"><defs><filter id="silhouette" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={radius} result="dilate"/>
        <feFlood floodColor={look.outlineColor} result="outlineColor"/>
        <feComposite in="outlineColor" in2="dilate" operator="in" result="outline"/>
        <feGaussianBlur in={radius>0?'dilate':'SourceAlpha'} stdDeviation={8*viewHeight/1080} result="shadowBlur"/>
        <feOffset in="shadowBlur" dx={8*viewHeight/1080} dy={14*viewHeight/1080} result="shadowAlpha"/>
        <feFlood floodColor="#0c0813" floodOpacity={outputLook.shadow/100} result="shadowColor"/>
        <feComposite in="shadowColor" in2="shadowAlpha" operator="in" result="shadow"/>
        <feMerge><feMergeNode in="shadow"/>{radius>0&&<feMergeNode in="outline"/>}<feMergeNode in="SourceGraphic"/></feMerge>
       </filter></defs></svg>
       {exportView&&renderUrl&&navigation!=='fly'&&<img className="render-preview" src={renderUrl} alt={text("Gerenderte PNG-Vorschau","Rendered PNG preview")}/>}
       {exportView&&rendering&&<span className="render-progress" role="status">{text("Vorschau wird gerendert …","Rendering preview …")}</span>}
       {guides&&!renderView&&<div className="guides" aria-hidden="true"/>}
       {!renderView&&<LiveViewOrientation language={prefs.language} camera={activeCamera} disabled={navigation==='fly'} onSelect={(camera,name)=>{
        engine.current?.setViewCamera(camera);if(cameraMode==='export')setCameraName(name)
       }}/>}
      </div>
     </div>
     <div className="stage-bottom">
      <div className="viewport-tools">
       <div className="transform-tools" role="group" aria-label={text("Transformationswerkzeuge","Transform tools")}>{toolButtons.map(([id,label,Icon])=><IconButton key={id} title={label+' ('+keys[id]+')'} active={tool===id} onClick={()=>editWith(id)}><Icon size={16}/></IconButton>)}</div>
       <IconButton title={'Charaktere einpassen ('+keys.frame+')'} disabled={navigation==='fly'} onClick={()=>engine.current?.frameActors()}><Focus size={17}/></IconButton>
       <IconButton title={text("Bodengitter","Ground grid")} active={grid} onClick={()=>setGrid(!grid)}><Grid2X2 size={17}/></IconButton>
       <IconButton title={text("Drittelraster","Rule-of-thirds grid")} active={guides} onClick={()=>setGuides(!guides)}><Maximize size={16}/></IconButton>
      </div>
      {prefs.hints&&<div className="hint">{navigation==='fly'?<>{text("WASD · Fliegen","WASD · Fly")} <i/> {text("Q/E · Höhe","Q/E · Elevation")} <i/> {text("Rechts ziehen · Blick","Right drag · Look")}</>:navigation==='fixed'?<>{text("Kamera gesperrt","Camera locked")} <i/> {text("Werkzeuge bearbeiten die Szene","Tools edit the scene")}</>:<>{text("Mittlere Maustaste · Drehen","Middle button · Orbit")} <i/> {text("Umschalt · Verschieben","Shift · Pan")} <i/> {text("Rad · Zoom","Wheel · Zoom")} <i/> {text("1/3/7 · Ansicht","1/3/7 · View")}</>}</div>}
      <span className="view-ratio">{width} × {height}</span>
     </div>
     {dragging&&<div className="drop"><ImagePlus size={36}/> {text("PNG-Skin hier ablegen","Drop a PNG skin here")}</div>}
    </div>
    <PoseLibrary language={prefs.language} current={sceneItem?undefined:actor?.pose} active={activePose} choose={setPreset} notify= {inform} fail={setProblem}/>
   </section>
   <aside className="right pane">
    <nav className="tabs" aria-label={text("Eigenschaften","Properties")}>{(['Pose','Kamera','Look','Items'] as const).map(item=><button aria-pressed={panel===item} className={panel===item?'current':''} onClick={()=>setPanel(item)} key={item}>{item==='Pose'?<UserRound size={15}/>:item==='Kamera'?<CameraIcon size={15}/>:item==='Items'?<Swords size={15}/>:<SlidersHorizontal size={15}/>} {item}</button>)}</nav>
    {!pro&&prefs.hints&&<div className="basic-guide">
     <p>{{Look:'Skin links laden, Preset wählen und im Render-Modus prüfen.',Kamera:'Wähle eine Perspektive. Mit der fixierten Kamera bleibt dein Ausschnitt erhalten.',Pose:'Wähle unten eine Pose oder klicke direkt auf ein Gelenk der Figur.',Items:'Ausrüstung folgt der Figur. Freie Gegenstände verschiebst du direkt in der Szene.'}[panel]}</p>
     <button onClick={()=>update({mode:'Pro'})}>{text("Alle Regler in Pro anzeigen","Show all controls in Pro")}</button>
    </div>}
    {panel==='Items'&&<div className="inspector">
     <div className="section-lead"><div className="accent-square"><Swords size={18}/></div><div><h2>{text("Ausrüstung","Equipment")}</h2><p>{sceneItem?.name??actor?.name??text("Kein Charakter ausgewählt","No character selected")}</p></div></div>
     <div className="equipment-tabs"><button className={equipmentTab==='gear'?'current':''} aria-pressed={equipmentTab==='gear'} onClick={()=>{setSceneItemId('');setEquipmentTab('gear')}}>{text("Rüstung & Elytra","Armor & Elytra")}</button><button className={equipmentTab==='items'?'current':''} aria-pressed={equipmentTab==='items'} onClick={()=>setEquipmentTab('items')}>{text("Gegenstände","Items")}</button></div>
     {equipmentTab==='items'&&<>
      <section><h3>{text("Items hinzufügen","Add items")}</h3>
       <label className="search"><Search size={15}/><input aria-label={text("Minecraft-Items suchen","Search Minecraft items")} placeholder={text("Items suchen","Search items")} value={itemSearch} onChange={e=>{setItemSearch(e.target.value);setNewItem('')}}/></label>
       <select aria-label={text("Item auswählen","Choose item")} value={newItem} onChange={e=>setNewItem(e.target.value)}><option value="">{text("Minecraft-Item wählen","Choose a Minecraft item")}</option>{matchingItems.map(kind=><option key={kind} value={kind}>{itemName(kind)}</option>)}</select>
       <div className="paired">
        <button className="secondary" disabled={!newItem||!actor} onClick={()=>{setSceneItemId('');addItem(attachment(newItem))}}>{text("An Figur","Attach to character")}</button>
        <button className="secondary" disabled={!newItem} onClick={()=>addSceneItem(attachment(newItem))}>{text("In Szene","Add to scene")}</button>
       </div>
       <div className="paired">
        <button className="secondary" disabled={!actor} onClick={()=>{setSceneItemId('');itemDestination.current='actor';itemInput.current?.click()}}>{text("PNG an Figur","Attach PNG")}</button>
        <button className="secondary" onClick={()=>{itemDestination.current='scene';itemInput.current?.click()}}>{text("PNG in Szene","Add PNG to scene")}</button>
       </div>
      </section>
      {sceneItem&&<section><div className="section-heading"><h3>{text("Freies Szenenobjekt","Scene object")}</h3><IconButton title={text("Szenenitem entfernen","Remove scene item")} onClick={()=>{change(p=>({...p,sceneItems:(p.sceneItems??[]).filter(item=>item.id!==sceneItem.id)}));setSceneItemId('')}}><Trash2 size={15}/></IconButton></div>
       <label className="field">Name<input aria-label={text("Szenenitem-Name","Scene item name")} value={sceneItem.name} onChange={e=>updateSceneItem(sceneItem.id,{name:e.target.value})}/></label>
       <div className="field">Position<Vector label={text("Szenenitem-Position","Scene item position")} value={sceneItem.position} step={.05} onChange={position=>updateSceneItem(sceneItem.id,{position})}/></div>
       <div className="field">{text("Drehung","Rotation")}<Vector label={text("Szenenitem-Drehung","Scene item rotation")} value={sceneItem.rotation} onChange={rotation=>updateSceneItem(sceneItem.id,{rotation})}/></div>
       {pro&&<div className="field">{text("Achsen-Skalierung","Scale by axis")}<Vector label={text("Szenenitem-Skalierung","Scene item scale by axis")} value={sceneItem.stretch??[1,1,1]} step={.1} min={.01} onChange={stretch=>updateSceneItem(sceneItem.id,{stretch})}/></div>}
       <label className="field">{text("Größe","Size")}<NumberBox label={text("Szenenitem-Größe","Scene item size")} value={sceneItem.scale} min={.01} step={.1} onChange={scale=>updateSceneItem(sceneItem.id,{scale})}/></label>
       {pro&&<label className="color-row">{text("Tönung","Tint")}<input aria-label={text("Szenenitem-Tönung","Scene item tint")} type="color" value={sceneItem.color||'#ffffff'} onChange={e=>updateSceneItem(sceneItem.id,{color:e.target.value})}/></label>}
       <label className="toggle"><input type="checkbox" checked={sceneItem.emissive??false} onChange={e=>updateSceneItem(sceneItem.id,{emissive:e.target.checked})}/> {text("Eigenleuchten","Emission")}</label>
      </section>}
      {!sceneItem&&actor&&equipped&&<section><div className="section-heading"><h3>{text("Item bearbeiten","Edit item")}</h3><IconButton title={text("Item entfernen","Remove item")} onClick={()=>updateActor(actor.id,a=>({...a,attachments:a.attachments.filter(item=>item.id!==equipped.id)}))}><Trash2 size={15}/></IconButton></div>
       <label className="field">Item<select aria-label={text("Ausgerüstete Items","Equipped items")} value={equipped.id} onChange={e=>setSelectedItem(e.target.value)}>{actor.attachments.map(item=><option key={item.id} value={item.id}>{itemName(item.name)}</option>)}</select></label>
       <label className="field">{text("Befestigung","Attachment")}<select aria-label={text("Item-Befestigung","Item attachment")} value={equipped.bone} onChange={e=>editItem({bone:e.target.value as Bone})}>{mountBones.map(b=><option key={b} value={b}>{boneLabel(b)}</option>)}</select></label>
       <div className="field">{text("Griff-Position","Grip position")}<Vector label={text("Item-Position","Item position")} value={equipped.position} step={.025} onChange={position=>editItem({position})}/></div>
       <div className="field">{text("Griff-Drehung","Grip rotation")}<Vector label={text("Item-Drehung","Item rotation")} value={equipped.rotation} onChange={rotation=>editItem({rotation})}/></div>
       <label className="field">{text("Größe","Size")}<NumberBox label={text("Item-Größe","Item size")} value={equipped.scale} min={.01} step={.1} onChange={scale=>editItem({scale})}/></label>
       {pro&&<label className="color-row">{text("Tönung","Tint")}<input aria-label={text("Item-Tönung","Item tint")} type="color" value={equipped.color||'#ffffff'} onChange={e=>editItem({color:e.target.value})}/></label>}
       <label className="toggle"><input type="checkbox" checked={equipped.emissive??false} onChange={e=>editItem({emissive:e.target.checked})}/> {text("Eigenleuchten","Emission")}</label>
       <label className="toggle"><input type="checkbox" checked={equipped.visible} onChange={e=>editItem({visible:e.target.checked})}/> {text("Item sichtbar","Show item")}</label>
       <button className="secondary wide" onClick={()=>addSceneItem(equipped)}><Plus size={14}/> {text("Als Szenenitem kopieren","Copy as scene item")}</button>
      </section>}
     </>}
     {equipmentTab==='gear'&&actor&&<section><h3>{text("Rüstung","Armor")}</h3>
      <label className="field">{text("Komplettes Set","Full set")}<select aria-label={text("Rüstungsset","Armor set")} value={armorSlots.every(slot=>actor.armor?.[slot]===actor.armor?.head)?actor.armor?.head??'none':'custom'} onChange={e=>{
       const value=e.target.value
       updateActor(actor.id,a=>({...a,armor:value==='none'?{}:Object.fromEntries(armorSlots.map(slot=>[slot,value as ArmorMaterial]))}))
      }}><option value="custom" disabled>{text("Einzelteile","Individual pieces")}</option><option value="none">{text("Ohne Rüstung","No armor")}</option>{(items?.armor??[]).map(material=><option key={material} value={material}>{text(armorLabels[material],englishArmorMaterials[material])}</option>)}</select></label>
      {armorSlots.map(slot=><label key={slot} className="field">{text(armorNames[slot],englishArmorNames[slot])}<select aria-label={text(armorNames[slot],englishArmorNames[slot])} value={actor.armor?.[slot]??''} disabled={slot==='chest'&&Boolean(actor.elytra)} onChange={e=>{
       const material=e.target.value as ArmorMaterial|''
       updateActor(actor.id,a=>({...a,armor:{...a.armor,[slot]:material||undefined}}))
      }}><option value="">{text("Keine","None")}</option>{(items?.armor??[]).map(material=><option key={material} value={material}>{text(armorLabels[material],englishArmorMaterials[material])}</option>)}</select></label>)}
      <label className="toggle"><input type="checkbox" checked={actor.enchantArmor??false} disabled={!items?.glint} onChange={e=>updateActor(actor.id,a=>({...a,enchantArmor:e.target.checked}))}/> Rüstung verzaubern</label>
      {actor.enchantArmor&&<Range label={text("Verzauberungsglanz","Enchantment glint")} max={100} unit=" %" value={actor.enchantStrength??defaultEnchantStrength} onChange={enchantStrength=>updateActor(actor.id,a=>({...a,enchantStrength}))}/>}
      <label className="field">Elytra<select aria-label="Elytra" value={actor.elytra??''} disabled={!items?.elytra} onChange={e=>updateActor(actor.id,a=>({...a,elytra:(e.target.value||undefined) as typeof actor.elytra}))}><option value="">{text("Keine Elytra","No Elytra")}</option><option value="folded">{text("Eingeklappt","Folded")}</option><option value="spread">{text("Ausgebreitet","Unfolded")}</option></select></label>
      {actor.elytra&&<p className="asset-source">{text("Elytra belegt den Brustslot.","Elytra uses the chest slot.")}</p>}
      {items&&!items.armor?.length&&<p className="asset-source">{text("Keine Rüstungstexturen in der lokalen Minecraft-Installation gefunden.","No armor textures found in the local Minecraft installation.")}</p>}
     </section>}
    </div>}
    {panel==='Look'&&<div className="inspector">
     <div className="section-lead"><div className="accent-square"><Sparkles size={18}/></div><div><h2>{text("Thumbnail-Look","Thumbnail look")}</h2><p>{text("Kantenlicht, Schatten und Hintergrund","Rim light, shadows and background")}</p></div></div>
     <section><h3>{text("Thumbnail-Presets","Thumbnail presets")}</h3>
      <select aria-label={text("Thumbnail-Preset","Thumbnail preset")} value={selectedStyle} onChange={e=>setSelectedStyle(e.target.value)}>
       {[...new Set(thumbnailStyles.map(style=>style.creator))].map(creator=><optgroup key={creator} label={creator}>
        {thumbnailStyles.filter(style=>style.creator===creator).map(style=><option key={style.id} value={style.id}>{style.name}</option>)}
       </optgroup>)}
      </select>
      <p className="asset-source">{thumbnailStyle.summary}</p>
      <label className="toggle"><input type="checkbox" checked={styleBackground} onChange={e=>setStyleBackground(e.target.checked)}/> {text("Preset-Hintergrund übernehmen","Use preset background")}</label>
      <button className="secondary wide" disabled={!actor} onClick={setThumbnailStyle}><Sparkles size={14}/> {text("Thumbnail-Preset anwenden","Apply thumbnail preset")}</button>
     </section>
     <section>
      <div className="section-heading"><h3>{text("Freisteller","Cutout")}</h3>{prefs.bastiMode&&<button className="quiet" onClick={()=>updateLook({postProcessing:true,edgeMode:'rim',outline:2.8,outlineColor:'#e6f6ff',shadow:36,selfShadow:64,bevel:62,exposure:1.15,bloom:36})}>{text("Basti-Look","Basti look")}</button>}<button className="quiet" onClick={()=>updateLook(defaultLook)}><RotateCcw size={13}/> {text("Standard","Default")}</button></div>
      <label className="toggle"><input type="checkbox" checked={look.postProcessing} onChange={e=>updateLook({postProcessing:e.target.checked})}/> {text("Post-Processing","Post-processing")}</label>
      {pro&&look.postProcessing&&<>
       <Range label={text("3D-Bloom","3D bloom")} value={look.bloom??24} max={100} unit=" %" onChange={bloom=>updateLook({bloom})}/>
       <Range label={text("Bloom-Schwelle","Bloom threshold")} value={look.bloomThreshold??38} max={100} unit=" %" onChange={bloomThreshold=>updateLook({bloomThreshold})}/>
      </>}
      <label className="field">{text("Kantenstil","Edge style")}<select value={look.edgeMode} onChange={e=>{
       const edgeMode=e.target.value as Look['edgeMode']
       updateLook({edgeMode,outline:edgeMode==='rim'?defaultLook.outline:9})
      }}><option value="rim">{text("Kantenlicht","Rim light")}</option><option value="stroke">{text("Durchgehende Kontur","Full outline")}</option><option value="off">{text("Ohne Kanten-Effekt","No edge effect")}</option></select></label>
      {pro&&look.edgeMode!=='off'&&<>
       <Range label={look.edgeMode==='rim'?text("Lichtkante","Rim"):text("Konturstärke","Outline width")} value={look.outline} max={look.edgeMode==='rim'?10:45} step={look.edgeMode==='rim'?.2:1} unit=" px" onChange={outline=>updateLook({outline})}/>
       <label className="color-row">{text("Kantenfarbe","Edge color")}<input aria-label={text("Kantenfarbe","Edge color")} type="color" value={look.outlineColor} onChange={e=>updateLook({outlineColor:e.target.value})}/><span>{look.outlineColor.toUpperCase()}</span></label>
      </>}
      <Range label={text("Schlagschatten","Drop shadow")} value={look.shadow} max={100} unit=" %" onChange={shadow=>updateLook({shadow})}/>
     </section>
     <section>
      <h3>{text("Hintergrund","Background")}</h3>
      <div className="background-select">{([['transparent','Transparent'],['color','Farbe'],['gradient','Verlauf']] as const).map(([id,label])=><button className={look.background===id?'current':''} aria-pressed={look.background===id} key={id} onClick={()=>updateLook({background:id})}><span className={id==='transparent'?'checker sample':'sample'} style={id==='color'?{background:look.a}:id==='gradient'?{background:'linear-gradient(135deg,'+look.a+','+look.b+')'}:undefined}/>{label}</button>)}</div>
      {look.background!=='transparent'&&<label className="color-row">{text("Farbe","Color")}<input aria-label={text("Hintergrundfarbe","Background color")} type="color" value={look.a} onChange={e=>updateLook({a:e.target.value})}/></label>}
      {look.background==='gradient'&&<label className="color-row">{text("Endfarbe","End color")}<input aria-label={text("Verlaufsfarbe","Gradient color")} type="color" value={look.b} onChange={e=>updateLook({b:e.target.value})}/></label>}
     </section>
     <section><h3><Sun size={15}/> {text("Beleuchtung","Lighting")}</h3><label className="field">{text("Licht-Preset","Lighting preset")}<select value={lightName} onChange={e=>{const next=lighting.find(l=>l.name===e.target.value);if(next){change(p=>({...p,lights:next.create()}));setLightName(next.name)}}}><option value="" disabled>{text("Eigene Beleuchtung","Custom lighting")}</option>{lighting.map(l=><option key={l.name}>{l.name}</option>)}</select></label>
      <Range label={text("Belichtung","Exposure")} min={.15} max={3} step={.05} value={look.exposure} onChange={exposure=>updateLook({exposure})}/>
      {pro&&<Range label={text("Schatten auf der Figur","Character shadows")} max={100} unit=" %" value={look.selfShadow} onChange={selfShadow=>updateLook({selfShadow})}/>}
      {pro&&<Range label={text("Weiche Würfelkanten","Soft block edges")} max={100} unit=" %" value={look.bevel} onChange={bevel=>updateLook({bevel})}/>}
      {pro&&rigLight&&<details className="light-rig"><summary>{text("Lichtquellen einstellen","Adjust light sources")}</summary>
       <label className="field">{text("Lichtquelle","Light source")}<select aria-label={text("Lichtquelle","Light source")} value={rigLight.id} onChange={e=>setSelectedLight(e.target.value)}>{project.lights.map((light,i)=><option key={light.id} value={light.id}>{['Hauptlicht','Fülllicht','Gegenlicht'][i]??light.name}</option>)}</select></label>
       <Range label={text("Lichtstärke","Light intensity")} min={0} max={12} step={.05} value={rigLight.power} onChange={power=>editLight(rigLight.id,{power})}/>
       <label className="color-row">{text("Lichtfarbe","Light color")}<input aria-label={text("Lichtfarbe","Light color")} type="color" value={rigLight.color} onChange={e=>editLight(rigLight.id,{color:e.target.value})}/></label>
       {rigLight.kind!=='hemisphere'&&rigLight.kind!=='ambient'&&<div className="field">{text("Lichtposition","Light position")}<Vector label={text("Lichtposition","Light position")} value={rigLight.position} step={.1} onChange={position=>editLight(rigLight.id,{position})}/></div>}
       {rigLight.kind==='directional'&&<label className="toggle"><input type="checkbox" checked={rigLight.shadow} onChange={e=>editLight(rigLight.id,{shadow:e.target.checked})}/> {text("Wirft Schatten","Casts shadows")}</label>}
      </details>}
     </section>
    </div>}
    {panel==='Pose'&&<div className="inspector">
     <div className="section-lead"><div className="accent-square"><Rotate3D size={18}/></div><div><h2>{text("Posen-Editor","Pose editor")}</h2><p>{actor?.name??text("Kein Charakter ausgewählt","No character selected")}</p></div></div>
     {actor&&<><section><h3>{text('Gelenkrotation','Joint rotation')}</h3><label className="field">{text('Körperteil','Body part')}<select aria-label={text('Körperteil','Body part')} value={bone} onChange={e=>select(actor.id,e.target.value as Bone)}>{editableBones.map(b=><option key={b} value={b}>{boneLabel(b)}</option>)}</select></label>
      <Vector label={text("Gelenkrotation","Joint rotation")} value={actor.pose[bone]??zero} onPreview={v=>engine.current?.previewBone(actor.id,bone,v)} onChange={v=>{updatePose(actor.id,bone,v);setActivePose('')}}/>
      <p className="asset-source">{text("Mitteltaste ziehen · Umschalt für feinere Schritte","Drag with middle mouse · Shift for finer steps")}</p>
      <div className="paired mini-actions"><button className="secondary" onClick={()=>{updatePose(actor.id,bone,zero);setActivePose('')}}><RotateCcw size={14}/> {text("Gelenk","Joint")}</button><button className="secondary" onClick={()=>{updateActor(actor.id,a=>({...a,pose:mirror(a.pose)}));setActivePose('')}}><FlipHorizontal size={14}/> {text("Spiegeln","Mirror")}</button></div>
      <button className="secondary wide" onClick={()=>{updateActor(actor.id,a=>({...a,pose:{}}));setActivePose('Standing')}}><RotateCcw size={14}/> {text("Gesamte Pose zurücksetzen","Reset pose")}</button></section>
      <section><h3>{text("Charakter","Character")}</h3><label className="field">Name<input aria-label={text("Charaktername","Character name")} value={actor.name} onChange={e=>updateActor(actor.id,a=>({...a,name:e.target.value}))}/></label>
       {pro&&<div className="field">Position<Vector value={actor.position} step={.1} label="Position" onChange={position=>updateActor(actor.id,a=>({...a,position}))}/></div>}
       {pro&&<div className="field">Rotation<Vector value={actor.rotation} label={text("Charakterrotation","Character rotation")} onChange={rotation=>updateActor(actor.id,a=>({...a,rotation}))}/></div>}
       <label className="field">{text("Größe","Size")}<NumberBox value={actor.scale} min={.01} step={.1} label={text("Charaktergröße","Character size")} onChange={scale=>updateActor(actor.id,a=>({...a,scale}))}/></label>
      </section></>}
    </div>}
    {panel==='Kamera'&&<div className="inspector">
     <div className="section-lead"><div className="accent-square"><CameraIcon size={18}/></div><div><h2>{text("Kamera","Camera")}</h2><p>{text("Perspektive und Bildausschnitt","Perspective and framing")}</p></div></div>
     <section><label className="field">Navigation<select aria-label={text("Kameranavigation","Camera navigation")} value={navigation} onChange={e=>{setNavigation(e.target.value as CameraNavigation);setRenderView(false);setRenderUrl('')}}><option value="orbit">{text("Umkreisen","Orbit")}</option><option value="fixed">{text("Fixierte Kamera","Locked camera")}</option><option value="fly">{text("Freie Flugkamera","Free-flight camera")}</option></select></label>
      {navigation==='fly'&&<><p className="asset-source">{text("WASD fliegen, Q/E Höhe, Rechtsziehen zum Umsehen. Umschalt beschleunigt.","WASD to fly, Q/E to change height, right-drag to look. Hold Shift to speed up.")}</p><button className="secondary wide" onClick={()=>{const s=engine.current?.flightShot();if(!s)return;if(cameraMode==='free')engine.current?.setViewCamera(s);else{useStudio.getState().setCamera(s);setCameraName('')}setNavigation('fixed')}}>{text("Flugposition übernehmen","Use flight view")}</button></>}
     </section>
     <section><h3>{text("Kameramodus","Camera mode")}</h3>
      <div className="view-buttons two" role="group" aria-label={text("Kameramodus","Camera mode")}>
       <button className="secondary" aria-pressed={cameraMode==='export'} onClick={()=>switchCamera('export')}>{text("Export-Kamera","Export camera")}</button>
       <button className="secondary" aria-pressed={cameraMode==='free'} onClick={()=>switchCamera('free')}>{text("Freie Ansicht","Free view")}</button>
      </div>
      {cameraMode==='free'&&<button className="secondary wide" disabled={navigation==='fly'} onClick={adoptView}>{text("Als Export-Kamera übernehmen","Use as export camera")}</button>}
      <p className="asset-source">{cameraMode==='free'?text("Die freie Ansicht ist unabhängig von der Export-Kamera. Num 0 wechselt, Umschalt+Num 0 übernimmt den Ausschnitt.","The free view is independent from the export camera. Num 0 switches, Shift+Num 0 adopts the framing."):text("Render-Modus und PNG-Export nutzen immer diese Kamera. Num 0 wechselt zur freien Ansicht.","Render view and PNG export always use this camera. Num 0 switches to the free view.")}</p>
     </section>
     <section><h3>{text("Ansicht","View")}</h3>
      <div className="view-buttons two" role="group" aria-label={text("Kameraansicht","Camera view")}>
       <button className="secondary" disabled={navigation==='fly'} onClick={()=>engine.current?.setView('front')}>{text("Vorn","Front")}</button>
       <button className="secondary" disabled={navigation==='fly'} onClick={()=>engine.current?.setView('right')}>{text("Rechts","Right")}</button>
       <button className="secondary" disabled={navigation==='fly'} onClick={()=>engine.current?.setView('top')}>{text("Oben","Top")}</button>
       <button className="secondary" disabled={navigation==='fly'} onClick={()=>engine.current?.toggleProjection()}>{activeCamera.projection==='perspective'?text("Orthografisch","Orthographic"):text("Perspektivisch","Perspective")}</button>
       <button className="secondary wide" disabled={navigation==='fly'} onClick={()=>engine.current?.frameActors()}>{text("Einpassen","Frame scene")}</button>
      </div>
      <p className="asset-source"><b>{text("Mittlere Maus","Middle mouse")}</b> {text("drehen ·","orbit ·")} <b>{text("Umschalt","Shift")}</b> {text("verschieben","pan")}<br/><b>{text("Strg","Ctrl")}</b> {text("zoomen ·","zoom ·")} <b>{text("Rad","Wheel")}</b> {text("zoomt","zooms")}<br/><b>Num 1/3/7</b> {text("Ansichten ·","views ·")} <b>Num 5</b> {text("Projektion ·","Projection ·")} <b>Num 0</b> {text("Kamera","Camera")}</p>
     </section>
     <section><div className="section-heading"><h3>{text("Export-Kamera","Export camera")}</h3><span className="camera-tag">{cameraMode==='export'?text("Aktiv","Active"):text("Nur Export","Export only")}</span></div>
      {cameraMode==='free'&&<p className="asset-source">{text("Diese Werte gelten für Export und Render-Vorschau.","These values apply to export and render preview.")}</p>}
      <label className="field">{text("Kamera-Preset","Camera preset")}<select value={cameraName} onChange={e=>{const next=cameras.find(c=>c.name===e.target.value);if(next){change(p=>({...p,camera:next.camera}));setCameraName(next.name)}}}><option value="">{text("Freie Kamera","Free camera")}</option>{cameras.map(c=><option key={c.name}>{c.name}</option>)}</select></label>
     {pro&&<label className="field">{text("Projektion","Projection")}<select value={project.camera.projection} onChange={e=>{const projection=e.target.value as 'perspective'|'orthographic';change(p=>({...p,camera:{...p.camera,projection}}));setCameraName('')}}><option value="perspective">{text(text("Perspektivisch","Perspective"),"Perspective")}</option><option value="orthographic">{text(text("Orthografisch","Orthographic"),"Orthographic")}</option></select></label>}
     <Range label={text("Sichtfeld","Field of view")} value={project.camera.fov} min={8} max={140} unit="°" onChange={fov=>{change(p=>({...p,camera:{...p.camera,fov}}));setCameraName('')}}/>
     {pro&&<Range label={text("Rollwinkel","Roll")} value={project.camera.roll} min={-180} max={180} unit="°" onChange={roll=>{change(p=>({...p,camera:{...p.camera,roll}}));setCameraName('')}}/>}
     {pro&&<div className="field">{text("Kameraposition","Camera position")}<Vector value={project.camera.position} step={.1} label={text("Kameraposition","Camera position")} onChange={position=>{change(p=>({...p,camera:{...p.camera,position}}));setCameraName('')}}/></div>}
     {pro&&<div className="field">{text("Kameraziel","Camera target")}<Vector value={project.camera.target} step={.1} label={text("Kameraziel","Camera target")} onChange={target=>{change(p=>({...p,camera:{...p.camera,target}}));setCameraName('')}}/></div>}</section>
    </div>}
   </aside>
  </div>
  <svg width="0" height="0" className="filter-def" aria-hidden="true"/>
  <style>{'.artboard canvas{filter:'+(grid&&look.background==='transparent'||tool!=='select'?'none':radius||outputLook.shadow?'url(#silhouette)':'none')+'}'}</style>
  {problem&&<div className="notification error" role="alert">{problem}<IconButton title={text("Fehler schließen","Dismiss error")} onClick={()=>setProblem('')}><X size={15}/></IconButton></div>}
  {notice&&<div className="notification" role="status"><Check size={17}/>{notice}</div>}
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
