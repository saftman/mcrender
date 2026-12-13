import * as T from 'three'
import { texture } from './skins'

function shield(canvas:HTMLCanvasElement){
 const geo=new T.BoxGeometry(7.7,13.3,.68)
 const uv=geo.getAttribute('uv') as T.BufferAttribute
 const faces=[[13,1,1,22],[0,1,1,22],[1,0,12,1],[13,0,12,1],[1,1,12,22],[14,1,12,22]]
 for(const [index,[x,y,w,h]] of faces.entries()){
  const u=(n:number)=>n/64,v=(n:number)=>1-n/64
  for(const [i,[tx,ty]] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].entries())uv.setXY(index*4+i,u(tx),v(ty))
 }
 const handle=new T.Mesh(new T.BoxGeometry(1.6,3,.9),new T.MeshStandardMaterial({color:'#3e2d23',roughness:.79}))
 const plate=new T.Mesh(geo,new T.MeshStandardMaterial({map:texture(canvas),roughness:.64,alphaTest:.04}))
 plate.position.set(0,-1.7,2.1)
 handle.position.set(0,-1.7,1.3)
 const group=new T.Group()
 group.add(plate,handle)
 return group
}

export async function vanillaItem(name:string,custom?:string){
 let source=custom
 if(!source){
  const response=await fetch('./api/item?name='+encodeURIComponent(name))
  if(!response.ok)throw new Error('Das Item „'+name+'“ fehlt in der lokalen Minecraft-Installation.')
  source=URL.createObjectURL(await response.blob())
 }
 const image=new Image()
 image.src=source
 try{await image.decode()}finally{if(!custom)URL.revokeObjectURL(source)}
 const canvas=document.createElement('canvas')
 const reduction=custom?Math.min(1,256/Math.max(image.naturalWidth,image.naturalHeight)):1
 canvas.width=Math.max(1,Math.round(image.naturalWidth*reduction));canvas.height=Math.max(1,Math.round(image.naturalHeight*reduction))
 const context=canvas.getContext('2d',{willReadFrequently:true})!
 context.imageSmoothingEnabled=false
 context.drawImage(image,0,0,canvas.width,canvas.height)
 if(name==='Schild'&&!custom)return shield(canvas)
 const group=new T.Group()
 if(['Block','Kartentisch','Obsidian','Diamantblock','TNT','Glühstein','Ziegel'].includes(name)&&!custom){
  const map=texture(canvas)
  const mesh=new T.Mesh(new T.BoxGeometry(5.8,5.8,5.8),new T.MeshStandardMaterial({map,roughness:.8}))
  mesh.position.set(0,0,3.8);group.add(mesh)
  return group
 }
 const tool=/schwert|axt|spitzhacke|schaufel|hacke|angel|fackel|streitkolben|dreizack/i.test(name)
 const w=canvas.width,h=canvas.height,rgba=context.getImageData(0,0,w,h).data
 const vertices:number[]=[],colors:number[]=[]
 const color=new T.Color(),pixel=12/Math.max(w,h),depth=pixel*(tool?1.32:1.05)
 let opacity=1,translucent=false
 const filled=(x:number,y:number)=>x>=0&&x<w&&y>=0&&y<h&&rgba[(y*w+x)*4+3]>=8
 function quad(a:number[],b:number[],c:number[],d:number[],shade=1){
  for(const p of [a,b,c,a,c,d]){
   vertices.push(...p);colors.push(color.r*shade,color.g*shade,color.b*shade,opacity)
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(!filled(x,y))continue
  const i=(y*w+x)*4
  opacity=rgba[i+3]/255
  if(opacity<1)translucent=true
  color.setRGB(rgba[i]/255,rgba[i+1]/255,rgba[i+2]/255,T.SRGBColorSpace)
  const l=(x-w/2)*pixel,r=l+pixel,b=(h/2-y-1)*pixel,t=b+pixel,f=depth/2,k=-f
  quad([l,b,f],[r,b,f],[r,t,f],[l,t,f])
  quad([r,b,k],[l,b,k],[l,t,k],[r,t,k],.86)
  if(!filled(x-1,y))quad([l,b,k],[l,b,f],[l,t,f],[l,t,k],.69)
  if(!filled(x+1,y))quad([r,b,f],[r,b,k],[r,t,k],[r,t,f],.8)
  if(!filled(x,y-1))quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],.94)
  if(!filled(x,y+1))quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],.66)
 }
 if(!vertices.length)throw new Error('Das PNG-Item enthält keine sichtbaren Pixel.')
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.75,transparent:translucent,alphaTest:8/255}))
 const torch=name==='Fackel'
 mesh.position.set(tool&&!torch?3.7:0,tool?3.7:0,tool?0:2.8)
 group.add(mesh)
 group.rotation.set(tool?(torch?.48:1.02):-.09,-.23,tool&&!torch?.63:0)
 return group
}
