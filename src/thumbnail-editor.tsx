import {saveTemplate as downloadLayout,loadTemplate as readLayout} from './portable'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,Copy,Download,FlipHorizontal2,ImagePlus,Trash2,Undo2,Redo2} from 'lucide-react'
import {readFile} from './skins'
import {itemLabel} from './item-labels'
import './thumbnail-editor.css'
import {makeBackdrop,worlds,type World} from './world-backdrop'
import {creators,drawArt,resources,type Art,type Mode,type Pack} from './creator-layout'
import {creatorPresets} from './creator-presets'
import {renderCreatorShot} from './creator-shot'
import {ThumbnailPlayerPanel} from './thumbnail-player-panel'
import type {Language} from './preferences'
import {validRoster,type Roster} from './thumbnail-roster'
import {paintPixelHearts} from './thumbnail-pattern'
import {drawAtmosphereFog,drawLensFlare,drawParticles,drawPostGrade,drawSpeedlines,drawVolumetricRays} from './thumbnail-fx'

export type BlendMode='source-over'|'screen'|'lighter'|'overlay'|'multiply'
export type Layer={kind:'scene'|'text'|'image'|'art',name:string,x:number,y:number,size:number,angle:number,color:string,stroke:number,opacity:number,data?:string,art?:Art,index?:number,count?:number,seed?:number,slots?:string[],font?:string,fade?:number,glow?:number,glowColor?:string,flipX?:boolean,blend?:BlendMode,colorB?:string,extrude?:number,extrudeColor?:string,shadow?:number,shadowColor?:string,shot?:string}
export type Design={players?:Roster;a:string,b:string,rays:boolean,layers:Layer[],world?:World,blur?:number,brightness?:number,mode?:Mode,shot?:string,pattern?:'hearts',rayColor?:string,rayAngle?:number,rayStrength?:number,fog?:number,fogColor?:string,particles?:number,particleColor?:string,vignette?:number,bloom?:number,contrast?:number,saturate?:number,speedlines?:number,speedColor?:string,tintColor?:string,tintStrength?:number,sharpen?:number,flare?:number,flareColor?:string}
function layer(kind:Layer['kind'],name:string,x=960,y=540,size=100):Layer{
 return {kind,name,x,y,size,angle:0,color:'#ffffff',stroke:kind==='text'?12:0,opacity:100}
}
const presets=[
 ['Wald · Challenge','#fa5322','#250519','NUR EIN','BLOCK','#ffd734'],
 ['Frost · Challenge','#00ccff','#071039','NUR EIN','HERZ','#ff4768'],
 ['End · Loot','#be53ff','#170e39','ULTRA','SELTEN','#55fff3'],
 ['Speedrun','#ffca36','#782306','NEUER','REKORD','#8dff50'],
 ['Clean','#48536b','#15141d','','','#ffffff'],
 ['SMP · Inferno','#fa5322','#250519','LETZTER','KAMPF','#ffd734'],
 ['Diamantjagd','#1997ca','#111f38','DIAMANT','JAGD','#22ffff'],
 ['Gefängnis · Ausbruch','#e07828','#0d0b18','AUSBRUCH','TAG 100','#ff9d3b']
]
const creatorNames=[...new Set(creatorPresets.map(preset=>preset.creator))]
const englishPresetNames:Record<string,string>={
 'Wald · Challenge':'Forest Challenge','Frost · Challenge':'Frost Challenge','End · Loot':'End Loot','SMP · Inferno':'SMP Inferno',
 Diamantjagd:'Diamond Hunt','Gefängnis · Ausbruch':'Prison Break','100 Spieler':'100 Players','Crafting-Challenge':'Crafting Challenge',
 'Hardcore-Herzen':'Hardcore Hearts',Bossbar:'Boss Bar','Timer-Overlay':'Timer Overlay','Alle Drops':'All Drops','Spielerquiz':'Player Quiz',
 '0 vs. 48 Stunden':'0 vs. 48 Hours',Gefängnis:'Prison','Nether-Glut':'Nether Embers','End-Magie':'End Magic','Eis-Sturm':'Ice Storm','Ohne FX':'No Effects',
}
const englishWorldNames:Record<World,string>={
 Wald:'Forest',Skyblock:'Skyblock',Nether:'Nether',Eisberge:'Icebergs',End:'The End',Diamantmine:'Diamond Mine',Nachtstadt:'Night City',Gefängnis:'Prison',
}
const englishNotices:Record<string,string>={
 'Porträts konnten nicht gerendert werden. Über „+ Szene“ kannst du den aktuellen Render einsetzen.':'Portraits could not be rendered. Use “+ Scene” to insert the current render.',
 'Item-Texturen fehlen. Du kannst weiterhin eigene Bilder einsetzen.':'Item textures are missing. You can still add your own images.',
 'Blocktexturen fehlen. Der Farbverlauf bleibt aktiv.':'Block textures are missing. The gradient background remains active.',
}
const englishPresetText=[['JUST ONE','BLOCK'],['ONLY ONE','HEART'],['ULTRA','RARE'],['NEW','RECORD'],['',''],['FINAL','FIGHT'],['DIAMOND','HUNT'],['PRISON BREAK','DAY 100']]
const englishLayerNames:Record<string,string>={
 'Item-Ring':'Item Ring',Spieler:'Player',Moderation:'Host','Vorher links':'Before, left','Vorher rechts':'Before, right',
 'Nachher links':'After, left','Nachher rechts':'After, right',Pfeil:'Arrow',Startinventar:'Starting inventory',Endinventar:'Final inventory',
 '0 STUNDEN':'0 HOURS','48 STUNDEN':'48 HOURS','3D-Szene':'3D Scene',SPIELER:'PLAYERS','LETZTER ÜBERLEBT':'LAST PLAYER STANDING',
 'NUR 1':'ONLY 1',ENDERDRACHE:'ENDER DRAGON',BOSSFIGHT:'BOSS FIGHT',
}
function localizePresetLayers(design:Design,language:Language):Design{
 if(language==='de')return design
 return {...design,layers:design.layers.map(layer=>{
  const numbered=/^(Kandidat|Pult) (\d+)$/.exec(layer.name)
  const name=numbered?(numbered[1]==='Kandidat'?'Contestant ':'Podium ')+numbered[2]:englishLayerNames[layer.name]??layer.name
  return {...layer,name}
 })}
}
function template(i:number,language:Language='de'):Design{
 const [,a,b,germanTitle,germanSub,color]=presets[i]
 const [title,sub]=language==='en'?englishPresetText[i]:[germanTitle,germanSub]
 const right=i%2===0
 const x=right?540:1380
 const layers=[layer('scene',language==='en'?'3D Scene':'3D-Szene',title?(right?1410:510):960,555,title?121:100)]
 if(title)layers.push({...layer('text',title,x,400,93),angle:-6,colorB:'#dce8ff'},{...layer('text',sub,x+25,633,114),color,angle:-6,glow:28,glowColor:color})
 if(i===2){
  layers[0]={...layers[0],x:960,y:500,size:110,glow:36,glowColor:'#c56bff'}
  layers[1]={...layers[1],x:960,y:185,size:163,angle:0,color:'#ffe8ff',colorB:'#d796ff'}
  layers[2]={...layers[2],x:960,y:935,size:112,angle:0,glow:32,glowColor:'#55fff3'}
  layers.unshift(layers.splice(1,1)[0])
 }
 if(i===3){
  layers[0]={...layers[0],x:480,y:590,size:142,angle:12}
  layers[1]={...layers[1],x:1370,y:500,size:75,angle:7}
  layers[2]={...layers[2],x:1330,y:710,size:100,angle:7}
 }
 if(i===7){
  layers[0]={...layers[0],x:560,y:620,size:132,glow:34,glowColor:'#ff8c2b'}
  layers[1]={...layers[1],x:1320,y:340,size:86,angle:-4,color:'#fff4df',colorB:'#ffc878',glow:24,glowColor:'#ff9d3b'}
  layers[2]={...layers[2],x:1340,y:560,size:116,angle:-4,color:'#ffcf5c',colorB:'#ff6a1a',glow:34,glowColor:'#ff7b1a'}
  return {a,b,rays:true,rayColor:'#ffe6b0',rayAngle:30,rayStrength:64,fog:58,fogColor:'#baa586',particles:45,particleColor:'#ffd996',vignette:56,bloom:30,contrast:112,saturate:118,layers,world:'Gefängnis',blur:2,brightness:96}
 }
 const clean=i===4
 const fx=[
  {rays:true,rayColor:'#ffe19c',rayAngle:24,rayStrength:52,fog:28,fogColor:'#ffb87a',particles:34,particleColor:'#ffe38f',vignette:44,bloom:24,contrast:108,saturate:116},
  {rays:true,rayColor:'#a6f3ff',rayAngle:-22,rayStrength:46,fog:48,fogColor:'#8ee4ff',particles:40,particleColor:'#b8f6ff',vignette:46,bloom:26,contrast:110,saturate:115},
  {rays:true,rayColor:'#d380ff',rayAngle:0,rayStrength:54,fog:38,fogColor:'#6c2bb5',particles:52,particleColor:'#e29eff',vignette:52,bloom:34,contrast:112,saturate:120},
  {rays:true,rayColor:'#ffd275',rayAngle:-28,rayStrength:56,fog:24,fogColor:'#ff9947',particles:44,particleColor:'#ffe485',vignette:42,bloom:24,contrast:110,saturate:118},
  {rays:false,fog:0,particles:0,vignette:18,bloom:0,contrast:102,saturate:104},
  {rays:true,rayColor:'#ff8742',rayAngle:26,rayStrength:58,fog:50,fogColor:'#d4401c',particles:58,particleColor:'#ffaa4f',vignette:54,bloom:30,contrast:114,saturate:122},
  {rays:true,rayColor:'#73f7ff',rayAngle:-18,rayStrength:48,fog:34,fogColor:'#24b6d4',particles:42,particleColor:'#7efaff',vignette:46,bloom:26,contrast:110,saturate:116}
 ][i]
 return {a,b,...fx,layers,world:([worlds[0],worlds[3],worlds[4],worlds[1],undefined,worlds[2],worlds[5]])[i],blur:clean?4:3,brightness:clean?92:95}
}
const fxMoods:[string,Partial<Design>][]=[
 ['Basti-Pop',{rays:true,rayColor:'#ffe7ad',rayAngle:26,rayStrength:54,fog:16,fogColor:'#88c8ff',particles:28,particleColor:'#fff0a8',bloom:26,vignette:34,contrast:114,saturate:136,speedlines:0}],
 ['Gefängnis',{rays:true,rayColor:'#ffe6b0',rayAngle:32,rayStrength:68,fog:58,fogColor:'#baa586',particles:48,particleColor:'#ffd996',bloom:32,vignette:58,contrast:114,saturate:118,speedlines:0}],
 ['Nether-Glut',{rays:true,rayColor:'#ff8742',rayAngle:24,rayStrength:58,fog:54,fogColor:'#d4401c',particles:64,particleColor:'#ffaa4f',bloom:34,vignette:54,contrast:116,saturate:126,speedlines:18,speedColor:'#ff984f'}],
 ['End-Magie',{rays:true,rayColor:'#d380ff',rayAngle:0,rayStrength:54,fog:40,fogColor:'#6c2bb5',particles:56,particleColor:'#e29eff',bloom:36,vignette:52,contrast:114,saturate:124,speedlines:0}],
 ['Eis-Sturm',{rays:true,rayColor:'#d6f6ff',rayAngle:-24,rayStrength:62,fog:52,fogColor:'#bfe9ff',particles:58,particleColor:'#eafcff',bloom:28,vignette:46,contrast:112,saturate:112,speedlines:24,speedColor:'#dff6ff'}],
 ['Action',{rays:true,rayColor:'#ffffff',rayAngle:0,rayStrength:44,fog:0,particles:45,particleColor:'#ffe38f',bloom:28,vignette:42,contrast:116,saturate:130,speedlines:55,speedColor:'#ffffff'}],
 ['Ohne FX',{rays:false,fog:0,particles:0,bloom:0,vignette:18,contrast:102,saturate:104,speedlines:0}]
]

