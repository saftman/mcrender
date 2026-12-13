import type {Design,Layer} from './thumbnail-editor'
import {drawBadge,drawQuestion,drawPodium} from './quiz-art'
import {drawArrow,drawInventory,drawRing,loadArtItems} from './item-art'
import {makeComparison} from './compare-art'
import {portraits} from './portrait-art'
import {useStudio} from './store'
import {withThumbnailPlayers,type Roster} from './thumbnail-roster'
import './fonts.css'
import {loadGlyphs,chain} from './glyphs'

export const creators={ring:'Alle Drops',quiz:'Spielerquiz',compare:'0 vs. 48 Stunden'}
export type Mode=keyof typeof creators
export type Art='portrait'|'ring'|'inventory'|'arrow'|'question'|'badge'|'podium'|'banner'|'poster'
export type Pack={players:HTMLCanvasElement[],items:Map<string,HTMLImageElement>,background?:HTMLCanvasElement,notices?:string[]}
export async function resources(mode:Mode,roster:Roster={}):Promise<Pack>{
 const actors=withThumbnailPlayers(useStudio.getState().project.actors.filter(a=>a.visible),roster)
 const [figures,icons,scenery]=await Promise.allSettled([
  portraits(actors,mode),
  mode==='quiz'?new Map<string,HTMLImageElement>():loadArtItems(),
  mode==='compare'?makeComparison():undefined,
  document.fonts.load('90px "Press Start 2P"'),document.fonts.load('90px Anton'),document.fonts.load('90px "Bebas Neue"'),loadGlyphs()
 ])
 const players=figures.status==='fulfilled'?figures.value:[]
 const items=icons.status==='fulfilled'?icons.value:new Map<string,HTMLImageElement>()
 const background=scenery.status==='fulfilled'?scenery.value:undefined
 const notices:string[]=[]
 if(!players.length)notices.push('Porträts konnten nicht gerendert werden. Über „+ Szene“ kannst du den aktuellen Render einsetzen.')
 if(mode!=='quiz'&&!items.size)notices.push('Item-Texturen fehlen. Du kannst weiterhin eigene Bilder einsetzen.')
 if(mode==='compare'&&!background)notices.push('Blocktexturen fehlen. Der Farbverlauf bleibt aktiv.')
 return {players,items,background,notices}
}
const art=(shape:Art,name:string,x:number,y:number,color='#ffffff',size=100,angle=0):Layer=>({
 kind:'art',art:shape,name,x,y,color,size,angle,stroke:0,opacity:100
})
const player=(index:number,name:string,x:number,y:number,height:number,angle=0):Layer=>({
 ...art('portrait',name,x,y,'#ffffff',height/10,angle),index
})
export function creatorDesign(mode:Mode):Design{
 const layers:Layer[]=[]
 if(mode==='ring'){
  layers.push({...art('ring','Item-Ring',960,540),count:98,seed:23},player(0,'Spieler',907,450,339,1))
 }else if(mode==='quiz'){
  const colors=['#fa1014','#005afe','#ffb900','#03d51a']
  colors.forEach((color,i)=>{
   const x=[784,1075,1363,1656][i]
   layers.push(player(i+1,'Kandidat '+(i+1),x,514+i*12,514+i*14),
    art('podium','Pult '+(i+1),x-30,655+i*24,color,98+i*4,2+i*.55),
    art('badge',String(i+1),x,124,color,109))
  })
  layers.push(player(0,'Moderation',273,959,1905,1),art('question','?',625,899,'#ff1111',104,-1))
 }else{
  layers.push(player(0,'Vorher links',254,549,802,-1),player(1,'Vorher rechts',703,561,782,1),
   player(2,'Nachher links',1214,549,802,-1),player(3,'Nachher rechts',1657,561,782,1),
   art('arrow','Pfeil',965,858,'#ff1017'),
   {...art('inventory','Startinventar',461,842,'#ffffff',106,2),slots:['Verrottetes Fleisch','Löwenzahn:7','','Block:4','','Holzhacke']},
   {...art('inventory','Endinventar',1465,842,'#ffffff',106,2),slots:['Netheritspitzhacke','Diamantblock:51','Totem','Netherstern:51','Goldblock:44','Goldener Apfel']},
   art('banner','0 STUNDEN',476,88,'#e4080e',96,-3),
   art('banner','48 STUNDEN',1430,88,'#51cd05',96,-3))
 }
 const fx=mode==='ring'
  ?{rays:true,rayColor:'#ffe19c',rayAngle:24,rayStrength:54,fog:22,fogColor:'#9a7448',particles:42,particleColor:'#ffe38f',bloom:28,vignette:38,contrast:110,saturate:120}
  :mode==='quiz'
   ?{rays:true,rayColor:'#cfe8ff',rayAngle:-16,rayStrength:50,fog:18,fogColor:'#8396c8',particles:28,particleColor:'#eaf4ff',bloom:26,vignette:32,contrast:108,saturate:112}
   :{rays:true,rayColor:'#ffd7a1',rayAngle:20,rayStrength:48,fog:20,fogColor:'#7d8fa8',particles:34,particleColor:'#ffe7b0',bloom:24,vignette:34,contrast:108,saturate:112}
 const lit=layers.map(layer=>layer.art==='portrait'?{...layer,glow:18,glowColor:'#d8f3ff'}:layer)
 return {mode,a:'#ffffff',b:mode==='quiz'?'#d1d1d1':'#e6e6e6',...fx,layers:lit}
}
type C=CanvasRenderingContext2D
export function drawArt(c:C,l:Layer,pack:Pack,mode:Mode):[number,number,HTMLCanvasElement?]{
 c.shadowColor='transparent';c.shadowOffsetY=0;c.shadowBlur=0
 switch(l.art){
 case 'portrait':{
  const face=pack.players[l.index??0]
  if(!face)return [0,0]
  const w=1000*face.width/face.height
  if(mode==='ring'){
   c.save();c.translate(0,490);c.transform(1,0,-.27,-.46,0,0);c.globalAlpha*=.21
   c.filter='grayscale(1) brightness(.46) blur(1px)'
   c.drawImage(face,-w/2,-1000,w,1000);c.restore()
   c.save();c.translate(0,496);c.scale(w*.38,128)
   const shade=c.createRadialGradient(0,0,0,0,0,1)
   shade.addColorStop(0,'#1c152596');shade.addColorStop(1,'#1c152500')
   c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore()
  }
  c.shadowBlur=14;c.shadowColor='#08051477';c.shadowOffsetY=12
  c.drawImage(face,-w/2,-500,w,1000)
  if(mode==='ring'&&chain){
   c.save();c.imageSmoothingEnabled=false;c.shadowColor='transparent'
   for(const side of [-1,1]){
    const x=side*w*.418,y=side<0?-38:-66
    c.save();c.translate(x,y)
    const dx=side<0?-502:501,dy=side<0?300:558
    const length=Math.hypot(dx,dy)
    // Both chain ends rest on the same floor as their projected shadows.
    c.save();c.strokeStyle='#2520313d';c.lineWidth=28
    c.beginPath();c.moveTo(dx,dy);c.lineTo((500-y)*.27,500-y+(500-y)*.46);c.stroke();c.restore()
    c.save();c.rotate(-Math.atan2(dx,dy))
    for(let i=0;i<6;i++)c.drawImage(chain,0,0,6,16,-18,i*length/6,36,length/6+1)
    c.restore()
    c.rotate(side*.42)
    for(let i=-1;i<=1;i++)c.drawImage(chain,0,0,6,16,i*38-26,-85,63,174)
    c.restore()
   }
   c.restore()
  }
  return [w,1000,face]
 }
 case 'badge':drawBadge(c,l.color,l.name);return [180,180]
 case 'podium':drawPodium(c,l.color);return [210,344]
 case 'question':c.transform(1,0,-.045,1.22,0,0);drawQuestion(c,l.color,l.name);return [480,271]
 case 'arrow':drawArrow(c,l.color,l.fade);return [550,230]
 case 'inventory':drawInventory(c,pack.items,l.slots??[]);return [450,330]
 case 'ring':drawRing(c,pack.items,l.count??100,l.seed??42);return [1920,1080]
 case 'poster':{
  const paper=c.createRadialGradient(0,-37,25,0,0,215)
  paper.addColorStop(0,'#ffe7b9');paper.addColorStop(.8,'#c28754');paper.addColorStop(1,'#75412d')
  c.shadowColor='#080012aa';c.shadowBlur=27;c.shadowOffsetY=14
  c.fillStyle=paper;c.fillRect(-142,-186,284,372)
  c.shadowColor='transparent'
  c.strokeStyle='#5e332aaa';c.lineWidth=4;c.strokeRect(-128,-173,256,346)
  c.fillStyle='#422020';c.font='400 66px Anton';c.textBaseline='top';c.textAlign='center'
  c.fillText(l.name,0,-160,231)
  c.fillStyle=l.color;c.fillRect(-75,-51,150,119);c.fillRect(-105,70,210,61)
  c.fillStyle='#f9d59b';c.fillRect(-43,-9,20,16);c.fillRect(23,-9,20,16)
  return [284,372]
 }
 case 'banner':{
  c.fillStyle='#191212';c.shadowColor='#0009';c.shadowBlur=14;c.shadowOffsetY=11
  c.fillRect(-250,-68,500,136);c.shadowColor='transparent'
  c.fillStyle=l.color;c.fillRect(-245,-63,490,126)
  const g=c.createLinearGradient(0,-62,0,62)
  g.addColorStop(0,'#ffffff44');g.addColorStop(.45,'#ffffff00');g.addColorStop(1,'#0000006e')
  c.fillStyle=g;c.fillRect(-245,-63,490,126)
  c.font=l.font==='Anton'?'400 93px Anton':l.font==='Impact'?'900 103px Impact':l.font==='Pixel'?'400 72px "Press Start 2P"':'400 109px "Bebas Neue", Anton, Impact, sans-serif'
  c.textAlign='center';c.textBaseline='alphabetic'
  const m=c.measureText(l.name),y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  c.lineWidth=3;c.strokeStyle='#260300';c.strokeText(l.name,4,y+6,443)
  c.fillStyle='#230500';c.fillText(l.name,4,y+6,443);c.fillStyle=c.strokeStyle='white'
  c.strokeText(l.name,0,y,443);c.fillText(l.name,0,y,443)
  return [500,136]
 }
 default:return [0,0]
 }
}
