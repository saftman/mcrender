import { create } from 'zustand'
import { makeActor, type Actor, type Bone, type Camera, type Light, type Pose, type SceneItem, type Vec } from './model'
import { cameras, lighting, poses } from './presets'
import { defaultLook, type Look } from './render'
import { validateProject } from './project-validation'

import type {Design} from './thumbnail-editor'
export type Project={thumbnail?:Design;name:string; actors:Actor[]; camera:Camera; lights:Light[];look:Look;sceneItems?:SceneItem[]}
export type SavedPose={id:string;name:string;category:string;pose:Pose}
export type SavedLibrary={poses:SavedPose[];favorites:string[]}
export function fresh():Project{
 const a=makeActor('Aster')
 a.rig='classic'
 a.pose=structuredClone(poses[0].pose)
 return {name:'Thumbnail 01',actors:[a],camera:cameras[0].camera,lights:lighting[0].create(),look:defaultLook,sceneItems:[]}
}
type State={project:Project; past:Project[]; future:Project[]; actorId:string; bone:Bone; ready:boolean; change:(update:(project:Project)=>Project)=>void; setCamera:(camera:Camera)=>void; select:(id:string,bone?:Bone)=>void; undo:()=>void; redo:()=>void; load:(p:Project)=>void; start:()=>void}
const initial=fresh()
export const useStudio=create<State>((set)=>({
 project:initial,past:[],future:[],actorId:initial.actors[0].id,bone:'head',ready:false,
 change:update=>set(s=>{
  const project=update(s.project)
  const actorId=project.actors.some(a=>a.id===s.actorId)?s.actorId:project.actors[0]?.id??''
  return {project,actorId,past:[...s.past.slice(-79),s.project],future:[]}
 }),
 setCamera:camera=>set(s=>({project:{...s.project,camera}})),
 select:(actorId,bone='head')=>set({actorId,bone}),
 undo:()=>set(s=>{
  const project=s.past.at(-1)
  if(!project)return s
  return {project,actorId:project.actors.some(a=>a.id===s.actorId)?s.actorId:project.actors[0]?.id??'',past:s.past.slice(0,-1),future:[s.project,...s.future]}
 }),
 redo:()=>set(s=>{
  const project=s.future[0]
  if(!project)return s
  return {project,actorId:project.actors.some(a=>a.id===s.actorId)?s.actorId:project.actors[0]?.id??'',future:s.future.slice(1),past:[...s.past,s.project]}
 }),
 load:project=>{
  validateProject(project)
  const look=project.look.edgeMode?{...defaultLook,...project.look}:{...defaultLook,background:project.look.background,a:project.look.a,b:project.look.b}
  set({project:{...project,look},actorId:project.actors[0]?.id??'',past:[],future:[],ready:true})
 },
 start:()=>set({ready:true}),
}))
export function updateActor(id:string,update:(actor:Actor)=>Actor){
 useStudio.getState().change(project=>({...project,actors:project.actors.map(actor=>actor.id===id?update(actor):actor)}))
}
export function updatePose(id:string,bone:Bone,value:Vec){
 updateActor(id,actor=>({...actor,pose:{...actor.pose,[bone]:value} as Pose}))
}
function database():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('realtm-render-studio',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('studio')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })
}
export async function getProjectFileBinding(){
 const db=await database()
 try{return await new Promise<FileSystemFileHandle|undefined>((resolve,reject)=>{
  const request=db.transaction('studio').objectStore('studio').get('current-file')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })}finally{db.close()}
}
export async function setProjectFileBinding(handle:FileSystemFileHandle|undefined){
 const db=await database()
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('studio','readwrite')
  const store=tx.objectStore('studio')
  if(handle)store.put(handle,'current-file')
  else store.delete('current-file')
  tx.oncomplete=()=>resolve()
  tx.onerror=()=>reject(tx.error)
  tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}
export async function savedProject(){
 const db=await database()
 try {return await new Promise<Project|undefined>((resolve,reject)=>{
  const request=db.transaction('studio').objectStore('studio').get('current')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })}finally{db.close()}
}
export async function saveProject(project:Project){
 const db=await database()
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('studio','readwrite')
  tx.objectStore('studio').put(project,'current')
  tx.oncomplete=()=>resolve()
  tx.onerror=()=>reject(tx.error)
  tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}
export type CachedSkin={name:string;model:'classic'|'slim';data:string;fetched:number}
export async function savedSkin(username:string):Promise<CachedSkin|undefined>{
 const db=await database()
 try{return await new Promise((resolve,reject)=>{
  const request=db.transaction('studio').objectStore('studio').get('skin:'+username.toLowerCase())
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })}finally{db.close()}
}
export async function cacheSkin(username:string,skin:CachedSkin){
 const db=await database()
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('studio','readwrite')
  tx.objectStore('studio').put(skin,'skin:'+username.toLowerCase())
  tx.oncomplete=()=>resolve()
  tx.onerror=()=>reject(tx.error)
  tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}
export async function loadLibrary():Promise<SavedLibrary|undefined>{
 const db=await database()
 try{return await new Promise((resolve,reject)=>{
  const request=db.transaction('studio').objectStore('studio').get('pose-library')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })}finally{db.close()}
}
export async function saveLibrary(library:SavedLibrary){
 const db=await database()
 try{await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('studio','readwrite')
  tx.objectStore('studio').put(library,'pose-library')
  tx.oncomplete=()=>resolve()
  tx.onerror=()=>reject(tx.error)
  tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}
export async function savedSkinHistory():Promise<string[]>{
 const db=await database()
 try{return await new Promise((resolve,reject)=>{
  const request=db.transaction('studio').objectStore('studio').get('skin-history')
  request.onsuccess=()=>resolve(request.result??[])
  request.onerror=()=>reject(request.error)
 })}finally{db.close()}
}
export async function recordSkinHistory(name:string):Promise<string[]>{
 const db=await database()
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('studio','readwrite'),store=tx.objectStore('studio')
  const request=store.get('skin-history')
  let next:string[]=[]
  request.onsuccess=()=>{
   const names:string[]=request.result??[]
   next=[name,...names.filter(item=>item.toLowerCase()!==name.toLowerCase())].slice(0,12)
   store.put(next,'skin-history')
  }
  tx.oncomplete=()=>resolve(next)
  tx.onerror=()=>reject(tx.error)
  tx.onabort=()=>reject(tx.error)
 })}finally{db.close()}
}