type BastiSpecial={name:string;build:()=>Design}
const bastiSpecials:BastiSpecial[]=[
 {name:'100 Spieler',build:()=>({
  a:'#ffb42e',b:'#202048',rays:true,rayColor:'#ffe7ad',rayAngle:26,rayStrength:66,fog:18,fogColor:'#8fbcff',particles:42,particleColor:'#ffe485',bloom:30,vignette:38,contrast:116,saturate:138,
  layers:[
   {...layer('scene','3D-Szene',610,600,138),glow:28,glowColor:'#eaf7ff'},
   {...layer('text','100',1410,348,154),color:'#ffffff',colorB:'#ffd54a',font:'Bebas Neue',stroke:14,angle:-4,glow:38,glowColor:'#ffcf4d',extrude:12},
   {...layer('text','SPIELER',1412,548,118),color:'#ffcf4d',font:'Bebas Neue',stroke:14,angle:-4,glow:26,glowColor:'#ff9d3b',extrude:9},
   {...layer('text','LETZTER ÜBERLEBT',1408,730,66),color:'#eaf7ff',font:'Bebas Neue',stroke:10,angle:-4}
  ]
 })},
 {name:'Crafting-Challenge',build:()=>({
  a:'#29c8ff',b:'#16143a',rays:true,rayColor:'#bdefff',rayAngle:-22,rayStrength:58,fog:26,fogColor:'#84d8ff',particles:36,particleColor:'#c6f7ff',bloom:28,vignette:40,contrast:114,saturate:128,
  layers:[
   {...layer('scene','3D-Szene',1320,590,132),glow:24,glowColor:'#d8f3ff'},
   {...layer('text','NUR 1',522,356,142),color:'#ffffff',colorB:'#9ef4ff',font:'Bebas Neue',stroke:15,angle:-5,glow:30,glowColor:'#61e8ff',extrude:12},
   {...layer('text','ITEM',522,536,150),color:'#ffe066',font:'Bebas Neue',stroke:15,angle:-5,glow:30,glowColor:'#ffb52e',extrude:12},
   {...layer('art','CRAFTING',520,716,104),art:'banner',color:'#0a8fce',angle:-5}
  ]
 })},
 {name:'Hardcore-Herzen',build:()=>({
  a:'#ff3f62',b:'#1c0b24',pattern:'hearts',rays:true,rayColor:'#ffd0dc',rayAngle:18,rayStrength:50,fog:24,fogColor:'#e38ba9',particles:34,particleColor:'#ffcfd8',bloom:32,vignette:46,contrast:116,saturate:132,
  layers:[
   {...layer('scene','3D-Szene',960,618,124),glow:30,glowColor:'#ffd0dc'},
   {...layer('text','HARDCORE',960,208,118),color:'#ffffff',colorB:'#ff9ab0',font:'Bebas Neue',stroke:14,angle:-3,glow:32,glowColor:'#ff4366',extrude:10},
   {...layer('text','♥ ♥ ♥',960,912,118),color:'#ff4061',font:'Bebas Neue',stroke:8,angle:0,glow:34,glowColor:'#ff2a50'}
  ]
 })},
 {name:'Bossbar',build:()=>({
  a:'#9a4bff',b:'#100820',rays:true,rayColor:'#d9a6ff',rayAngle:0,rayStrength:62,fog:34,fogColor:'#6c2bb5',particles:58,particleColor:'#e29eff',bloom:38,vignette:54,contrast:116,saturate:130,
  layers:[
   {...layer('scene','3D-Szene',960,594,130),glow:34,glowColor:'#d9a6ff'},
   {...layer('art','ENDERDRACHE',960,138,112),art:'banner',color:'#7a20c8',angle:-3},
   {...layer('text','BOSSFIGHT',960,944,104),color:'#ffffff',colorB:'#e0a6ff',font:'Bebas Neue',stroke:14,angle:-2,glow:30,glowColor:'#be53ff',extrude:10}
  ]
 })},
 {name:'Timer-Overlay',build:()=>({
  a:'#ffd34d',b:'#3a1608',rays:true,rayColor:'#ffe8a4',rayAngle:30,rayStrength:56,fog:22,fogColor:'#d89a55',particles:40,particleColor:'#ffe38f',bloom:28,vignette:42,contrast:114,saturate:126,
  layers:[
   {...layer('scene','3D-Szene',600,608,134),glow:26,glowColor:'#ffe8a4'},
   {...layer('art','10:00',1420,334,132),art:'badge',color:'#f01e28',angle:3},
   {...layer('text','TIMER',1420,566,142),color:'#ffffff',colorB:'#ffd34d',font:'Bebas Neue',stroke:15,angle:-4,glow:30,glowColor:'#ff9d3b',extrude:12},
   {...layer('text','CHALLENGE',1420,764,74),color:'#fff4df',font:'Bebas Neue',stroke:10,angle:-4}
  ]
 })}
]

