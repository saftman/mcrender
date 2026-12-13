import { armorSlots, attachment, freeItem, makeLight, type Actor, type ArmorMaterial, type Attachment, type Camera, type Pose, type Vec } from './model'
import { poses } from './presets'
import type { Look } from './render'
import {newCreators,newShotId} from './new-creators'

type Gear = {name:string;hand?:'handL'|'handR';rotation:Vec;position?:Vec;scale?:number;color?:string}
type Lamp = [color:string, power:number, position:Vec]
type ThumbnailStyle = {
 creator:string
 id:string;name:string;summary:string;pose:string;camera:[position:Vec,target:Vec,fov:number,roll:number]
 lamps:[key:Lamp,fill:Lamp,rim:Lamp];gear:Gear[];props?:Gear[];armor?:ArmorMaterial;coatHelmet?:boolean;helmet?:ArmorMaterial;elytra?:Actor['elytra']
 edgeColor:string;edge:number;shadow:number;exposure:number;colors:[string,string]
 bloomThreshold?:number
}
const allThumbnailStyles:ThumbnailStyle[]=[
 {id:'bastighg',creator:'BastiGHG',name:'BastiGHG · Hero',summary:'Tiefe Kamera, warmes Hauptlicht und eine klare Klinge.',
  pose:'Sword Attack',camera:[[1.73,1.53,4.35],[0,1.08,0],33,-4],
  lamps:[['#fff1df',3.8,[-4,5,7]],['#ccdeff',1.48,[2,3,3]],['#67caff',3.9,[4,3,-4]]],bloomThreshold:69,
  gear:[{name:'Schwert',rotation:[50,-25,10],scale:1.04}],edgeColor:'#eaf7ff',edge:2.4,shadow:34,exposure:1.07,colors:['#283d5b','#141824']},
 {id:'strength',creator:'AiroKun',name:'Strength SMP · Arena',summary:'Goldhelm, violette Klinge und blau beleuchteter Schild in einem engen Ausschnitt.',
  pose:'Sword Attack',camera:[[1.42,1.67,4.21],[-.04,1.34,.08],39,-5],
  lamps:[['#ecdbff',4.0,[-4,5,7]],['#8789db',1.20,[1,4,1]],['#30d8ff',4.8,[3,3,-4]]],
  gear:[{name:'Netheritschwert',rotation:[55,-22,13],scale:1.14,color:'#cd67ff'},{name:'Schild',hand:'handL',rotation:[77,11,-14],position:[.05,.08,.08],scale:1.18,color:'#51caed'}],
  armor:'netherite',helmet:'gold',edgeColor:'#b9eaff',edge:2.35,shadow:34,exposure:1.08,colors:['#306e9d','#11182a']},
 {id:'armor',creator:'Mino',name:'Rüstungs-Showcase · Cyan',summary:'Mino · Helle Rüstung und tiefe Perspektive mit blauem Saum.',
  pose:'Power Stance',camera:[[.92,-.42,3.8],[0,1.04,0],32,-2],
  lamps:[['#aeecff',3.85,[-4,5,5]],['#5198df',1.16,[0,4,0]],['#2edfff',5.32,[3.2,3,-3]]],
  gear:[],props:[
   {name:'Netheritbrustplatte',position:[-1.37,1.73,.02],rotation:[20,18,24],scale:.73,color:'#e6abff'},
   {name:'Goldbeinschutz',position:[-.87,2.06,-.32],rotation:[14,21,-12],scale:.58},
   {name:'Eisenbrustplatte',position:[.83,1.86,-.42],rotation:[21,-22,-18],scale:.64},
   {name:'Netheritstiefel',position:[1.26,1.56,-.1],rotation:[8,14,24],scale:.7,color:'#dca9ff'},
   {name:'Diamantbeinschutz',position:[1.1,.62,.38],rotation:[4,-11,15],scale:.94},
   {name:'Diamanthelm',position:[-1.04,.73,.36],rotation:[-10,24,-19],scale:1.12}
  ],armor:'diamond',coatHelmet:true,edgeColor:'#d6feff',edge:3.1,shadow:42,exposure:1.02,colors:['#475158','#161c24']},
 {id:'elemental',creator:'Redish',name:'Elemental SMP · Kontrast',summary:'Zentraler violetter Kämpfer, Cyan am Rand und vier frei platzierbare Element-Items.',
  pose:'Power Stance',camera:[[.62,1.45,4.6],[0,1.12,0],35,0],
  lamps:[['#ffd5fc',4.35,[-2,5,7]],['#ba8dff',2,[0,4,0]],['#44ffe5',4.2,[3,3,-3.5]]],
  gear:[{name:'Netheritschwert',rotation:[46,-18,15],scale:.96,color:'#dca0ff'}],
  props:[{name:'Feuerkugel',position:[-1.6,1.41,.03],rotation:[-11,17,7],scale:.75},
   {name:'Herz des Meeres',position:[-1.01,2.1,-.38],rotation:[-13,15,-18],scale:.66},
   {name:'Smaragd',position:[1.02,2.06,-.36],rotation:[-15,-22,13],scale:.71},
   {name:'Amethystscherbe',position:[1.65,1.42,.09],rotation:[-3,-22,15],scale:.82}],
  armor:'netherite',edgeColor:'#dbfbff',edge:2.5,shadow:27,exposure:1.16,colors:['#9be9b3','#244733']},
 {id:'moon',creator:'Rappture',name:'School SMP · Mondlicht',summary:'Tiefe Nacht, gepanzerter Wächter und eine kalte Lichtkante am Schild.',
  pose:'Looking At Camera',camera:[[1.68,1.72,4.35],[.02,1.05,0],33,0],
  lamps:[['#c3d6ff',1.85,[4,6,5]],['#4d6db4',.47,[0,4,0]],['#699dff',5.15,[3.3,4,-4.1]]],
  gear:[{name:'Schild',hand:'handL',rotation:[53,20,-7],position:[.03,.10,.08],scale:1.22}],armor:'netherite',coatHelmet:true,
  edgeColor:'#aac9ff',edge:2.7,shadow:38,exposure:.93,colors:['#245db9','#070b20']},
 {id:'bastighg-loot',creator:'BastiGHG',name:'BastiGHG · Seltene Drops',summary:'Blick von oben auf einen Ring aus sechs seltenen Funden.',
  pose:'T-Pose',camera:[[1.6,4.2,5.2],[0,1.02,0],26,-4],
  lamps:[['#fff8e9',3.65,[-3,6,6]],['#d0e7ff',1.7,[1,4,0]],['#9bddff',3.4,[4,5,-4]]],bloomThreshold:82,
  gear:[],props:[
   {name:'Netherstern',position:[-1.42,1.65,-.48],rotation:[-15,15,12],scale:.84},
   {name:'Goldener Apfel',position:[-1.88,.75,.22],rotation:[-20,20,-21],scale:.94},
   {name:'Diamant',position:[-.86,.33,.85],rotation:[-30,15,24],scale:.79},
   {name:'Smaragd',position:[1,.62,.97],rotation:[-30,22,-11],scale:.8},
   {name:'Enderauge',position:[1.86,1.2,.35],rotation:[-24,10,19],scale:.85},
   {name:'Verzaubertes Buch',position:[1.41,1.91,-.7],rotation:[-22,34,-14],scale:.9}
  ],edgeColor:'#ffffff',edge:1.8,shadow:42,exposure:1.16,colors:['#ffffff','#c3cdd8']},
 {id:'bastighg-challenge',creator:'BastiGHG',name:'BastiGHG · TNT-Challenge',summary:'Ein Sprung zwischen zwei TNT-Blöcken im orangefarbenen Gegenlicht.',
  pose:'Long Jump',camera:[[1.65,1.1,4.25],[0,1.09,.12],32,8],
  lamps:[['#fff0d4',4.35,[2,4,6]],['#a3caff',1.44,[0,3,1]],['#ff6428',5.1,[2,1,-4]]],bloomThreshold:64,
  gear:[],props:[
   {name:'TNT',position:[-1.52,.88,.36],rotation:[-14,31,20],scale:1.62},
   {name:'TNT',position:[1.32,1.22,-.54],rotation:[12,-2,-18],scale:2.23}
  ],edgeColor:'#ffefc0',edge:2.8,shadow:36,exposure:1.12,colors:['#dc4f28','#2e1022']},
 {id:'airokun-gold',creator:'AiroKun',name:'AiroKun · Vor dem Portal',summary:'Frontaler Dreizack und violettes Portallicht hinter der offenen Silhouette.',
  pose:'Power Stance',camera:[[.62,1.38,4.76],[0,1.09,0],33,0],
  lamps:[['#d7f0ff',3.25,[3,5,7]],['#757eb0',.98,[0,4,1]],['#df59ff',5.04,[-4,3,-4]]],
  gear:[{name:'Dreizack',rotation:[12,-10,-20],scale:1.03,color:'#9cf4ff'}],
  edgeColor:'#f0b9ff',edge:2.45,shadow:25,exposure:1.03,colors:['#67277d','#140d24']},
 {id:'airokun-rush',creator:'AiroKun',name:'AiroKun · Sturmangriff',summary:'Erhobener Streitkolben, helle Rüstung und cyanfarbenes Tageslicht.',
  pose:'Axe Attack',camera:[[.37,1.84,4.63],[0,1.27,.1],37,-7],
  lamps:[['#fff8f1',4.2,[-3,5,6]],['#b6e8f5',1.53,[0,4,1]],['#a45fff',4.11,[5,2,-4]]],
  gear:[{name:'Streitkolben',rotation:[75,-29,16],scale:1.10,color:'#c398ff'}],
  armor:'iron',edgeColor:'#d2edff',edge:2.45,shadow:33,exposure:1.14,colors:['#72d9f4','#63419f']},
 {id:'mino-mining',creator:'Mino',name:'Mino · Diamantfund',summary:'Erzblock vor der Spitzhacke mit kühlem Licht von rechts.',
  pose:'Mining',camera:[[-1.95,.49,4.48],[0,1.24,.37],37,5],
  lamps:[['#cbefff',4.26,[-4,1,6]],['#b6bbe4',1.28,[1,3,0]],['#12edff',4.65,[-3,3,-3]]],
  gear:[{name:'Spitzhacke',rotation:[83,12,4],scale:1.1}],
  props:[{name:'Diamanterz',position:[-1.42,.51,1.1],rotation:[0,-18,0],scale:1.04}],
  armor:'diamond',edgeColor:'#e5ffff',edge:2.3,shadow:32,exposure:1.09,colors:['#3c5a67','#121921']},
 {id:'mino-upgrade',creator:'Mino',name:'Mino · Rüstungswechsel',summary:'Zwei frei bewegliche Ausrüstungssets rahmen die Figur ein.',
  pose:'Surprised',camera:[[.08,.27,5.25],[0,1.04,0],28,0],
  lamps:[['#f5f4ff',3.88,[4,5,7]],['#a6d6ff',1.43,[1,4,0]],['#b07bff',4.54,[-4,2,-3]]],
  gear:[],props:[
   {name:'Eisenhelm',position:[-1.52,1.67,0],rotation:[4,16,6],scale:.85},
   {name:'Eisenbrustplatte',position:[-1.45,.83,0],rotation:[6,19,-6],scale:.98},
   {name:'Netherithelm',position:[1.52,1.67,0],rotation:[4,-16,-6],scale:.85},
   {name:'Netheritbrustplatte',position:[1.45,.83,0],rotation:[6,-19,6],scale:.98}
  ],armor:'netherite',coatHelmet:true,edgeColor:'#c5f8ff',edge:2.7,shadow:42,exposure:1.2,colors:['#375664','#191829']},
 {id:'redish-fire',creator:'Redish',name:'Redish · Feuerkern',summary:'Warmer Schwertangriff im Gegenlicht, mit Feuer und Eis zu beiden Seiten.',
  pose:'Sword Attack',camera:[[1.43,.68,4.62],[0,1.11,0],37,-7],
  lamps:[['#ffad79',4.5,[-3,4,5]],['#d8dcff',1.53,[0,4,1]],['#46d8ff',5.1,[4,3,-3]]],
  gear:[{name:'Eisenschwert',rotation:[49,-25,11],scale:1.08,color:'#ff5f38'}],
  props:[{name:'Feuerkugel',position:[-1.27,1.45,.17],rotation:[8,17,13],scale:1.16},
   {name:'Schneeball',position:[1.25,1.62,-.09],rotation:[-4,9,-12],scale:1.21,color:'#93e8ff'}],
  armor:'netherite',edgeColor:'#ffe4b9',edge:2.8,shadow:32,exposure:1.15,colors:['#ee8149','#5a163f']},
 {id:'redish-tide',creator:'Redish',name:'Redish · Tiefsee',summary:'Tiefer Ausschnitt mit großem Herz des Meeres und pinkem Streiflicht.',
  pose:'Holding Diamond',camera:[[-1.28,1.27,3.98],[.15,1.22,.21],35,3],
  lamps:[['#a9eeff',4,[3,4,6]],['#a39dff',1.4,[1,4,0]],['#f648af',4.7,[-3,3,-3]]],
  gear:[],props:[{name:'Herz des Meeres',position:[.99,1.48,.78],rotation:[-7,17,8],scale:1.63,color:'#62dbff'},
   {name:'Prismarinkristalle',position:[-.86,.69,.19],rotation:[-18,38,-27],scale:.82}],
  armor:'diamond',edgeColor:'#e7d8ff',edge:2.45,shadow:29,exposure:1.07,colors:['#712a99','#152750']},
 {id:'rappture-lantern',creator:'Rappture',name:'Rappture · Kristallduell',summary:'Kompakter Kampfausschnitt, ein Kristall im Vordergrund und violettes Kantenlicht.',
  pose:'Reaching Towards Camera',camera:[[1.19,1.63,3.83],[0,1.22,0],36,-4],
  lamps:[['#ffbdfb',3.63,[4,4,5]],['#8752b4',1.22,[0,4,0]],['#eb3cff',4.95,[-4,4,-3]]],
  gear:[{name:'Enderkristall',rotation:[0,28,-14],position:[.03,.04,.16],scale:1.08,color:'#faa7ff'}],
  armor:'netherite',coatHelmet:true,edgeColor:'#f6c4ff',edge:2.65,shadow:23,exposure:1.11,colors:['#a327cb','#240a45']},
 {id:'rappture-void',creator:'Rappture',name:'Rappture · Mace im Flug',summary:'Schräger Anflug mit ausgebreiteten Elytra und Streiflicht wie bei blauem Himmel.',
  pose:'Free Falling',camera:[[2.24,1.71,4.46],[0,.86,.48],36,-13],
  lamps:[['#fff2e4',3.72,[-4,6,5]],['#75b2f6',1.56,[0,4,0]],['#ac79ff',3.78,[3,4,-3]]],
  gear:[{name:'Streitkolben',rotation:[58,-21,18],position:[.02,.08,.08],scale:1.06}],
  armor:'netherite',coatHelmet:true,elytra:'spread',edgeColor:'#dcf1ff',edge:2.35,shadow:23,exposure:1.13,colors:['#58b1f2','#253f8a']},
 {id:'bastighg-100',creator:'BastiGHG',name:'BastiGHG · 100 Spieler',summary:'Breite Challenge-Pose, warmes Hauptlicht von rechts und eisblauer Rand.',
  pose:'Power Stance',camera:[[.48,1.62,5.05],[0,1.08,0],32,-3],
  lamps:[['#ffe9c9',4.35,[4,5,6]],['#bcd9ff',1.35,[0,4,1]],['#67caff',4.35,[-4,3,-4]]],bloomThreshold:70,
  gear:[{name:'Streitkolben',rotation:[64,-24,14],scale:1.08,color:'#a9efff'}],armor:'netherite',coatHelmet:true,
  edgeColor:'#eaf7ff',edge:2.6,shadow:36,exposure:1.12,colors:['#ffb42e','#202048']},
 {id:'bastighg-boss',creator:'BastiGHG',name:'BastiGHG · Bossbar',summary:'Dramatischer Bosskampf mit violettem Gegenlicht und leuchtender Klinge.',
  pose:'Sword Overhead',camera:[[1.52,1.48,4.42],[0,1.13,0],35,-6],
  lamps:[['#ffe4f6',3.75,[-3,5,6]],['#c8baff',1.72,[2,3,3]],['#d07dff',4.75,[4,3,-4]]],bloomThreshold:65,
  gear:[{name:'Netheritschwert',rotation:[42,-18,11],scale:1.12,color:'#e0a6ff'}],armor:'netherite',
  edgeColor:'#f3d8ff',edge:2.65,shadow:33,exposure:1.1,colors:['#6d28a3','#190d33']},
 {id:'bastighg-prison',creator:'BastiGHG',name:'BastiGHG · Gefängnis-Ausbruch',summary:'Warmes Fensterlicht von rechts oben, kühler Rand und ein leuchtender Streitkolben.',
  pose:'Axe Attack',camera:[[1.36,1.34,4.12],[0,1.1,.08],36,-4],
  lamps:[['#ffd28f',4.45,[4,5,6]],['#bad1f3',1.7,[-3,2,4]],['#9a7bff',4.55,[-4,3,-4]]],bloomThreshold:76,
  gear:[{name:'Streitkolben',rotation:[72,-26,15],scale:1.16,color:'#ffb35c'}],armor:'iron',
  edgeColor:'#ffe9c4',edge:2.5,shadow:38,exposure:1.08,colors:['#e07828','#0d0b18']},
 ...Object.entries(newCreators).flatMap(([creator,entry])=>entry.scenes.map<ThumbnailStyle>(([name,pose,world,light,rim,position,,item,armor,,prop],index)=>({
  id:newShotId(entry.key,index),creator,name:creator+' · '+name,summary:name+' · '+(world??'Studio'),
  pose,camera:[position,[0,1.08,0],34,index===1?2:-4],
  lamps:[[light,3.8,[-4,6,6]],['#bcbbe9',1.25,[0,4,0]],[rim,4.2,[4,3,-4]]],
  gear:[{name:item,hand:item==='Schild'?'handL':'handR',rotation:item==='Schild'?[77,0,8]:[38,-20,12]}],
  props:prop?[-1,1].flatMap(x=>[.58,1.8].map(y=>({name:prop,position:[x*1.05,y,-.12],rotation:[25,x*27,x*35],scale:.49}))):undefined,
  armor,edgeColor:rim,edge:2.2,shadow:30,exposure:1.04,colors:entry.colors
 })))
]
export const thumbnailStyles:ThumbnailStyle[]=allThumbnailStyles.filter(style=>style.creator==='BastiGHG')

