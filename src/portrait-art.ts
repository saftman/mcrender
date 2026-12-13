import { makeActor,makeLight,type Actor,type Camera,type Pose } from './model'
import { decodeSkin,defaultSkin } from './skins'
import { defaultLook,Viewport } from './render'

type Mode='quiz'|'compare'|'ring'
const colors=['#141418','#97121c','#1d3d97','#d6a00a','#07743a']

// Work on a private copy. Project faces, hands and model widths stay intact.
async function wardrobe(source:Actor|undefined,mode:Mode,index:number){
 const src=source?.skin?(await decodeSkin(source.skin)).canvas:defaultSkin
 const atlas=document.createElement('canvas')
 atlas.width=atlas.height=src.width
 const c=atlas.getContext('2d')!
 c.drawImage(src,0,0)
 c.scale(src.width/64,src.width/64)
 const paint=(color:string,x:number,y:number,w:number,h:number)=>{
  c.fillStyle=color;c.fillRect(x,y,w,h)
 }
 if(!source?.skin){
  const blue=mode==='compare'?index===1:index===0
  const slime=mode==='quiz'&&index===4
  const hair=blue?'#0c3571':mode==='compare'?'#f8cb30':['','#442813','#763728','#f2d121','#a1ea9c'][index]
  const face=blue?'#c5c6c8':slime?'#ace9ad':mode==='quiz'&&index===2?'#e1b09b':'#cf8753'
  c.clearRect(32,0,32,16)
  paint(face,0,0,32,16)
  paint(hair,0,0,32,10)
  paint(hair,0,9,8,3);paint(hair,16,9,16,3)
  paint(hair,40,0,8,8);paint(hair,32,8,32,2)
  for(let u=0;u<32;u+=2)paint(u%6?'#0000001a':'#ffffff21',32+u,8,2,1)
  paint(hair,40,10,1,1);paint(hair,47,10,1,1)
  for(const x of [9,13]){
   paint(slime?'#152316':'#fff',x,12,2,1)
   paint(slime?'#152316':blue?'#51bad7':mode==='compare'?'#3074c8':'#3a271b',x+(x===9?0:1),12,1,1)
  }
  if(slime)paint('#152316',9,13,6,1)
  else if(!blue)paint('#74351e',11,14,2,1)
  for(const [x,y] of [[40,16],[32,48]]){
   paint(face,x+8,y,4,4);paint(face,x,y+12,16,4)
  }
 }
 const quiz=mode==='quiz',compare=mode==='compare',host=quiz&&!index
 const jacket=quiz?colors[index]:compare?(index?'#197536':'#155228'):'#151925'
 const sleeve=compare?'#e7e9ef':jacket
 const accent=host?'#d41a22':compare?'#62ef75':quiz?'#faf8ed':'#3085ec'
 for(const [x,y,w] of [[16,32,24],[40,32,16],[48,48,16]])c.clearRect(x,y,w,16)
 paint(jacket,16,16,24,16)
 paint('#00000044',16,20,4,12)
 paint('#00000033',28,20,4,12)
 paint('#ffffff24',20,20,1,11)
 paint('#00000033',16,30,24,2)
 if(compare){
  paint('#101b1a',20,20,1,12);paint('#101b1a',27,20,1,12)
  paint('#f4f4f4',22,20,4,2);paint('#00000021',24,22,1,9)
  paint('#072b1a',21,36,1,12);paint('#072b1a',26,36,1,12)
  paint('#102419',20,31,8,1)
 }else{
  paint('#eeeeec',22,20,4,6);paint('#eff0f0',23,26,2,4)
  paint('#35363a',23,21,1,9)
  // Shaded lapels and raised bow tie are part of the skin's relief layer.
  for(let i=0;i<3;i++){
   paint('#0808109c',20+i,20+i*2,1,3)
   paint('#0808109c',27-i,20+i*2,1,3)
  }
  paint(accent,21,36,6,1);paint(accent,21,37,2,1);paint(accent,25,37,2,1)
  paint('#00000055',23,36,2,1);paint('#ffffff36',21,36,1,1);paint('#ffffff36',26,36,1,1)
  paint('#373a40',24,26,1,1);paint('#373a40',24,29,1,1)
  paint('#12131a',20,31,8,1);paint('#9e9689',23,31,2,1)
 }
 const width=source?.model==='slim'?3:4
 for(const [x,y,oy,ox] of [[40,16,32,40],[32,48,48,48]]){
  const span=8+2*width
  paint(sleeve,x+4,y,width,4)
  if(compare&&!index&&!source?.skin)paint('#d69872',x,y+9,span,3)
  paint(sleeve,x,y+4,span,compare&&!index?5:10)
  paint('#00000021',x,y+4,4,compare&&!index?5:10)
  paint('#ffffff2c',x+4,y+4,width,1)
  paint('#08090e26',x+4,y+5,1,compare&&!index?3:7)
  paint(compare?'#bac1c8':'#eeeeec',ox,oy+(compare&&!index?8:13),span,1)
 }
 if(!source?.skin){
  for(const [x,y] of [[0,16],[16,48]]){
   paint(compare?'#1e2d21':'#17171b',x,y,16,16)
   paint('#ffffff10',x+5,y+4,2,8)
   paint(compare?'#50341f':'#13141b',x,y+13,16,3)
  }
 }
 return atlas.toDataURL()
}