const hexOk=(v:unknown)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
const optHex=(v:unknown)=>v===undefined||hexOk(v)
const optNum=(v:unknown)=>v===undefined||Number.isFinite(v)
const blends:BlendMode[]=['source-over','screen','lighter','overlay','multiply']
function valid(d?:Design){
 return d&&typeof d.rays==='boolean'&&hexOk(d.a)&&hexOk(d.b)&&
  optHex(d.rayColor)&&optHex(d.fogColor)&&optHex(d.particleColor)&&optHex(d.speedColor)&&optHex(d.tintColor)&&optHex(d.flareColor)&&
  [d.rayAngle,d.rayStrength,d.fog,d.particles,d.vignette,d.bloom,d.contrast,d.saturate,d.speedlines,d.tintStrength,d.sharpen,d.flare].every(optNum)&&
  Array.isArray(d.layers)&&d.layers.every(l=>
  l&&['scene','image','text','art'].includes(l.kind)&&typeof l.name==='string'&&hexOk(l.color)&&
  optHex(l.glowColor)&&optHex(l.colorB)&&optHex(l.extrudeColor)&&optHex(l.shadowColor)&&optNum(l.glow)&&optNum(l.extrude)&&optNum(l.shadow)&&(l.shot===undefined||typeof l.shot==='string')&&(l.flipX===undefined||typeof l.flipX==='boolean')&&(l.blend===undefined||blends.includes(l.blend))&&
  (l.kind!=='art'||(((d.mode&&Object.hasOwn(creators,d.mode))||['arrow','banner','badge','poster'].includes(l.art??''))&&typeof l.art==='string'&&
   (l.slots===undefined||Array.isArray(l.slots)&&l.slots.length===6&&l.slots.every(s=>typeof s==='string'))&&
   (l.index===undefined||Number.isInteger(l.index))&&(l.fade===undefined||Number.isFinite(l.fade))&&(l.count===undefined||Number.isInteger(l.count)&&l.count<=220&&l.count>0)))&&
  [l.size,l.x,l.y,l.angle,l.opacity,l.stroke].every(Number.isFinite)&&l.size>0&&
  (l.kind!=='image'&&(l.kind!=='scene'||l.data===undefined)||typeof l.data==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(l.data)))?d:template(0)
}
const cacheImage=async(src:string)=>{
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}
type Hit={index:number,m:DOMMatrix,w:number,h:number,img?:HTMLImageElement|HTMLCanvasElement|ImageBitmap}
let worldFilterCache:{key:string,world:HTMLCanvasElement,canvas:HTMLCanvasElement}|undefined
const hitSample=typeof document!=='undefined'?document.createElement('canvas').getContext('2d',{willReadFrequently:true}):null
function paint(canvas:HTMLCanvasElement,d:Design,images:Map<string,HTMLImageElement>,world?:HTMLCanvasElement,pack?:Pack,shot?:ImageBitmap){
 const c=canvas.getContext('2d')!
 const g=c.createRadialGradient(960,510,20,960,510,1120)
 g.addColorStop(0,d.a);g.addColorStop(1,d.b)
 c.fillStyle=g;c.fillRect(0,0,1920,1080)
 if(d.pattern==='hearts'&&!world)paintPixelHearts(c)
 if(pack?.background&&!world)c.drawImage(pack.background,0,0,1920,1080)
 if(world){
  const blur=Math.min(24,Math.max(0,Number(d.blur??4)))
  const bright=Math.min(200,Math.max(0,Number(d.brightness??92)))
  const contrast=Math.min(180,Math.max(50,Number(d.contrast??106)))
  const saturate=Math.min(200,Math.max(40,Number(d.saturate??125)))
  const key=`${blur}|${bright}|${contrast}|${saturate}`
  if(!worldFilterCache||worldFilterCache.world!==world||worldFilterCache.key!==key){
   const cached=worldFilterCache?.canvas??document.createElement('canvas')
   cached.width=1920;cached.height=1080
   const wc=cached.getContext('2d')!
   wc.clearRect(0,0,1920,1080)
   wc.filter=`blur(${blur}px) brightness(${bright}%) contrast(${contrast}%) saturate(${saturate}%)`
   wc.drawImage(world,-44,-25,2008,1130)
   wc.filter='none'
   worldFilterCache={key,world,canvas:cached}
  }
  c.drawImage(worldFilterCache.canvas,0,0)
 }
 if(d.rays)drawVolumetricRays(c,d.rayStrength??58,d.rayColor??'#ffe2a6',d.rayAngle??28)
 if((d.fog??0)>0)drawAtmosphereFog(c,d.fog??0,d.fogColor??'#c8b496')
 const hits:Hit[]=[]
 d.layers.forEach((l,index)=>{
  c.save()
  c.translate(l.x,l.y);c.rotate(l.angle*Math.PI/180);c.scale((l.flipX?-1:1)*l.size/100,l.size/100)
  c.globalAlpha=l.opacity/100
  c.globalCompositeOperation=l.blend??'source-over'
  const glowAmt=Math.max(0,l.glow??0)
  if(glowAmt>0){
   c.shadowColor=l.glowColor??(l.color||'#a855ff')
   c.shadowBlur=glowAmt*1.15
   c.shadowOffsetY=0
  }else{
   c.shadowColor='#080319a8';c.shadowBlur=22;c.shadowOffsetY=17
  }
  if(l.kind==='art'){
   if(pack||['arrow','banner','question','badge','podium','poster'].includes(l.art??'')){
    const m=c.getTransform().inverse()
    const [w,h,img]=drawArt(c,l,pack??{players:[],items:new Map()},d.mode??'quiz')
    if(w)hits.push({index,m,w,h,img})
   }
  }else if(l.kind==='text'){
   const fontPx=l.font==='Pixel'?160:l.font==='Anton'?210:l.font==='Bebas Neue'?230:215
   c.font=l.font==='Pixel'?'400 160px "Press Start 2P"':l.font==='Anton'?'400 210px Anton':l.font==='Bebas Neue'?'400 230px "Bebas Neue"':'900 215px Impact, "Arial Black", sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.lineJoin='round';c.lineWidth=l.stroke*2;c.strokeStyle='#100c1e'
   const lines=l.name.split('\n'),lineHeight=fontPx*1.04,totalHeight=lineHeight*lines.length
   const top=-(totalHeight-lineHeight)/2
   const w=Math.min(1680,Math.max(1,...lines.map(line=>c.measureText(line).width)))
   const drawLines=(mode:'fill'|'stroke',dx=0,dy=0)=>{
    lines.forEach((line,i)=>{
     if(!line)return
     const y=top+i*lineHeight+dy
     if(mode==='stroke')c.strokeText(line,dx,y,w)
     else c.fillText(line,dx,y,w)
    })
   }
   const extrude=Math.max(0,Math.round(l.extrude??6))
   const drop=Math.max(0,Math.min(100,l.shadow??0))
   if(drop>0){
    c.save();c.shadowColor=l.shadowColor??'#05030b';c.shadowBlur=drop*.34;c.shadowOffsetY=Math.max(2,drop*.24);c.shadowOffsetX=0
    c.fillStyle=l.shadowColor??'#05030b';drawLines('fill');c.restore()
   }
   if(extrude>0){
    c.save();c.shadowColor='transparent';c.fillStyle=l.extrudeColor??'#0d0917';c.strokeStyle=l.extrudeColor??'#0d0917'
    for(let s=extrude;s>=1;s--){
     if(l.stroke)drawLines('stroke',s*1.2,s*1.6)
     drawLines('fill',s*1.2,s*1.6)
    }
    c.restore()
   }
   if(l.stroke)drawLines('stroke')
   if(glowAmt>0){c.shadowBlur=glowAmt*.7;c.fillStyle=l.color;drawLines('fill')}
   c.shadowBlur=0;c.shadowOffsetY=0
   if(l.colorB){
    const tg=c.createLinearGradient(0,-totalHeight/2,0,totalHeight/2)
    tg.addColorStop(0,l.color);tg.addColorStop(1,l.colorB)
    c.fillStyle=tg
   }else c.fillStyle=l.color
   drawLines('fill')
   hits.push({index,m:c.getTransform().inverse(),w,h:Math.max(220,totalHeight)})
  }else{
   const img=l.kind==='scene'?(l.data?images.get(l.data):undefined)??(shot??images.get('scene')):images.get(l.data!)
   if(img){
    const ratio=Math.min(1920/img.width,1080/img.height),w=img.width*ratio,h=img.height*ratio
    c.drawImage(img,-w/2,-h/2,w,h)
    if(glowAmt>0){c.shadowBlur=0;c.drawImage(img,-w/2,-h/2,w,h)}
    hits.push({index,m:c.getTransform().inverse(),w,h,img})
   }
  }
  c.restore()
 })
 if((d.speedlines??0)>0)drawSpeedlines(c,d.speedlines??0,d.speedColor??'#ffffff')
 if((d.particles??0)>0)drawParticles(c,d.particles??0,d.particleColor??'#ffd580')
 if((d.flare??0)>0)drawLensFlare(c,d.flare??0,d.flareColor??d.rayColor??'#ffe2a6',d.rayAngle??28)
 drawPostGrade(c,canvas,d.vignette??(world?40:28),d.bloom??(world?20:10),d.tintColor,d.tintStrength,d.sharpen)
 return hits.reverse()
}

