export type Vec = [number, number, number]
export const bones = ['root','torso','neck','head','armL','forearmL','handL','armR','forearmR','handR','legL','shinL','footL','legR','shinR','footR'] as const
export type Bone = typeof bones[number]
export const boneNames: Record<Bone,string> = {root:'Wurzel',torso:'Oberkörper',neck:'Hals',head:'Kopf',armL:'Oberarm L',forearmL:'Unterarm L',handL:'Hand L',armR:'Oberarm R',forearmR:'Unterarm R',handR:'Hand R',legL:'Oberschenkel L',shinL:'Unterschenkel L',footL:'Fuß L',legR:'Oberschenkel R',shinR:'Unterschenkel R',footR:'Fuß R'}
export type Pose = Partial<Record<Bone,Vec>>
export type PosePreset = {id:string; name:string; category:string; description:string; keywords:string[]; pose:Pose; height?:number; items?:Builtin[]; favorite?:boolean}
export type Builtin = 'Schwert'|'Schild'|'Bogen'|'Armbrust'|'Axt'|'Spitzhacke'|'Dreizack'|'Fackel'|'Diamant'|'TNT'|'Block'|'Trank'|'Apfel'|'Buch'|'Laterne'|'Angel'|'Schaufel'|'Hacke'|'Gold'|'Eisen'|'Totem'|'Enderperle'|'Rakete'|'Helm'|'Rüstung'|'Cape'|'Elytra'|'Flügel'|'Krone'|'Hut'|'Kopfhörer'|'Brille'
export type Attachment = {id:string; name:string; kind:string; bone:Bone; position:Vec; rotation:Vec; scale:number; color:string; data?:string; visible:boolean; emissive?:boolean; preset?:boolean}
export type SceneItem = Omit<Attachment,'bone'|'preset'> & { stretch:Vec; styleOwner?:string }
export function freeItem(source:Attachment, position:Vec=[1.15,.85,0]):SceneItem{
 const {bone,preset,...fields}=source
 return {...fields,id:uid(),position,stretch:[1,1,1]}
}
export const armorSlots=['head','chest','legs','feet'] as const
export type ArmorSlot=typeof armorSlots[number]
export type ArmorMaterial='diamond'|'iron'|'gold'|'netherite'|'chainmail'
export type Actor = {id:string; name:string; skin?:string; model:'classic'|'slim'; rig:'classic'|'cinematic'; pose:Pose; position:Vec; rotation:Vec; scale:number; visible:boolean; shadow:boolean; overlay:boolean; locked:boolean; group:string; proportions:Vec; attachments:Attachment[]; armor?:Partial<Record<ArmorSlot,ArmorMaterial>>; enchantArmor?:boolean; enchantStrength?:number; elytra?:'folded'|'spread'; color:string}
export type Camera = {position:Vec; target:Vec; projection:'perspective'|'orthographic'; fov:number; roll:number; zoom:number}
export type Light = {id:string; name:string; kind:'directional'|'point'|'spot'|'ambient'|'hemisphere'|'area'; color:string; power:number; position:Vec; shadow:boolean}
export type WorldBlock = {p:Vec; color:string}
export type Prop = {id:string; name:string; position:Vec; rotation:Vec; scale:number; color:string; visible:boolean; locked:boolean; kind:string; data?:string; blocks?:WorldBlock[]}
export type Key = {time:number; target:string; value:Pose|Vec|Camera|number; track:Track; easing:'linear'|'smooth'|'hold'}
export type Track = 'pose'|'position'|'rotation'|'scale'|'camera'|'light'|'item'
export type Backdrop = {mode:'transparent'|'color'|'gradient'|'image'|'hdri'; a:string; b:string; image?:string; floor:boolean; floorColor:string; fog:number}
export type Effects = {exposure:number; tone:'aces'|'neutral'|'none'; vignette:number; grain:number; bloom:number; aberration:number; particles:string; amount:number; particleColor:string; ao:number; dof:number; focus:number}
export type TextLayer = {id:string; text:string; x:number; y:number; size:number; color:string; stroke:string; weight:number; rotation:number}
export type Studio = {version:1; id:string; name:string; actors:Actor[]; props:Prop[]; lights:Light[]; camera:Camera; cameras:{id:string;name:string;camera:Camera}[]; backdrop:Backdrop; effects:Effects; quality:'Performance'|'Balanced'|'Ultra'; grid:boolean; guides:boolean; snap:boolean; keys:Key[]; duration:number; fps:number; texts:TextLayer[]}
export const uid = () => crypto.randomUUID()
export const zero: Vec = [0,0,0]
export const cameraDefault: Camera = {position:[3.7,2.4,6],target:[0,1.05,0],projection:'perspective',fov:36,roll:0,zoom:1}
export const zeroPose:Pose = {}
export const makeActor = (name = 'Charakter', position:Vec = [0,0,0]):Actor => ({id:uid(),name,model:'classic',rig:'cinematic',pose:{},position,rotation:[0,0,0],scale:1,visible:true,shadow:true,overlay:true,locked:false,group:'',proportions:[1,1,1],attachments:[],color:'#ffffff'})
export const makeLight = (kind:Light['kind']='directional', color='#fff1db',power=2.8,position:Vec=[-4,7,5],shadow=true):Light => ({id:uid(),name:{directional:'Richtungslicht',point:'Punktlicht',spot:'Spotlicht',ambient:'Umgebungslicht',hemisphere:'Himmelslicht',area:'Flächenlicht'}[kind],kind,color,power,position,shadow})
export const assetNames:Builtin[] = ['Schwert','Schild','Bogen','Armbrust','Axt','Spitzhacke','Dreizack','Fackel','Diamant','TNT','Block','Trank','Apfel','Buch','Laterne','Angel','Schaufel','Hacke','Gold','Eisen','Totem','Enderperle','Rakete','Helm','Rüstung','Cape','Elytra','Flügel','Krone','Hut','Kopfhörer','Brille']
export function attachment(name:string, kind=name, bone?:Bone, data?:string):Attachment {
  const parent = bone ?? (['Helm','Krone','Hut','Kopfhörer','Brille'].includes(kind)?'head':['Rüstung','Cape','Elytra','Flügel'].includes(kind)?'torso':'handR')
  return {id:uid(),name,kind,bone:parent,position:[0,0,0],rotation:[0,0,0],scale:1,color:'#ffffff',data,visible:true}
}
export const makeProp = (name='Block',position:Vec=[0,.25,0],color='#6fa563',scale=.5):Prop => ({id:uid(),name,position,rotation:[0,0,0],scale,color,visible:true,locked:false,kind:'box'})
export function newStudio():Studio {
 const actor=makeActor('Aster')
 actor.pose={head:[-6,13,-5],armR:[-41,-16,-24],forearmR:[-31,0,0],armL:[18,15,16],forearmL:[-15,0,0],legR:[-17,0,-8],shinR:[22,0,0],legL:[18,0,10],shinL:[19,0,0],torso:[-5,-14,2]}
 actor.attachments=[{...attachment('Schwert'),rotation:[-12,9,-21]}]
 return {version:1,id:uid(),name:'Kupferlicht',actors:[actor],props:[],lights:[makeLight(),makeLight('hemisphere','#bad6ff',1.45,[0,4,0],false),makeLight('directional','#f6a573',1.9,[2,3,-4],false)],camera:structuredClone(cameraDefault),cameras:[],backdrop:{mode:'gradient',a:'#302c2e',b:'#17191f',floor:true,floorColor:'#3c3536',fog:0},effects:{exposure:1,tone:'aces',vignette:0,grain:0,bloom:0,aberration:0,particles:'Keine',amount:120,particleColor:'#f6ae7d',ao:.35,dof:0,focus:5},quality:'Balanced',grid:true,guides:false,snap:false,keys:[],duration:4,fps:30,texts:[]}
}
export function mirror(pose:Pose):Pose {
 return Object.fromEntries(Object.entries(pose).map(([name,[x,y,z]])=>[name.endsWith('L')?name.slice(0,-1)+'R':name.endsWith('R')?name.slice(0,-1)+'L':name,[x,-y,-z]])) as Pose
}
export function mixPose(a:Pose,b:Pose,t:number,region:'all'|'upper'|'lower'='all'):Pose {
  return Object.fromEntries(bones.filter(k=>a[k]||b[k]).map(k=>{
    const lower=/^(leg|shin|foot)/.test(k)
    const v=a[k]??zero,w=b[k]??zero
    const weight=region==='all'||(region==='lower'?lower:!lower)?t:0
    return [k,v.map((n,i)=>n+(((w[i]-n+540)%360)-180)*weight)]
  })) as Pose
}
export const limitBone = (bone:Bone,v:Vec,snap:boolean):Vec => v.map((n,i)=>{
  const limit= /^(forearm|shin)/.test(bone)&&i>0?45:180
  return Math.max(-limit,Math.min(limit,snap?Math.round(n/15)*15:n))
}) as Vec