export function applyThumbnailStyle(style:ThumbnailStyle,actor:Actor,look:Look,assets:string[],armors:ArmorMaterial[],useBackground:boolean,glint:boolean){
 const pose=structuredClone(poses.find(preset=>preset.name===style.pose)?.pose??{}) as Pose
 const [position,target,fov,roll]=style.camera
 const world=(point:Vec)=>point.map((n,i)=>n*actor.scale+actor.position[i]) as Vec
 const camera:Camera={position:world(position),target:world(target),projection:'perspective',fov,roll,zoom:1}
 const lights=style.lamps.map(([color,power,at],i)=>makeLight(i===1?'hemisphere':'directional',color,power,at,i===0))
 const equipment:Attachment[]=style.gear.filter(item=>assets.includes(item.name)).map(gear=>({
  ...attachment(gear.name,gear.name,gear.hand??'handR'),rotation:gear.rotation,position:gear.position??[0,0,0],scale:gear.scale??1,preset:true,
  color:gear.color??'#ffffff',emissive:Boolean(gear.color)
 }))
 const equippedHands=new Set(equipment.map(item=>item.bone))
 const bodyArmor=style.armor&&armors.includes(style.armor)
  ?Object.fromEntries(armorSlots.filter(slot=>slot!=='head'||style.coatHelmet).map(slot=>[slot,style.armor]))
  :actor.armor
 const armor=style.helmet&&armors.includes(style.helmet)?{...bodyArmor,head:style.helmet}:bodyArmor
 const props=(style.props??[]).filter(item=>assets.includes(item.name)).map(gear=>({
  ...freeItem(attachment(gear.name),world(gear.position??[0,0,0])),
  styleOwner:actor.id,rotation:gear.rotation,scale:(gear.scale??1)*actor.scale,color:gear.color??'#ffffff'
 }))
 return {
  actor:{...actor,pose,attachments:[...equipment,...actor.attachments.filter(item=>!item.preset&&!equippedHands.has(item.bone))],elytra:style.elytra??actor.elytra,
   armor,enchantArmor:style.armor&&glint?true:actor.enchantArmor,enchantStrength:style.armor?18:actor.enchantStrength},
  camera,lights,props,
  look:{...look,edgeMode:'rim' as const,outline:style.edge,outlineColor:style.edgeColor,shadow:style.shadow,exposure:style.exposure,
   bloomThreshold:style.bloomThreshold??look.bloomThreshold,
   ...(useBackground?{background:'gradient' as const,a:style.colors[0],b:style.colors[1]}:{})}
 }
}