function pose(mode:Mode,i:number):Pose{
 if(mode==='ring')return {torso:[0,34,0],head:[-20,-29,0],armL:[-16,0,52],armR:[-29,0,-72],legL:[0,0,2],legR:[0,0,-2]}
 if(mode==='compare')return i?
  {torso:[-4,-28,-2],head:[-8,20,-2],armL:[-10,0,12],armR:[18,0,-24],legL:[-13,0,13],legR:[11,0,-14]}:
  {torso:[-4,26,2],head:[-6,-16,3],armL:[16,0,21],armR:[-9,0,-10],legL:[8,0,9],legR:[-13,0,-11]}
 if(!i)return {torso:[-4,38,-8],head:[-2,-10,11],armL:[-18,0,8],armR:[-37,0,-7],legL:[-12,0,10],legR:[12,0,-11]}
 return {torso:[1,10-i*4,0],head:[-3,-7+i*2,i%2?2:-2],armL:[-10-i*3,0,7],armR:[-23+i*3,0,-8],legL:[0,0,6],legR:[0,0,-6]}
}

async function trim(blob:Blob){
 const bitmap=await createImageBitmap(blob)
 const canvas=document.createElement('canvas')
 const w=canvas.width=bitmap.width,h=canvas.height=bitmap.height
 const c=canvas.getContext('2d')!
 try{
  c.drawImage(bitmap,0,0)
  const rgba=c.getImageData(0,0,w,h).data
  let l=w,r=-1,t=h,b=-1
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(!rgba[(y*w+x)*4+3])continue
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  if(r<0)throw new Error('Das Porträt ist vollständig transparent.')
  canvas.width=r-l+1;canvas.height=b-t+1
  c.drawImage(bitmap,-l,-t)
  return canvas
 }finally{bitmap.close()}
}

export async function portraits(actors:Actor[],mode:Mode):Promise<HTMLCanvasElement[]>{
 const ring=mode==='ring',compare=mode==='compare'
 const outfits=await Promise.all(Array.from({length:compare?2:ring?1:5},(_,i)=>wardrobe(actors[i],mode,i)))
 const gear:string[]=compare?await fetch('./api/items').then(r=>r.json()).then(data=>data.armor??[]).catch(()=>[]):[]
 const material=gear.includes('netherite')?'netherite':gear.includes('diamond')?'diamond':undefined
 const camera:Camera={position:ring?[.6,3.8,5.6]:[0,compare?.32:1.55,5.8],target:[0,1.02,0],fov:23,roll:0,projection:'perspective',zoom:1}
 const host=document.createElement('div')
 host.style.cssText='position:fixed;left:-32px;top:-32px;width:16px;height:16px;visibility:hidden;pointer-events:none'
 document.body.append(host)
 let view:Viewport|undefined
 const result:HTMLCanvasElement[]=[]
 try{
  view=new Viewport(host,camera)
  view.portraitTrim=compare
  const look={...defaultLook,shadow:0,outline:2.6,exposure:1.14,selfShadow:78,bevel:74}
  view.setLook(look)
  view.setLights([makeLight('directional','#fff6ed',3.9,[-4,5,7]),makeLight('hemisphere','#dbe7fd',1.65,[1,4,1],false),makeLight('directional','#d0edff',3.5,[4,3,-4],false)])
  for(let index=0;index<(compare?4:outfits.length);index++){
   if(mode==='quiz')view.setCamera(index?camera:{...camera,position:[0,.54,5.8]})
   const i=index%outfits.length
   const actor=makeActor()
   actor.skin=outfits[i]
   actor.model=actors[i]?.model??'classic'
   actor.pose=pose(mode,i)
   if(compare&&index>=2&&material)actor.armor={head:material,chest:material,legs:material,feet:material}
   view.setActors([actor])
   const height=mode==='quiz'&&i?640:1016
   result.push(await trim(await view.capture(height,height,look,2)))
  }
  return result
 }finally{
  const canvas=host.querySelector('canvas')
  view?.dispose()
  canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  host.remove()
 }
}
