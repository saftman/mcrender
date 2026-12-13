import { bones, type Actor, type Attachment, type SceneItem } from './model'
import type { Project } from './store'

const vector=(v:unknown)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
const embeddedPng=(value:unknown)=>value===undefined||(
 typeof value==='string'&&/^data:(?:image\/png|application\/octet-stream);base64,iVBORw0KGgo/i.test(value)
)
function distinct<T extends {id:string}>(values:T[],valid:(entry:T)=>boolean){
 if(!Array.isArray(values))return false
 const ids=new Set<string>()
 for(const entry of values){
  if(!entry||typeof entry.id!=='string'||!entry.id||ids.has(entry.id)||!valid(entry))return false
  ids.add(entry.id)
 }
 return true
}
function transform(entry:Actor|SceneItem|Attachment){
 return typeof entry.name==='string'&&vector(entry.position)&&vector(entry.rotation)&&Number.isFinite(entry.scale)
}
function item(entry:SceneItem|Attachment){
 return transform(entry)&&typeof entry.kind==='string'&&embeddedPng(entry.data)
}
function actor(entry:Actor){
 return transform(entry)&&vector(entry.proportions)&&embeddedPng(entry.skin)
  &&entry.pose&&typeof entry.pose==='object'&&!Array.isArray(entry.pose)
  &&Object.values(entry.pose).every(vector)
  &&distinct(entry.attachments,asset=>item(asset)&&bones.includes(asset.bone))
}

function validCamera(camera:Project['camera']|undefined){
 if(!camera||!vector(camera.position)||!vector(camera.target))return false
 if(![camera.fov,camera.roll,camera.zoom].every(Number.isFinite)||camera.fov<=0||camera.fov>=180||camera.zoom<=0)return false
 if(camera.projection==='perspective')return true
 if(camera.projection!=='orthographic')return false
 const distance=Math.hypot(...camera.position.map((value,index)=>value-camera.target[index]))
 return Number.isFinite(distance)&&distance>0
}

// Check file imports and IndexedDB restores before changing the current scene or its undo history.
export function validateProject(project:Project){
 if(!validCamera(project?.camera)
  ||typeof project.name!=='string'||!project.look||typeof project.look!=='object'
  ||!distinct(project.actors,actor)
  ||!distinct(project.lights,light=>vector(light.position)&&Number.isFinite(light.power)&&typeof light.color==='string')
  ||(project.sceneItems!==undefined&&!distinct(project.sceneItems,entry=>item(entry)&&(entry.stretch===undefined||vector(entry.stretch))))){
  throw new Error('Das Projekt enthält ungültige Szenendaten. Die aktuelle Szene bleibt unverändert.')
 }
}
