import type { Bone, Camera, Pose, Vec } from './model'
import { attachment, makeLight, type Attachment } from './model'

const axes:Record<string,Bone>={g:'root',t:'torso',h:'head',a:'armL',b:'armR',l:'legL',r:'legR'}
const entries=[
 ['Classic Hero','Hero','h-8,20 t-4,-12 a12,0,18 b-38,-15,-24 l14,0,10 r-17,0,-12'],
 ['Power Stance','Hero','h-4,-8 t-6,9 a-21,0,32 b-25,0,-28 l-12,0,19 r11,0,-20'],
 ['Cinematic Hero','Hero','h-16,-21,5 t9,28,-6 a-44,-15,28 b18,12,-24 l-28,0,12 r28,0,-21'],
 ['Dark Hero','Hero','h25,-28 t16,20,2 a28,7,9 b43,0,-17 l-24,0,8 r19,0,-11'],
 ['Skyward','Hero','h-43,21 a31,0,25 b26,0,-15 l-13,0,9 r21,0,-14'],
 ['Standing','Alltag',''],
 ['Walking','Action','a-30 b32 l29 r-32 h-3'],
 ['Running','Action','t15,7 a43 b-56 l-54,0,6 r40,0,-7'],
 ['Sprint Start','Action','g9 t30,-18 a-79 b70 l49,0,6 r-78,0,-9'],
 ['Long Jump','Action','g12 t22 a-115,0,22 b-127,0,-17 l-88,0,11 r-97,0,-14'],
 ['Free Falling','Action','g76 t-11 a-35,-7,77 b-34,6,-76 l-13,0,22 r-11,0,-23'],
 ['Sword Attack','Action','g8,-5 t18,-15 h-9,24 b-63,-12,-56 a23,0,37 l-42,0,14 r28,0,-25'],
 ['Sword Overhead','Action','h-20 t-16 b-167,0,-32 a-134,0,22 l-24,0,16 r23,0,-18'],
 ['Kicking','Action','g-15 t-20,32 h16,-28 a25,0,42 b-12,0,-52 l-122,9,23 r7,0,-13'],
 ['Waving','Alltag','h-5,-8,-13 b-138,10,-36 a9,0,14 l-14,0,13 r9,0,-15'],
 ['Pointing','Reaktion','t6,-16 h-5,19 b-102,0,-12 a9,0,18 l-9,0,13 r7,0,-14'],
 ['Shocked','Reaktion','g-8 h-13 t-17 a-109,0,31 b-108,0,-34 l-23,0,15 r-17,0,-13'],
 ['Surprised','Reaktion','h-8,14,9 a-52,-11,48 b-61,9,-36 l-14,0,14 r18,0,-15'],
 ['Scared','Reaktion','g-15 t-20 h12,-24 a-76,-29,16 b-72,28,-16 l-24,0,18 r24,0,-31'],
 ['Angry','Reaktion','g9 t20,-7 h-14 a31,0,29 b33,0,-29 l-35,0,19 r-22,0,-24'],
 ['Celebrating','Reaktion','h-17 a-171,0,26 b-171,0,-32 l-45,0,24 r22,0,-30'],
 ['Pointing At Text','Reaktion','h-29,41 t-9,15 a-155,0,37 b18,0,-14 l-11,0,17 r10,0,-12'],
 ['Looking At Camera','Alltag','g0,-28 t-5,19 h-6,18 a13,0,19 b3,0,-21 l-16,0,10 r12,0,-12'],
 ['Holding Torch','Alltag','h-18,-26 t-11,15 b-129,0,-15 a13,0,23 l-15,0,14 r18,0,-18'],
 ['Mining','Action','t22,-31 h18 b-142,0,-38 a-28,0,22 l-36,0,15 r19,0,-21'],
 ['T-Pose','Alltag','a0,0,90 b0,0,-90'],
 ['Dab','Reaktion','h23,-35,-16 a-83,-27,21 b-135,0,-66 l-19,0,15 r14,0,-26'],
 ['Reaching Towards Camera','Reaktion','g11 t32,-29 h-21,27 b-115,18,-5 a31,0,46 l-35,0,16 r38,0,-23'],
 ['Overhead Action','Action','g13,-50 t47,35 h-28,19 a-36,0,81 b-107,0,-34 l-60,0,23 r31,0,-29'],
 ['Cinematic Poster Pose','Hero','g-5,-27 t-16,46 h-14,-37 a-38,0,68 b34,0,-21 l-29,0,18 r25,0,-22'],
 ['Bow Aiming','Action','t-5,10 h-4,38 a-94,0,15 b-73,12,-33 l-20,0,16 r12,0,-14'],
 ['Crossbow Aiming','Action','t6,-17 h-6,13 a-83,-24,18 b-92,8,-17 l-28,0,11 r15,0,-15'],
 ['Axe Attack','Action','g8,-19 t17,-20 h-11,14 b-144,-3,-41 a24,0,43 l-42,0,12 r31,0,-18'],
 ['Holding Diamond','Alltag','t-7 h11,-24 b-75,0,-24 a0,0,17 l-9,0,14 r7,0,-11'],
 ['Fishing','Alltag','t-8,20 h-2,-30 b-106,-4,-27 a26,0,20 l-11,0,11 r15,0,-14']
] as const
const creatorPoses=[
 ['Sword Defense','Action','g-3,-26 t-8,10 h-12,16 a-76,20,20 b-32,-18,-46 l-35,0,20 r26,0,-17'],
 ['Sprinting','Action','g24,-12 t17 a-113,4,22 b38,-3,-12 l-69,0,8 r55,0,-9'],
 ['Looking Into Distance','Hero','g0,-31 t-8,7 h-21,26 a14,0,13 b-37,0,-18 l-12,0,7 r9,0,-11'],
 ['Jumping','Action','g7,17,-4 t-14 h-9,-14 a-98,-8,39 b-71,15,-42 l-62,0,24 r46,0,-17'],
 ['Exploring Cave','Action','g9,24 t17,-5 h-16,-32 a-36,4,17 b-92,-10,-28 l-26,0,9 r19,0,-10'],
 ['Final Boss','Hero','g-3,-7 t-15,12 h17,-12 a-42,14,39 b-28,-17,-47 l-16,0,25 r18,0,-26'],
 ['Shield Defense','Action','g7,-11 t12,-9 h-11,13 a-67,7,12 b-11,0,-34 l-29,0,15 r26,0,-18'],
 ['Shield Rush','Action','g16,8 t13,-13 h-26,3 a-85,-5,18 b51,0,-20 l-62,0,10 r45,0,-14'],
 ['Mace Strike','Action','g9,-13 t12,21 h-13,-19 a-42,0,45 b-145,-6,-52 l-54,0,19 r44,0,-22'],
 ['Trident Aim','Action','g-4,-28 t-13,12 h-9,24 a-73,-9,16 b-132,20,-42 l-19,0,21 r21,0,-17'],
 ['Totem Rescue','Reaktion','g-11,16 t-12,9 h14,-22 a-91,-13,28 b-38,10,-43 l-17,0,17 r23,0,-14'],
 ['Potion Ready','Action','g-4,-17 t8,12 h6,-17 a-11,0,32 b-87,14,-26 l-23,0,12 r16,0,-18'],
 ['Pearl Throw','Action','g12,14 t-11,-26 h-11,22 a-47,-8,57 b-124,11,-7 l-33,0,13 r31,0,-14'],
 ['Building Block','Alltag','g4,11 t18,-15 h22,9 a-28,0,18 b-70,-14,-19 l-16,0,8 r16,0,-11'],
 ['Raising Lantern','Alltag','g-2,-26 t-8,20 h-26,15 a-103,-14,31 b29,0,-16 l-16,0,15 r13,0,-15']
] as const
export const poses=[...entries,...creatorPoses].map(([name,category,raw])=>({
 name,category,pose:Object.fromEntries(raw.split(' ').filter(Boolean).map(token=>{
  const [x=0,y=0,z=0]=token.slice(1).split(',').map(Number)
  return [axes[token[0]],[x,y,z]]
 })) as Pose
}))
type Grip={item:string;fallback?:string;hand?:'handL'|'handR';rotation?:Vec;scale?:number;position?:Vec}
const poseGrips:Record<string,Grip>={
 'Classic Hero':{item:'Schwert',rotation:[-14,6,6]},
 'Cinematic Hero':{item:'Schwert',rotation:[6,-17,-8]},
 'Dark Hero':{item:'Schwert',rotation:[-24,24,16]},
 'Sword Attack':{item:'Schwert',rotation:[50,-25,10]},
 'Sword Overhead':{item:'Schwert',rotation:[-36,-12,7]},
 'Overhead Action':{item:'Schwert',rotation:[-26,-11,28]},
 'Cinematic Poster Pose':{item:'Schwert',rotation:[21,-22,-9]},
 'Holding Torch':{item:'Fackel',rotation:[-27,12,10],scale:.85},
 'Mining':{item:'Spitzhacke',rotation:[-42,14,-3]},
 'Bow Aiming':{item:'Bogen',hand:'handL',rotation:[22,-9,-18],scale:1.04},
 'Crossbow Aiming':{item:'Armbrust',rotation:[54,6,25],position:[.02,0,.03]},
 'Axe Attack':{item:'Axt',rotation:[-35,3,18]},
 'Holding Diamond':{item:'Diamant',position:[0,0,.015],scale:.73},
 'Fishing':{item:'Angel',rotation:[-16,0,8]},
 'Sword Defense':{item:'Schwert',rotation:[-30,18,53],position:[-.025,.02,.025]},
 'Exploring Cave':{item:'Fackel',fallback:'Laterne',rotation:[43,10,-8],position:[-.02,.055,.04],scale:.89},
 'Final Boss':{item:'Netheritschwert',fallback:'Schwert',rotation:[23,-13,11],scale:1.04},
 'Shield Defense':{item:'Schild',hand:'handL',rotation:[58,-5,-12],position:[-.055,.035,.075],scale:.94},
 'Shield Rush':{item:'Schild',hand:'handL',rotation:[57,13,-16],position:[-.065,.015,.085],scale:.88},
 'Mace Strike':{item:'Streitkolben',rotation:[70,-40,-20],position:[-.055,.035,.057],scale:1.04},
 'Trident Aim':{item:'Dreizack',rotation:[-55,27,-10],position:[-.018,.015,.03],scale:1.1},
 'Totem Rescue':{item:'Totem',hand:'handL',rotation:[69,13,-15],position:[-.03,.025,.025],scale:.68},
 'Potion Ready':{item:'Trank',rotation:[54,12,16],position:[.015,.015,.015],scale:.73},
 'Pearl Throw':{item:'Enderperle',rotation:[81,-4,9],position:[.015,.025,.025],scale:.57},
 'Building Block':{item:'Block',rotation:[39,16,13],position:[.01,.035,.012],scale:.83},
 'Raising Lantern':{item:'Laterne',hand:'handL',rotation:[79,14,-18],position:[-.015,.045,.02],scale:.82}
}
export function presetItem(name:string,available:string[]):Attachment|undefined{
 const grip=poseGrips[name]
 if(!grip)return
 const item=[grip.item,grip.fallback].find((candidate):candidate is string=>Boolean(candidate&&available.includes(candidate)))
 if(!item)return
 return {...attachment(item,item,grip.hand??'handR'),rotation:grip.rotation?[...grip.rotation]:[0,0,0],position:grip.position?[...grip.position]:[0,0,0],scale:grip.scale??1,preset:true}
}

