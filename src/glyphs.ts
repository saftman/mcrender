let atlas:HTMLImageElement|undefined
export let chain:HTMLImageElement|undefined
export async function loadGlyphs(){
 async function get(name:string){
  const image=new Image()
  image.src='/api/item?name=art:'+name
  try{await image.decode();return image}catch{return undefined}
 }
 ;[atlas,chain]=await Promise.all([get('font'),get('chain')])
}
export function pixelLabel(c:CanvasRenderingContext2D,text:string,color:string,height:number,width:number,offset:number){
 if(!atlas||!/^([0-9?]){1,5}$/.test(text))return false
 const glyph=atlas.width/16
 const strip=document.createElement('canvas')
 strip.width=text.length*6-1;strip.height=7
 const ctx=strip.getContext('2d')!
 ctx.imageSmoothingEnabled=false
 for(let i=0;i<text.length;i++){
  const n=text.charCodeAt(i)
  ctx.drawImage(atlas,n%16*glyph,Math.floor(n/16)*glyph,glyph,glyph,i*6,0,8,8)
 }
 const w=Math.min(width,height*strip.width/7)
 c.save();c.imageSmoothingEnabled=false
 ctx.globalCompositeOperation='source-in'
 for(const shift of [offset,0]){
  ctx.fillStyle=shift?'#25212a':color
  ctx.fillRect(0,0,strip.width,7)
  c.drawImage(strip,-w/2+shift,-height/2+shift,w,height)
 }
 c.restore()
 return true
}
