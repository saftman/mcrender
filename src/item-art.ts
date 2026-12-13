type Context=CanvasRenderingContext2D
import {pixelLabel} from './glyphs'
type Items=Map<string,HTMLImageElement>

export async function loadArtItems():Promise<Items>{
 const response=await fetch('./api/items')
 if(!response.ok)throw new Error('Das lokale Item-Verzeichnis ist nicht verfügbar.')
 const {items}=await response.json()
 if(!Array.isArray(items))throw new Error('Das Item-Verzeichnis ist ungültig.')
 const names=items.filter((name):name is string=>typeof name==='string'&&!name.includes(':')&&name!=='Schild').sort()
 const loaded:Items=new Map()
 let cursor=0
 async function worker(){
  while(cursor<names.length){
   const name=names[cursor++]
   const image=new Image()
   image.src='./api/item?name='+encodeURIComponent(name)
   try{
    await image.decode()
    if(image.naturalWidth===image.naturalHeight)loaded.set(name,image)
   }catch{/* Skip a missing texture without cancelling the other icons. */}
  }
 }
 await Promise.all(Array.from({length:Math.min(8,names.length)},worker))
 // Stable ordering makes a seed reproducible across asynchronous loads.
 const result:Items=new Map()
 for(const name of names){
  const image=loaded.get(name)
  if(image)result.set(name,image)
 }
 return result
}

const silhouettes=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
function icon(c:Context,image:HTMLImageElement,size:number,depth:number){
 let side=silhouettes.get(image)
 if(!side){
  side=document.createElement('canvas')
  side.width=image.naturalWidth
  side.height=image.naturalHeight
  const ctx=side.getContext('2d')!
  ctx.drawImage(image,0,0)
  ctx.globalCompositeOperation='source-atop'
  ctx.fillStyle='rgba(12,6,9,.78)'
  ctx.fillRect(0,0,side.width,side.height)
  silhouettes.set(image,side)
 }
 c.save()
 c.imageSmoothingEnabled=false
 c.shadowColor='rgba(12,7,9,.48)'
 c.shadowBlur=size*.085
 c.shadowOffsetY=size*.06
 c.drawImage(side,-size/2,-size/2+depth,size,size)
 c.shadowColor='transparent'
 for(let d=depth-1;d>0;d--)c.drawImage(side,-size/2,-size/2+d,size,size)
 c.drawImage(image,-size/2,-size/2,size,size)
 c.restore()
}

type Point={x:number;y:number;size:number}
const drops=['Diamant','Smaragd','Schleimball','Gold','Eisen','Leder','Knochen','Spinnenauge','Schwarzpulver','Verrottetes Fleisch','Feder','Totem','Goldener Apfel','Enderperle','Lohenrute','Kaninchenpfote','Eisenhelm','Armbrust','Bogen','Schwert','Goldschwert','Netheritschwert','Diamantbrustplatte','Goldbeinschutz','Goldklumpen','Eisenschwert','Fleisch','Hühnchen','Gebratenes Hühnchen','Gebratenes Schweinefleisch','Lachs','Kugelfisch','Pfeil','Pfeil','Magmacreme','Schneeball','Eisenaxt','Steinschwert','Tintenbeutel','Eisenstiefel','Phantomhaut','Prismarinscherbe','Shulker-Schale','Goldaxt','Ei','Dreizack','Ghastträne','Faden','Kohle','Windladung','Sattel','Leine','Feuerkugel','Zucker','Netherstern','Kupferbarren','Angel']

export function drawRing(c:Context,items:Items,count:number,seed:number):void{
 let state=seed>>>0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const preferred=drops.filter(name=>items.has(name))
 const names=preferred.length?preferred:[...items.keys()]
 if(!names.length||!Number.isFinite(count)||count<=0)return
 const total=Math.floor(count)
 const scale=Math.min(1.45,Math.sqrt(90/total))
 const placed:Point[]=[]
 const bag:string[]=[]
 for(let i=0;i<total;i++){
  if(!bag.length)bag.push(...names)
  const [name]=bag.splice(Math.floor(random()*bag.length),1)
  const size=Math.min(168,(81+random()*46)*scale)
  // Choose the best of several candidates to avoid rows and large empty patches.
  let best:Point={x:0,y:0,size},score=-1
  for(let j=0;j<52;j++){
   let x:number,y:number
   do{
    x=(random()-.5)*(1920-size*.72)
    y=(random()-.5)*(1080-size*.76)
   }while(Math.abs(x)<250+size*.74&&Math.abs(y)<250+size*.74)
   let distance=Infinity
   for(const p of placed){
    distance=Math.min(distance,((p.x-x)**2+(p.y-y)**2)/(p.size+size)**2)
    if(distance<=score)break
   }
   const rank=distance*(.8+random()*.2)
   if(rank>score){best={x,y,size};score=rank}
  }
  placed.push(best)
  c.save()
  c.translate(best.x,best.y)
  c.scale(1,.8+random()*.14)
  c.rotate(/schwert|pfeil|dreizack/i.test(name)?Math.PI*(random()<.5?.25:1.25):(random()-.5)*1.7)
  icon(c,items.get(name)!,size,Math.max(1,Math.round(size*.062)))
  c.restore()
 }
}