function applyBastiStyle(d:Design):Design{
 const isClean=!d.world&&d.layers.every(l=>l.kind==='scene')
 return {
  ...d,
  rays:isClean?d.rays:true,
  rayColor:d.rayColor??'#ffe7ad',
  rayAngle:d.rayAngle??26,
  rayStrength:Math.max(d.rayStrength??54,54),
  bloom:Math.max(d.bloom??22,26),
  vignette:Math.min(d.vignette??34,36),
  contrast:Math.max(d.contrast??106,114),
  saturate:Math.max(d.saturate??125,135),
  layers:d.layers.map(l=>l.kind==='scene'||l.art==='portrait'
   ?{...l,glow:Math.max(l.glow??0,26),glowColor:l.glowColor??'#d8f3ff'}
   :l.kind==='text'
    ?{...l,font:l.font??'Bebas Neue',stroke:Math.max(l.stroke,14),glow:Math.max(l.glow??0,22),glowColor:l.glowColor??l.color}
    :l)
 }
}

export function ThumbnailEditor({scene,design,bastiMode,capture,close,save,download,onSaveProject,language='de'}:{scene:Blob,design?:Design,bastiMode?:boolean,capture?:()=>Promise<Blob>,close:()=>void,save:(d:Design)=>void,download:(png:Blob)=>void,onSaveProject?:(d:Design,saveAs:boolean)=>void,language?:Language}){
 const t=(de:string,en:string)=>language==='en'?en:de
 const presetLabel=(name:string)=>t(name,englishPresetNames[name]??name)
 const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null)
 const [d,set]=useState(()=>{
  if(design)return valid(design)
  const base=template(0,language)
  return bastiMode?applyBastiStyle({...base,shot:'bastighg'}):base
 }),[selected,pick]=useState(d.layers.length-1)
 const [creator,selectCreator]=useState(creatorNames[0]??'')
 const [ready,setReady]=useState(false),[error,fail]=useState('')
 const images=useRef(new Map<string,HTMLImageElement>()),hits=useRef<Hit[]>([])
 const drag=useRef<{x:number,y:number,start:Design,index:number}|null>(null)
 const past=useRef<Design[]>([]),future=useRef<Design[]>([])
 const clipboard=useRef<Layer|null>(null)
 const [sceneBusy,setSceneBusy]=useState(false),[,setOverlayTick]=useState(0)
 const handleDrag=useRef<{kind:'scale'|'rotate',start:Design,index:number,cx:number,cy:number,startDist:number,startAngle:number,startRotation:number}|null>(null)
 const active=d.layers[selected]
 const currentDesign=useRef(d)
 currentDesign.current=d
 useEffect(()=>{
  const el=dialog.current!
  el.showModal()
  let live=true
  const url=URL.createObjectURL(scene)
  const sources=new Map([['scene',url]])
  for(const l of d.layers)if((l.kind==='image'||l.kind==='scene')&&l.data)sources.set(l.data,l.data)
  Promise.allSettled([...sources].map(async([key,src])=>[key,await cacheImage(src)] as const)).then(async list=>{
   await Promise.allSettled([document.fonts.load('90px Anton'),document.fonts.load('90px "Press Start 2P"'),document.fonts.load('90px "Bebas Neue"')])
   return list
  })
   .then(list=>{
    if(!live)return
    images.current=new Map(list.flatMap(result=>result.status==='fulfilled'?[result.value]:[]))
    if(!images.current.has('scene')){fail(t('Die 3D-Szene konnte nicht geöffnet werden.','Unable to open the 3D scene.'));return}
    if(images.current.size!==sources.size)fail(t('Ein Projektbild konnte nicht angezeigt werden. Die anderen Ebenen bleiben verfügbar.','A project image could not be displayed. The other layers are still available.'))
    setReady(true)
   })
   .catch(()=>{if(live)fail(t('Bild konnte nicht geladen werden. Bitte prüfe die Projektbilder.','Unable to load the image. Check the images in your project.'))})
  return ()=>{live=false;URL.revokeObjectURL(url);el.close()}
 },[scene])
 const cache=useRef(new Map<World,Promise<HTMLCanvasElement>>())
 const [backdrop,show]=useState<{name:World,image?:HTMLCanvasElement}>()
 const world=worlds.find(w=>w===d.world)
 const packs=useRef(new Map<Mode,Promise<Pack>>())
 const cachedRoster=useRef<Roster|undefined>(undefined)
 const roster=validRoster(d.players)?d.players:undefined
 const mode=d.mode&&Object.hasOwn(creators,d.mode)?d.mode:undefined
 const [art,setArt]=useState<{mode:Mode,roster?:Roster,pack?:Pack}>()
 const [shot,setShot]=useState<{id:string;roster?:Roster;image?:ImageBitmap}>()
 const shotQueue=useRef<Promise<void>>(Promise.resolve())
 const needsScene=d.layers.some(layer=>layer.kind==='scene'&&!layer.data)
 const shotId=needsScene?(d.shot??(roster&&Object.keys(roster).length?'current-scene':undefined)):undefined
 useEffect(()=>{
  const id=shotId
  if(!id)return
  let live=true
  let result:ImageBitmap|undefined
  shotQueue.current=shotQueue.current.then(async()=>{
   if(!live)return
   try{result=await renderCreatorShot(d.shot,roster)}catch{/* Use the existing scene image. */}
   if(live)setShot({id,roster,image:result})
   else result?.close()
  })
  return ()=>{live=false;result?.close();setShot(current=>current?.id===id?undefined:current)}
 },[d.shot,shotId,roster])
 const loading=(world&&backdrop?.name!==world)||(mode&&(mode!==art?.mode||art.roster!==roster))||(shotId&&(shot?.id!==shotId||shot.roster!==roster))
 const pack=art?.mode===mode&&art?.roster===roster?art?.pack:undefined
 const shotImage=shot?.id===shotId&&shot?.roster===roster?shot?.image:undefined
 useEffect(()=>{
  fail('')
  if(!mode)return
  let live=true
  if(cachedRoster.current!==roster){packs.current.clear();cachedRoster.current=roster}
  if(!packs.current.has(mode))packs.current.set(mode,resources(mode,roster))
  packs.current.get(mode)!.then(pack=>{if(live)setArt({mode,roster,pack})}).catch(e=>{
   packs.current.delete(mode)
   if(live){setArt({mode,roster});fail(t('Vorlage konnte nicht geladen werden. '+(e instanceof Error?e.message:'Minecraft Java prüfen.'),'Unable to load the template. Check your Minecraft Java installation.'))}
  })
  return ()=>{live=false}
 },[mode,roster])
 useEffect(()=>{
  if(!world)return
  let live=true
  if(!cache.current.has(world))cache.current.set(world,makeBackdrop(world))
  cache.current.get(world)!.then(image=>{if(live)show({name:world,image})}).catch(()=>{
   cache.current.delete(world)
   if(live)show({name:world})
  })
  return ()=>{live=false}
 },[world])
 useLayoutEffect(()=>{
  if(ready){
   hits.current=paint(canvas.current!,d,images.current,world&&backdrop?.name===world?backdrop.image:undefined,pack,shotImage)
   setOverlayTick(v=>v+1)
  }
 },[d,ready,backdrop,world,pack,shotImage])
 async function snapshotScene(){
  if(!capture||sceneBusy)return
  setSceneBusy(true)
  try{
   const data=await readFile(await capture())
   images.current.set(data,await cacheImage(data))
   const current=currentDesign.current
   if(active?.kind==='scene'&&current.layers[selected]===active)commit({...current,layers:current.layers.map((l,i)=>i===selected?{...l,data,shot:undefined}:l)},selected)
   else commit({...current,layers:[...current.layers,{...layer('scene',t('3D-Szene','3D Scene')),data}]},current.layers.length)
   fail('')
  }catch{fail(t('Die Szene konnte nicht neu gerendert werden.','Unable to render the scene again.'))}
  finally{setSceneBusy(false)}
 }
 function commit(next:Design,index=selected){
  past.current=[...past.current.slice(-59),currentDesign.current];future.current=[];currentDesign.current=next;set(next);pick(index)
 }
 function history(redo=false){
  const next=(redo?future:past).current.pop()
  if(next){(redo?past:future).current.push(d);set(next);pick(next.layers.length-1)}
 }
 function update(changes:Partial<Layer>){
  commit({...d,layers:d.layers.map((l,i)=>i===selected?{...l,...changes}:l)})
 }
 function add(l:Layer){commit({...d,layers:[...d.layers,l]},d.layers.length)}
 function saveTemplate(){
  try{downloadLayout(d)}catch{fail(t('Layout konnte nicht gespeichert werden.','Unable to save the layout.'))}
 }
 async function loadTemplate(file?:File){
  if(!file)return
  try{
   const next=await readLayout(file)
   if(valid(next)!==next)throw Error()
   for(const l of (next as Design).layers){
    if((l.kind==='image'||l.kind==='scene')&&l.data)images.current.set(l.data,await cacheImage(l.data))
   }
   commit(next,next.layers.length-1);fail('')
  }catch{fail(t('Ungültige Layoutdatei. Bitte eine gespeicherte Vorlage auswählen.','Invalid layout file. Choose a saved template.'))}
 }
 function duplicate(l:Layer){add({...l,x:l.x+55,y:l.y+55})}
 function move(delta:number){
  const layers=d.layers.slice(),i=selected+delta
  layers.splice(selected,1);if(delta)layers.splice(i,0,active)
  commit({...d,layers},delta?i:layers.length-1)
 }
 async function upload(file?:File){
  if(!file)return
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error()
   const data=await readFile(file)
   images.current.set(data,await cacheImage(data))
   add({...layer('image',file.name),data});fail('')
  }catch{fail(t('Bitte ein lesbares PNG, JPG oder WebP wählen.','Choose a readable PNG, JPG or WebP file.'))}
 }
 function point(e:React.PointerEvent<HTMLCanvasElement>){
  const rect=e.currentTarget.getBoundingClientRect()
  return new DOMPoint((e.clientX-rect.left)*1920/rect.width,(e.clientY-rect.top)*1080/rect.height)
 }
 function canvasPoint(clientX:number,clientY:number){
  const rect=canvas.current!.getBoundingClientRect()
  return {x:(clientX-rect.left)*1920/rect.width,y:(clientY-rect.top)*1080/rect.height}
 }
 const activeHit=active?hits.current.find(hit=>hit.index===selected):undefined
 const activeMatrix=activeHit?.m.inverse()
 const box=activeHit&&activeMatrix?[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy])=>new DOMPoint(activeHit.w/2*sx,activeHit.h/2*sy).matrixTransform(activeMatrix)):undefined
 const center=activeHit&&activeMatrix?new DOMPoint(0,0).matrixTransform(activeMatrix):undefined
 const topMid=box&&center?{x:(box[0].x+box[1].x)/2,y:(box[0].y+box[1].y)/2}:undefined
 const rotateHandle=topMid&&center?(()=>{
  const dx=topMid.x-center.x,dy=topMid.y-center.y,len=Math.hypot(dx,dy)||1
  return {x:topMid.x+dx/len*42,y:topMid.y+dy/len*42}
 })():undefined
 function startHandle(e:React.PointerEvent<SVGCircleElement>,kind:'scale'|'rotate'){
  if(!active||!activeHit||!center)return
  e.preventDefault();e.stopPropagation()
  const p=canvasPoint(e.clientX,e.clientY)
  handleDrag.current={kind,start:d,index:selected,cx:center.x,cy:center.y,
   startDist:Math.max(1,Math.hypot(p.x-center.x,p.y-center.y)),
   startAngle:Math.atan2(p.y-center.y,p.x-center.x),startRotation:active.angle}
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function moveHandle(e:React.PointerEvent<SVGCircleElement>){
  const hd=handleDrag.current
  if(!hd)return
  const p=canvasPoint(e.clientX,e.clientY),base=hd.start.layers[hd.index]
  if(!base)return
  const next=hd.kind==='scale'
   ?{...base,size:Math.max(5,Math.min(350,base.size*Math.hypot(p.x-hd.cx,p.y-hd.cy)/hd.startDist))}
   :(()=>{
     const raw=hd.startRotation+(Math.atan2(p.y-hd.cy,p.x-hd.cx)-hd.startAngle)*180/Math.PI
     return {...base,angle:Math.max(-180,Math.min(180,((raw+180)%360+360)%360-180))}
    })()
  set({...hd.start,layers:hd.start.layers.map((l,i)=>i===hd.index?next:l)})
 }
 function endHandle(e:React.PointerEvent<SVGCircleElement>){
  const hd=handleDrag.current
  handleDrag.current=null
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
  if(hd){
   past.current=[...past.current.slice(-59),hd.start];future.current=[]
   set(current=>current===hd.start?current:{...current})
  }
 }
 return <dialog className="thumb" ref={dialog} aria-label={t('Thumbnail-Studio','Thumbnail Studio')} onCancel={e=>{e.preventDefault();save(d)}}
 onKeyDown={e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
   e.preventDefault();e.stopPropagation()
   if(!e.repeat)onSaveProject?.(d,e.shiftKey)
   return
  }
  e.stopPropagation()
  if((e.target as HTMLElement).matches('input,select,textarea'))return
  const key=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){
   if(key==='z'||key==='y'){e.preventDefault();history(key==='y'||e.shiftKey)}
   if(key==='c'&&active){clipboard.current=active;e.preventDefault()}
   if(key==='v'&&clipboard.current){duplicate(clipboard.current);e.preventDefault()}
  }else if(key==='delete'&&active)move(0)
  else if(active&&['arrowup','arrowdown','arrowleft','arrowright'].includes(key)){
   e.preventDefault()
   const step=e.shiftKey?10:1
   update({x:active.x+(key==='arrowleft'?-step:key==='arrowright'?step:0),y:active.y+(key==='arrowup'?-step:key==='arrowdown'?step:0)})
  }
 }}>
 <header><strong>{t('Thumbnail-Studio','Thumbnail Studio')} <small> BETA</small></strong>
 <button onClick={()=>history()} disabled={!past.current.length} aria-label={t('Zurück','Undo')}><Undo2/></button>
 <button onClick={()=>history(true)} disabled={!future.current.length} aria-label={t('Wiederholen','Redo')}><Redo2/></button>
 <button onClick={close}>{t('Verwerfen','Discard')}</button>
 <button onClick={()=>save(d)}>{t('Übernehmen','Apply')}</button>
 <button className="primary" disabled={!ready||!!loading} onClick={()=>canvas.current!.toBlob(blob=>blob?download(blob):fail(t('PNG-Export fehlgeschlagen.','PNG export failed.')))}><Download/> {t('Thumbnail-PNG','Export thumbnail PNG')}</button></header>
 <div className="thumb-body"><section>
 <div className="thumb-templates" role="group" aria-label={t('Creator-Vorlagen','Creator presets')}>
 <select aria-label="Creator" value={creator} onChange={e=>selectCreator(e.target.value)}>{creatorNames.map(name=><option key={name}>{name}</option>)}</select>
 {creatorPresets.filter(preset=>preset.creator===creator).map(preset=><button key={preset.name} className="creator-card" onClick={()=>{
  const raw=localizePresetLayers(preset.create(),language)
  const next=bastiMode?applyBastiStyle(raw):raw
  commit({...next,players:d.players},next.layers.length-1)
 }}>{presetLabel(preset.name)}</button>)}
 </div>
 <div className="thumb-templates" role="group" aria-label={t('Allgemeine Vorlagen','General presets')}>{presets.map(([name,a,b],i)=><button key={name} style={{background:'linear-gradient(115deg,'+b+','+a+')'}} onClick={()=>{
  const raw=template(i,language)
  const next=bastiMode?applyBastiStyle(raw):raw
  commit({...next,players:d.players},next.layers.length-1)
 }}>{presetLabel(name)}</button>)}</div>
 {bastiMode&&<div className="thumb-templates basti-specials" role="group" aria-label={t('Basti-Specials','Basti specials')}>{bastiSpecials.map(special=><button key={special.name} className="basti-card" onClick={()=>{
  const next=applyBastiStyle(localizePresetLayers(special.build(),language))
  commit({...next,players:d.players},next.layers.length-1)
 }}>{presetLabel(special.name)}</button>)}</div>}
 <div className="thumb-canvas-wrap">
 <canvas ref={canvas} width="1920" height="1080" tabIndex={0} aria-label={t('Thumbnail-Arbeitsfläche','Thumbnail canvas')}
 onPointerDown={e=>{
  const p=point(e)
  const hit=hits.current.find(({m,w,h,img,index})=>{
   const {x,y}=p.matrixTransform(m)
   if(!d.layers[index]?.opacity||Math.abs(x)>w/2||Math.abs(y)>h/2)return false
   if(!img||!hitSample)return true
   hitSample.clearRect(0,0,1,1)
   hitSample.drawImage(img,(x/w+.5)*img.width,(y/h+.5)*img.height,1,1,0,0,1,1)
   return hitSample.getImageData(0,0,1,1).data[3]>15
  })
  if(hit){pick(hit.index);drag.current={x:p.x,y:p.y,start:d,index:hit.index};e.currentTarget.setPointerCapture(e.pointerId)}
 }}
 onPointerMove={e=>{
  const m=drag.current
  if(!m)return
  const p=point(e)
  set({...m.start,layers:m.start.layers.map((l,i)=>i===m.index?{...l,x:l.x+p.x-m.x,y:l.y+p.y-m.y}:l)})
 }}
 onWheel={e=>{
  if(!active)return
  e.preventDefault()
  const dir=e.deltaY<0?1:-1
  if(e.shiftKey)update({angle:Math.max(-180,Math.min(180,active.angle+dir*3))})
  else update({size:Math.max(5,Math.min(350,active.size+dir*5))})
 }}
 onLostPointerCapture={()=>{const m=drag.current;drag.current=null;if(m&&d!==m.start){past.current=[...past.current.slice(-59),m.start];future.current=[];set({...d})}}}/>
 {box&&rotateHandle&&ready&&<svg className="thumb-overlay" viewBox="0 0 1920 1080" aria-label={t('Ebenen-Transformierung','Layer transform')}>
  <polygon className="thumb-hitbox" points={box.map(p=>p.x+','+p.y).join(' ')}/>
  <line className="thumb-rotate-line" x1={topMid!.x} y1={topMid!.y} x2={rotateHandle.x} y2={rotateHandle.y}/>
  {box.map((p,i)=><circle key={i} className={'thumb-handle thumb-handle-'+i} cx={p.x} cy={p.y} r={11} role="button" aria-label={t('Ebene skalieren','Scale layer')}
   onPointerDown={e=>startHandle(e,'scale')} onPointerMove={moveHandle} onPointerUp={endHandle} onPointerCancel={endHandle}/>)}
  <circle className="thumb-rotate-handle" cx={rotateHandle.x} cy={rotateHandle.y} r={13} role="button" aria-label={t('Ebene drehen','Rotate layer')}
   onPointerDown={e=>startHandle(e,'rotate')} onPointerMove={moveHandle} onPointerUp={endHandle} onPointerCancel={endHandle}/>
 </svg>}
 </div>
 <p role="status">{error||(loading?t('Vorlage wird vorbereitet …','Preparing template…'):shotId&&!shotImage?t('Der neue Figurenrender ist nicht verfügbar. Der bisherige Szenenrender bleibt aktiv.','The new character render is unavailable. The previous scene render remains active.'):world&&!backdrop?.image?t('Blocktexturen nicht gefunden. Der Farbverlauf bleibt aktiv.','Block textures were not found. The gradient background remains active.'):pack?.notices?.length?pack.notices.map(notice=>t(notice,englishNotices[notice]??notice)).join(' '):!ready?t('Szene wird gerendert …','Rendering scene…'):t('1920 × 1080  ·  Ziehen = Position  ·  Mausrad = Größe (Umschalt = Drehen)  ·  Pfeiltasten = Feintuning','1920 × 1080  ·  Drag to move  ·  Wheel to scale (Shift to rotate)  ·  Arrow keys for fine adjustments'))}</p>
 </section>
 <aside>
 <div><button onClick={saveTemplate}>{t('Layout speichern','Save layout')}</button>
 <label className="thumb-file">{t('Layout laden','Load layout')}<input hidden type="file" accept=".rrlayout,.json" onChange={e=>{void loadTemplate(e.target.files?.[0]);e.target.value=''}}/></label></div>
 <ThumbnailPlayerPanel language={language} roster={roster??{}} count={mode==='quiz'?5:mode==='compare'?2:d.shot?1:2} onChange={(slot,skin)=>{
  const design=currentDesign.current
  const players={...(validRoster(design.players)?design.players:{})}
  if(skin)players[slot]=skin
  else delete players[slot]
  commit({...design,players:Object.keys(players).length?players:undefined})
 }}/>
 <h3>{t('Hintergrund','Background')}</h3>
 {bastiMode&&<button className="primary" onClick={()=>commit(applyBastiStyle(d))}>{t('Basti-Stil anwenden','Apply Basti style')}</button>}
 {d.pattern&&<button onClick={()=>commit({...d,pattern:undefined})}>{t('Herzmuster ausblenden','Hide heart pattern')}</button>}
 <select aria-label={t('Hintergrundkulisse','Backdrop')} value={world??''} onChange={e=>commit({...d,world:worlds.find(w=>w===e.target.value)})}><option value="">{mode==='compare'?t('Blumenwelt · Tag und Nacht','Flower world · Day and night'):t('Farbverlauf','Gradient')}</option>{worlds.map(w=><option key={w} value={w}>{t(w,englishWorldNames[w])}</option>)}</select>
 {world&&backdrop?.image&&<>
 <label>{t('Unschärfe','Blur')} · {d.blur??4} px<input type="range" min="0" max="24" value={d.blur??4} onChange={e=>commit({...d,blur:+e.target.value})}/></label>
 <label>{t('Helligkeit','Brightness')} · {d.brightness??92} %<input type="range" min="15" max="165" value={d.brightness??92} onChange={e=>commit({...d,brightness:+e.target.value})}/></label>
 </>}
 <div>{(!world||!backdrop?.image)&&(['a','b'] as const).map(k=><input key={k} type="color" aria-label={t('Verlauf','Gradient')+' '+k} value={d[k]} onChange={e=>commit({...d,[k]:e.target.value})}/>)}
 <label><input type="checkbox" checked={d.rays} onChange={()=>commit({...d,rays:!d.rays})}/> {t('Strahlen','Light rays')}</label></div>
 {d.rays&&<>
 <div className="fx-row"><label>{t('Strahlenfarbe','Light ray color')} <input type="color" aria-label={t('Strahlenfarbe','Light ray color')} value={d.rayColor??'#ffe2a6'} onChange={e=>commit({...d,rayColor:e.target.value})}/></label>
 <label>{t('Stärke','Intensity')} · {d.rayStrength??58} %<input type="range" min="10" max="100" value={d.rayStrength??58} onChange={e=>commit({...d,rayStrength:+e.target.value})}/></label></div>
 <label>{t('Lichtwinkel','Light angle')} · {d.rayAngle??28}°<input type="range" min="-55" max="55" value={d.rayAngle??28} onChange={e=>commit({...d,rayAngle:+e.target.value})}/></label>
 </>}
 <details className="fx-panel" open><summary>{t('Atmosphäre & Kino-FX','Atmosphere and cinematic effects')}</summary>
 <div className="fx-moods">{fxMoods.map(([label,patch])=><button key={label} onClick={()=>commit({...d,...patch})}>{presetLabel(label)}</button>)}</div>
 <div className="fx-row"><label>{t('Nebel','Fog')} · {d.fog??0} %<input type="range" min="0" max="100" value={d.fog??0} onChange={e=>commit({...d,fog:+e.target.value})}/></label>
 <input type="color" aria-label={t('Nebelfarbe','Fog color')} value={d.fogColor??'#c8b496'} onChange={e=>commit({...d,fogColor:e.target.value})}/></div>
 <div className="fx-row"><label>{t('Partikel','Particles')} · {d.particles??0} %<input type="range" min="0" max="100" value={d.particles??0} onChange={e=>commit({...d,particles:+e.target.value})}/></label>
 <input type="color" aria-label={t('Partikelfarbe','Particle color')} value={d.particleColor??'#ffd580'} onChange={e=>commit({...d,particleColor:e.target.value})}/></div>
 <div className="fx-row"><label>{t('Speedlines','Speed lines')} · {d.speedlines??0} %<input type="range" min="0" max="100" value={d.speedlines??0} onChange={e=>commit({...d,speedlines:+e.target.value})}/></label>
 <input type="color" aria-label={t('Speedline-Farbe','Speed line color')} value={d.speedColor??'#ffffff'} onChange={e=>commit({...d,speedColor:e.target.value})}/></div>
 <label>Bloom / Glow · {d.bloom??(world?20:10)} %<input type="range" min="0" max="100" value={d.bloom??(world?20:10)} onChange={e=>commit({...d,bloom:+e.target.value})}/></label>
 <label>Vignette · {d.vignette??(world?40:28)} %<input type="range" min="0" max="100" value={d.vignette??(world?40:28)} onChange={e=>commit({...d,vignette:+e.target.value})}/></label>
 <div className="fx-row"><label>{t('Tint','Tint')} · {d.tintStrength??0} %<input type="range" min="0" max="100" value={d.tintStrength??0} onChange={e=>commit({...d,tintStrength:+e.target.value})}/></label>
 <input type="color" aria-label={t('Tintfarbe','Tint color')} value={d.tintColor??'#ffb35c'} onChange={e=>commit({...d,tintColor:e.target.value})}/></div>
 <label>{t('Klarheit / Schärfe','Clarity / sharpness')} · {d.sharpen??0} %<input type="range" min="0" max="100" value={d.sharpen??0} onChange={e=>commit({...d,sharpen:+e.target.value})}/></label>
 <div className="fx-row"><label>Lens Flare · {d.flare??0} %<input type="range" min="0" max="100" value={d.flare??0} onChange={e=>commit({...d,flare:+e.target.value})}/></label>
 <input type="color" aria-label={t('Flare-Farbe','Flare color')} value={d.flareColor??'#ffe2a6'} onChange={e=>commit({...d,flareColor:e.target.value})}/></div>
 {world&&backdrop?.image&&<>
 <label>{t('Kontrast','Contrast')} · {d.contrast??106} %<input type="range" min="60" max="160" value={d.contrast??106} onChange={e=>commit({...d,contrast:+e.target.value})}/></label>
 <label>{t('Sättigung','Saturation')} · {d.saturate??125} %<input type="range" min="40" max="180" value={d.saturate??125} onChange={e=>commit({...d,saturate:+e.target.value})}/></label>
 </>}
 </details>
 <h3>{t('Ebenen','Layers')}</h3>
 {d.shot&&<button onClick={()=>commit({...d,shot:undefined})}>{t('Aktuelle 3D-Szene verwenden','Use current 3D scene')}</button>}
 <div><button onClick={()=>add(layer('text','TEXT'))}>+ Text</button>
 <label className="thumb-file"><ImagePlus/> {t('Bild','Image')}<input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label>
 <button onClick={()=>add(layer('scene',t('3D-Szene','3D Scene')))}>{t('+ Szene','+ Scene')}</button>
 {capture&&<button disabled={sceneBusy} onClick={()=>void snapshotScene()}>{sceneBusy?t('Szene wird gerendert …','Rendering scene…'):t('Szene neu rendern','Render scene again')}</button>}</div>
 <div><button onClick={()=>add({...layer('art',t('Pfeil','Arrow')),art:'arrow',color:'#ff1017'})}>{t('+ Pfeil','+ Arrow')}</button>
 <button onClick={()=>add({...layer('art',t('48 STUNDEN','48 HOURS')),art:'banner',color:'#ec170a',angle:-3})}>+ Banner</button>
 <button onClick={()=>add({...layer('art','1'),art:'badge',color:'#005aff'})}>{t('+ Zahl','+ Number')}</button></div>
 <nav>{d.layers.map((l,i)=><button key={i} aria-pressed={selected===i} onClick={()=>pick(i)}>{l.name||'Text'}</button>).reverse()}</nav>
 {active&&<>
 <div><button aria-label={t('Nach vorne','Move forward')} disabled={selected===d.layers.length-1} onClick={()=>move(1)}><ArrowUp/></button>
 <button aria-label={t('Nach hinten','Move backward')} disabled={selected===0} onClick={()=>move(-1)}><ArrowDown/></button>
 <button aria-label={t('Ebene duplizieren','Duplicate layer')} onClick={()=>duplicate(active)}><Copy/></button>
 <button aria-label={t('Ebene spiegeln','Flip layer horizontally')} aria-pressed={!!active.flipX} onClick={()=>update({flipX:!active.flipX})}><FlipHorizontal2/></button>
 <button aria-label={t('Ebene löschen','Delete layer')} onClick={()=>move(0)}><Trash2/></button>
 <button onClick={()=>update({x:960,y:540})}>{t('Zentrieren','Center')}</button></div>
 {active.kind==='scene'&&capture&&<div className="fx-row"><button disabled={sceneBusy} onClick={()=>void snapshotScene()}>{sceneBusy?t('Szene wird gerendert …','Rendering scene…'):t('Aufnahme für diese Ebene','Capture this layer')}</button>{active.data&&<button onClick={()=>update({data:undefined,shot:undefined})}>{t('Aktuelle 3D-Szene','Current 3D scene')}</button>}</div>}
 {(active.kind==='text'||active.art==='banner')&&<select aria-label={t('Schrift','Font')} value={active.font??(active.art?'Bebas Neue':'Impact')} onChange={e=>update({font:e.target.value})}><option>Bebas Neue</option><option>Impact</option><option>Anton</option><option value="Pixel">Press Start 2P</option></select>}
 {active.art==='arrow'&&<label>{t('Weicher Verlauf','Soft fade')} · {active.fade??115} px<input type="range" min="0" max="460" value={active.fade??115} onChange={e=>update({fade:+e.target.value})}/></label>}
 {(active.kind==='text'||['badge','question','banner','poster'].includes(active.art??''))&&(active.kind==='text'
  ?<textarea aria-label={t('Titeltext','Title text')} rows={2} value={active.name} onChange={e=>update({name:e.target.value})} placeholder={t('Text · Enter für neue Zeile','Text · Enter for a new line')}/>
  :<input aria-label={t('Titeltext','Title text')} type="text" value={active.name} onChange={e=>update({name:e.target.value})}/>)}
 {(active.kind==='text'||['badge','question','banner','podium','arrow','poster'].includes(active.art??''))&&<div className="fx-row"><label>{t('Farbe','Color')} <input aria-label={t('Ebenenfarbe','Layer color')} type="color" value={active.color} onChange={e=>update({color:e.target.value})}/></label>{active.kind==='text'&&<label><input type="checkbox" checked={!!active.colorB} onChange={e=>update({colorB:e.target.checked?'#ffd166':undefined})}/> {t('Verlauf','Gradient')} {active.colorB&&<input type="color" aria-label={t('Textverlauf','Text gradient')} value={active.colorB} onChange={e=>update({colorB:e.target.value})}/>}</label>}</div>}
 {active.art==='portrait'&&pack&&<label>{t('Figur auswählen','Select character')}<select aria-label={t('Figur auswählen','Select character')} value={active.index} onChange={e=>update({index:+e.target.value})}>{pack.players.map((_,i)=><option key={i} value={i}>{t('Figur','Character')} {i+1}</option>)}</select></label>}
 {active.art==='ring'&&<><label>Items · {active.count}<input type="range" min="10" max="160" value={active.count} onChange={e=>update({count:+e.target.value})}/></label><button onClick={()=>update({seed:Math.floor(Math.random()*100000)})}>{t('Neu mischen','Shuffle')}</button></>}
 {active.art==='inventory'&&pack&&active.slots?.map((slot,i)=>{
  const [name,n]=slot.split(':')
  const replace=(value:string)=>update({slots:active.slots!.map((s,j)=>i===j?value:s)})
  return <div key={i} className="inventory-row"><select aria-label={t('Platz','Slot')+' '+(i+1)} value={name} onChange={e=>replace(e.target.value)}><option value="">{t('Leer','Empty')}</option>{[...pack.items.keys()].sort((a,b)=>itemLabel(a,language).localeCompare(itemLabel(b,language),language)).map(k=><option key={k} value={k}>{itemLabel(k,language)}</option>)}</select><input aria-label={t('Menge','Quantity')+' '+(i+1)} type="number" min="1" max="999" value={n??''} placeholder="1" onChange={e=>replace(name+(e.target.value?':'+e.target.value:''))}/></div>
 })}
 {([['size',t('Größe','Size'),1,350],['angle',t('Drehung','Rotation'),-180,180],['opacity',t('Deckkraft','Opacity'),0,100],['stroke',t('Kontur','Outline'),0,30]] as const).map(([k,name,min,max])=>k==='stroke'&&active.kind!=='text'?null:<label key={k}>{name} · {active[k]}<input type="range" min={min} max={max} value={active[k]} onChange={e=>update({[k]:Number(e.target.value)})}/></label>)}
 {active.kind==='text'&&<>
  <div className="fx-row"><label>{t('3D-Tiefe','3D depth')} · {active.extrude??6} px<input type="range" min="0" max="24" value={active.extrude??6} onChange={e=>update({extrude:+e.target.value})}/></label>
  <input type="color" aria-label={t('Tiefenfarbe','Depth color')} value={active.extrudeColor??'#0d0917'} onChange={e=>update({extrudeColor:e.target.value})}/></div>
  <div className="fx-row"><label>{t('Textschatten','Text shadow')} · {active.shadow??0} %<input type="range" min="0" max="100" value={active.shadow??0} onChange={e=>update({shadow:+e.target.value})}/></label>
  <input type="color" aria-label={t('Schattenfarbe','Shadow color')} value={active.shadowColor??'#05030b'} onChange={e=>update({shadowColor:e.target.value})}/></div>
 </>}
 <div className="fx-row"><label>{t('Leuchten','Glow')} · {active.glow??0}<input type="range" min="0" max="100" value={active.glow??0} onChange={e=>update({glow:+e.target.value})}/></label>
 <input type="color" aria-label={t('Leuchtfarbe','Glow color')} value={active.glowColor??'#a855ff'} onChange={e=>update({glowColor:e.target.value})}/></div>
 <label>{t('Mischmodus','Blend mode')} <select aria-label={t('Mischmodus','Blend mode')} value={active.blend??'source-over'} onChange={e=>update({blend:e.target.value as BlendMode})}><option value="source-over">Normal</option><option value="screen">{t('Aufhellen (Screen)','Screen')}</option><option value="lighter">{t('Additiv (Glow)','Additive (Glow)')}</option><option value="overlay">{t('Überlagern (Overlay)','Overlay')}</option><option value="multiply">{t('Multiplizieren','Multiply')}</option></select></label>
 </>}
 </aside></div>
 </dialog>
}

