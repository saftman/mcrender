import {defaultLook, Viewport} from './render'
import {useStudio} from './store'
import {applyThumbnailStyle, thumbnailStyles} from './thumbnail-styles'
import type {ArmorMaterial} from './model'
import {withThumbnailPlayers,type Roster} from './thumbnail-roster'

export async function renderCreatorShot(id:string|undefined,roster:Roster={}){
 const style=thumbnailStyles.find(entry=>entry.id===id)
 const {project,actorId}=useStudio.getState()
 const visible=project.actors.filter(entry=>entry.visible)
 const selected=visible.findIndex(entry=>entry.id===actorId)
 if(style&&selected>0)visible.unshift(visible.splice(selected,1)[0])
 const actors=withThumbnailPlayers(visible,roster)
 const actor=actors[0]
 if(!actor)return undefined
 const assets=style?await fetch('./api/items').then(response=>{
  if(!response.ok)throw Error('Item-Metadaten fehlen')
  return response.json() as Promise<{items:string[];armor?:ArmorMaterial[];glint?:boolean}>
 }).catch(()=>({items:[],armor:[],glint:false})):{items:[],armor:[],glint:false}
 const preset=style?applyThumbnailStyle(style,{...actor,position:[0,0,0],rotation:[0,0,0],scale:1},defaultLook,
  assets.items,assets.armor??[],false,Boolean(assets.glint)):undefined
 const base=preset?.look??project.look
 const look={...base,background:'transparent' as const,...(!base.postProcessing?{edgeMode:'off' as const,shadow:0}:{})}
 const host=document.createElement('div')
 host.style.cssText='position:fixed;left:-32px;top:-32px;width:16px;height:16px;visibility:hidden;pointer-events:none'
 document.body.append(host)
 let view:Viewport|undefined
 try{
  view=new Viewport(host,preset?.camera??project.camera)
  view.setActors(preset?[preset.actor]:actors)
  view.setSceneItems(preset?.props??project.sceneItems??[])
  view.setLights(preset?.lights??project.lights)
  view.setLook(look)
  return await createImageBitmap(await view.capture(1920,1080,look,2))
 }finally{
  const gl=host.querySelector('canvas')?.getContext('webgl2')
  view?.dispose()
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  host.remove()
 }
}
