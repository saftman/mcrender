import * as T from 'three'
import { inferModelType, loadSkinToCanvas } from 'skinview-utils'

export function readFile(file:Blob):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(String(reader.result))
  reader.onerror=()=>reject(new Error('Datei konnte nicht gelesen werden.'))
  reader.readAsDataURL(file)
 })
}
function makeDefault(){
 const canvas=document.createElement('canvas')
 canvas.width=64;canvas.height=64
 const c=canvas.getContext('2d')!
 const fill=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const skin='#d69872',hair='#402a3a',hood='#345f72',coat='#327780',sleeve='#27545c',pants='#303647',boot='#222430'
 const part=(x:number,y:number,w:number,h:number,d:number,base:string)=>{
  fill(base,x,y,(w+d)*2,h+d)
  for(let i=0;i<Math.floor(w*h/6);i++){
   const col=(i*17+3)%(2*(w+d)),row=(i*11+3)%(h+d)
   fill(i%2?'#ffffff19':'#12091d22',x+col,y+row,1,1)
  }
 }
 part(0,0,8,8,8,skin)
 fill(hair,8,0,16,8);fill(hair,0,8,32,2);fill(hair,24,10,8,6)
 fill(hair,0,10,4,5);fill(hair,20,10,4,5);fill(hair,8,10,2,2);fill(hair,14,10,2,1);fill('#66444c',8,8,5,1)
 fill('#fcf5e1',9,11,2,1);fill('#fcf5e1',13,11,2,1)
 fill('#1d7884',10,11,1,1);fill('#1d7884',13,11,1,1);fill('#8f524c',11,14,2,1)
 fill(hair,40,0,8,8);fill('#5b3945',40,8,8,1);fill(hair,40,9,3,1);fill('#4a3444',47,9,1,2)
 part(16,16,8,12,4,coat);fill('#203c53',23,20,2,12);fill('#e0b56c',23,20,2,1);fill('#dfc399',21,23,1,4);fill('#dfc399',26,22,1,6)
 fill(hood,16,29,24,2);fill('#5b9390',20,24,3,1);fill('#5b9390',26,25,2,1)
 // Start at the side of each arm. The front starts four pixels later.
 for(const [x,y] of [[40,16],[32,48]]){
  part(x,y,4,12,4,sleeve)
  fill(skin,x+8,y,4,4)
  fill(skin,x,y+12,16,4)
  fill('#b9a372',x,y+11,16,1)
  fill('#3c7885',x,y+5,16,3)
 }
 part(0,16,4,12,4,pants);part(16,48,4,12,4,pants)
 fill(boot,0,27,16,5);fill(boot,16,59,16,5)
 fill(boot,8,16,4,4);fill(boot,24,48,4,4)
 fill('#5e6370',0,30,16,1);fill('#5e6370',16,62,16,1)
 fill('#34808b',21,36,6,1);fill('#3b8592',45,37,12,1);fill('#3b8592',53,53,10,1)
 return canvas
}
export function texture(canvas:HTMLCanvasElement){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter
 map.minFilter=T.NearestFilter
 map.generateMipmaps=false
 return map
}
export const defaultSkin=makeDefault()
export function headPreview(skin:HTMLCanvasElement){
 const result=document.createElement('canvas')
 result.width=result.height=32
 const context=result.getContext('2d')!
 const n=skin.width/64
 context.imageSmoothingEnabled=false
 for(const x of [8,40])context.drawImage(skin,x*n,8*n,8*n,8*n,0,0,32,32)
 return result.toDataURL()
}
export async function decodeSkin(data:string){
 const image=new Image()
 image.src=data
 await image.decode().catch(()=>{throw new Error('Das Bild konnte nicht geöffnet werden.')})
 const w=image.naturalWidth,h=image.naturalHeight
 if(w<64||w%64!==0||(h!==w&&h!==w/2)) throw new Error('Erwartet wird ein Minecraft-PNG in 64×64, 64×32 oder einem ganzzahligen Vielfachen.')
 const canvas=document.createElement('canvas')
 loadSkinToCanvas(canvas,image)
 const model=image.naturalHeight===image.naturalWidth?inferModelType(canvas):'default'
 return {canvas,model:model==='slim'?'slim' as const:'classic' as const}
}