const quantities:Record<string,number>={'Löwenzahn':7,'Block':4,'Diamantblock':51,'Netherstern':52,'Goldblock':44,'Goldener Apfel':17}
export function drawInventory(c:Context,items:Items,names:string[]):void{
 c.save()
 c.fillStyle='#101014'
 c.shadowColor='rgba(0,0,0,.62)'
 c.shadowBlur=15
 c.shadowOffsetY=12
 c.beginPath();c.roundRect(-225,-165,450,330,14);c.fill()
 c.shadowColor='transparent'
 c.fillStyle='#4b4a4b';c.fillRect(-216,-156,432,312)
 c.fillStyle='#ffffff';c.fillRect(-216,-156,423,294)
 c.fillStyle='#c9c9c9';c.fillRect(-207,-147,414,285)
 for(let i=0;i<6;i++){
  c.save()
  c.translate((i%3-1)*131,Math.floor(i/3)*130-70)
  c.fillStyle='#fff';c.fillRect(-65,-65,130,130)
  c.fillStyle='#343436';c.fillRect(-65,-65,124,124)
  c.fillStyle='#a1a1a1';c.fillRect(-58,-58,117,117)
  const [name,number]=(names[i]??'').split(':')
  const image=items.get(name)
  if(image){
   icon(c,image,105,4)
   const amount=number===undefined?quantities[name]:Number(number)
   if(Number.isSafeInteger(amount)&&amount>1){
    c.save();c.translate(55-(String(amount).length*6-1)*3.25,29)
    const printed=pixelLabel(c,String(amount),'#ffffff',46,110,5)
    c.restore()
    if(!printed){
    c.font='900 48px Consolas, monospace'
    c.textAlign='right';c.textBaseline='alphabetic'
    c.fillStyle='#393638';c.fillText(String(amount),63,62,112)
    c.fillStyle='#fff';c.fillText(String(amount),59,57,112)
    }
   }
  }
  c.restore()
 }
 c.restore()
}

export function drawArrow(c:Context,color:string,fadeWidth=115):void{
 // Keep the alpha ramp local so that it cannot erase the layers beneath the arrow.
 const canvas=document.createElement('canvas')
 canvas.width=1380;canvas.height=632
 const g=canvas.getContext('2d')!
 g.setTransform(2,0,0,2,740,290)
 const upper='M-331 -86 C-202 -38 -89 36 145 -51 L103 -115 L265 -51'
 const arrow=new Path2D(upper+' L178 98 L172 29 C-29 124 -155 117 -331 75 Z')
 g.lineJoin='round'
 g.fillStyle=color
 g.shadowColor='rgba(20,1,1,.88)'
 g.shadowBlur=29;g.shadowOffsetY=23
 g.fill(arrow)
 g.shadowColor='transparent'
 g.lineWidth=5;g.strokeStyle='rgba(45,0,0,.56)';g.stroke(arrow)
 g.save()
 g.clip(arrow)
 const depth=g.createLinearGradient(0,-58,0,102)
 depth.addColorStop(0,'rgba(255,255,255,.04)')
 depth.addColorStop(.55,'rgba(44,0,0,0)')
 depth.addColorStop(.84,'rgba(44,0,0,.13)')
 depth.addColorStop(1,'rgba(32,0,0,.38)')
 g.fillStyle=depth;g.fill(arrow)
 const shade=g.createLinearGradient(-327,0,-94,0)
 shade.addColorStop(0,'rgba(14,0,0,.92)')
 shade.addColorStop(.38,'rgba(30,0,0,.38)')
 shade.addColorStop(1,'rgba(35,0,0,0)')
 g.fillStyle=shade;g.fill(arrow)
 const tip=g.createRadialGradient(261,-56,0,261,-56,145)
 tip.addColorStop(0,'rgba(255,250,242,.5)')
 tip.addColorStop(.5,'rgba(255,232,224,.13)')
 tip.addColorStop(1,'rgba(255,226,217,0)')
 g.fillStyle=tip;g.fill(arrow)
 g.lineWidth=5;g.strokeStyle='rgba(255,220,211,.48)';g.stroke(arrow)
 g.strokeStyle='rgba(255,246,234,.86)'
 g.shadowColor='rgba(255,212,184,.92)';g.shadowBlur=22
 g.lineWidth=7;g.stroke(new Path2D(upper))
 g.restore()
 const fade=g.createLinearGradient(-327,0,-327+Math.max(1,Math.min(460,fadeWidth)),0)
 fade.addColorStop(0,'transparent')
 fade.addColorStop(.4,'rgba(0,0,0,.65)')
 fade.addColorStop(1,'black')
 g.globalCompositeOperation='destination-in'
 g.fillStyle=fade;g.fillRect(-370,-145,690,316)
 c.drawImage(canvas,-370,-145,690,316)
}