function angle(yaw:number,pitch:number,distance:number,fov:number,roll=0,y=1.05,ortho=false):Camera {
 const a=yaw*Math.PI/180,e=pitch*Math.PI/180
 return {position:[distance*Math.sin(a)*Math.cos(e),y+distance*Math.sin(e),distance*Math.cos(a)*Math.cos(e)],target:[0,y,0],projection:ortho?'orthographic':'perspective',fov,roll,zoom:1}
}
export const cameras = [
 {name:'Thumbnail Hero',camera:angle(24,7,4.7,36,-4)},
 {name:'Frontal',camera:angle(0,5,5.1,36)},
 {name:'Rücken',camera:angle(180,6,5.2,36)},
 {name:'Profil links',camera:angle(-90,5,5.2,36)},
 {name:'Profil rechts',camera:angle(90,5,5.2,36)},
 {name:'Low Angle',camera:angle(27,-18,5,40,-5)},
 {name:'Vogelperspektive',camera:angle(36,59,5.5,44)},
 {name:'Top Down',camera:angle(15,89,5,40)},
 {name:'Extreme Untersicht',camera:angle(-18,-82,5,44)},
 {name:'Close-up',camera:angle(21,8,2.85,36,0,1.58)},
 {name:'Dutch Angle',camera:angle(-22,12,5,40,17)},
 {name:'Isometrisch',camera:angle(45,34,6,38,0,1.05,true)},
 {name:'Gruppenfoto',camera:angle(2,8,7.4,45)},
 {name:'Wide Action',camera:angle(-33,-5,4.7,58,8)},
]
const setups:[string,string,string,string,Vec][]=[
 ['Thumbnail Pop','#fff1e0','#cbd7ff','#8bdcfd',[3.55,1.14,2.25]],
 ['Golden Hour','#ffd29b','#a5bbee','#ff8d50',[3.5,1.25,3.4]],
 ['Soft Studio','#fff6ec','#dae9ff','#e5ebff',[2.7,2,1.65]],
 ['Dramatic Hero','#ffc59e','#9a9fc9','#ff7e4f',[3.9,.68,3.4]],
 ['Neon','#ff76c7','#997af7','#2ef2ff',[3.2,.95,3.9]],
 ['Moonlight','#bed4ff','#7884ba','#87ddff',[2.4,.74,2.45]],
 ['Classic Minecraft','#fff2cf','#a8c8ff','#ffffff',[2.5,1.6,.6]],
 ['Nether','#ff694f','#aa6e8c','#ffc05d',[3.3,.83,3.1]],
 ['Rotlicht','#ffe2d0','#8c667c','#ff2426',[2.6,.64,5.1]],
 ['Gefängnis-Licht','#ffdfa8','#7c86b8','#8fe8ff',[3.8,.75,4.4]],
 ['BastiGHG Pop','#fff5e4','#b9d2ff','#38d6ff',[3.9,1.05,4.6]]
]
export const lighting=setups.map(([name,a,b,c,power])=>({name,create:()=>[
 makeLight('directional',a,power[0],[-4,6,5]),makeLight('hemisphere',b,power[1],[0,4,0],false),makeLight('directional',c,power[2],[3,3,-4],false)
]}))
