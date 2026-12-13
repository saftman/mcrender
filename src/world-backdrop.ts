import * as T from 'three'
export const worlds=['Wald','Skyblock','Nether','Eisberge','End','Diamantmine','Nachtstadt','Gefängnis'] as const
export type World=typeof worlds[number]
const sky=[
 ['#007aff','#cefaff','#fffbcb'],['#0257ff','#b3faff','#fff7ad'],['#29061a','#ff5014','#ffb22b'],
 ['#1667cb','#d0f9ff','#fff8db'],['#1e064b','#bd54fb','#fb9bff'],['#041121','#077493','#55ffff']
]
type Pos=[number,number,number]
function nightCity(){
 const canvas=document.createElement('canvas')
 canvas.width=1920;canvas.height=1080
 const ctx=canvas.getContext('2d')!
 const sky=ctx.createLinearGradient(0,0,0,1080)
 sky.addColorStop(0,'#060c2b');sky.addColorStop(.68,'#255397');sky.addColorStop(1,'#0b142b')
 ctx.fillStyle=sky;ctx.fillRect(0,0,1920,1080)
 let seed=910
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<590;i++){
  ctx.fillStyle=i%6===0?'#99bdffb0':'#b0c9ff56'
  const size=i%6===0?2.5:1.3
  ctx.fillRect(rand()*1920,rand()*780,size,size)
 }
 const moon=new Path2D()
 moon.arc(1520,280,131,.72,5.55)
 moon.bezierCurveTo(1441,148,1426,393,1618,366)
 ctx.shadowBlur=65;ctx.shadowColor='#88c3ff';ctx.fillStyle='#d9edff';ctx.fill(moon);ctx.shadowBlur=0
 for(const [color,floor,base] of [['#182d58',861,105],['#102342',995,150],['#09132c',1080,180]] as const){
  for(let x=-15;x<1940;){
   const w=35+rand()*83,h=base+rand()*260,y=floor-h
   ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
   ctx.fillRect(x+w*.16,y-20,w*.68,22)
   for(let wx=x+10;wx<x+w-9;wx+=15)for(let wy=y+20;wy<floor-15;wy+=23){
    if(rand()>.74){ctx.fillStyle=rand()>.42?'#89b8ee88':'#ffce9699';ctx.fillRect(wx,wy,5,7)}
   }
   x+=w+3+rand()*12
  }
 }
 return canvas
}
function prisonCell(){
 const canvas=document.createElement('canvas')
 canvas.width=1920;canvas.height=1080
 const ctx=canvas.getContext('2d')!
 let seed=404
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 ctx.fillStyle='#0c0c12';ctx.fillRect(0,0,1920,1080)
 const cornerX=560
 // Helper to draw perspective stone-brick wall panels
 const drawWall=(x0:number,x1:number,yTop0:number,yTop1:number,yBot0:number,yBot1:number,cols:number,rows:number,baseShade:number,lit:boolean)=>{
  for(let r=0;r<rows;r++){
   const t0=r/rows,t1=(r+1)/rows,shift=(r%2)*.5
   for(let c=-1;c<=cols;c++){
    const u0=Math.max(0,(c+shift)/cols),u1=Math.min(1,(c+1+shift)/cols)
    if(u1<=u0)continue
    const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
    const px=(u:number)=>lerp(x0,x1,u)
    const py=(u:number,v:number)=>lerp(lerp(yTop0,yTop1,u),lerp(yBot0,yBot1,u),v)
    const wx=(u0+u1)*.5,wy=(t0+t1)*.5
    const distLight=lit?Math.max(0,1-Math.hypot((wx-.62)*1.3,(wy-.32)*1.5)):Math.max(0,.35-wx*.5)
    const v=Math.floor(baseShade+rand()*16+distLight*(lit?96:22))
    const warm=lit?Math.floor(distLight*34):0
    ctx.fillStyle=`rgb(${Math.min(255,v+warm)},${Math.min(255,v+Math.floor(warm*.7))},${Math.min(255,v+6)})`
    ctx.beginPath()
    ctx.moveTo(px(u0),py(u0,t0));ctx.lineTo(px(u1),py(u1,t0))
    ctx.lineTo(px(u1),py(u1,t1));ctx.lineTo(px(u0),py(u0,t1))
    ctx.closePath();ctx.fill()
    ctx.strokeStyle='#09090eb8';ctx.lineWidth=3.5;ctx.stroke()
    // Subtle chalk tally marks on lower bricks
    if(r>=rows-3&&r<=rows-1&&rand()>.74){
     const cx=px((u0+u1)*.5),cy=py((u0+u1)*.5,(t0+t1)*.5)
     ctx.save();ctx.strokeStyle='#d6d8e066';ctx.lineWidth=2.5;ctx.lineCap='round'
     for(let k=-2;k<=1;k++){ctx.beginPath();ctx.moveTo(cx+k*7,cy-10);ctx.lineTo(cx+k*7+1,cy+10);ctx.stroke()}
     ctx.beginPath();ctx.moveTo(cx-18,cy+6);ctx.lineTo(cx+14,cy-7);ctx.stroke()
     ctx.restore()
    }
   }
  }
 }
 drawWall(0,cornerX,-60,40,1040,920,5,10,22,false)
 drawWall(cornerX,1920,40,-90,920,1040,9,10,34,true)
 // Floor
 const floor=ctx.createLinearGradient(0,900,0,1080)
 floor.addColorStop(0,'#17171f');floor.addColorStop(1,'#09090d')
 ctx.fillStyle=floor;ctx.fillRect(0,910,1920,170)
 // Barred window on right wall
 ctx.save()
 const win=new Path2D()
 win.moveTo(1030,135);win.lineTo(1750,82);win.lineTo(1750,535);win.lineTo(1030,505);win.closePath()
 ctx.save();ctx.clip(win)
 const skyGrad=ctx.createLinearGradient(1030,90,1750,530)
 skyGrad.addColorStop(0,'#74c9ff');skyGrad.addColorStop(.55,'#d4f1ff');skyGrad.addColorStop(1,'#fff5d1')
 ctx.fillStyle=skyGrad;ctx.fillRect(1020,70,740,480)
 ctx.fillStyle='#ffffff99'
 for(let i=0;i<9;i++)ctx.fillRect(1060+rand()*520,130+rand()*260,90+rand()*180,22+rand()*28)
 // Window glow + iron bars
 const glow=ctx.createRadialGradient(1390,310,40,1390,310,460)
 glow.addColorStop(0,'#ffffffcc');glow.addColorStop(.5,'#fff5d666');glow.addColorStop(1,'#fff5d600')
 ctx.fillStyle=glow;ctx.fillRect(1020,70,740,480)
 for(let i=0;i<9;i++){
  const bx=1065+i*76
  ctx.fillStyle='#596172';ctx.fillRect(bx,75,18,470)
  ctx.fillStyle='#a8b4cc88';ctx.fillRect(bx+3,75,5,470)
 }
 for(const by of [210,370]){ctx.fillStyle='#4b5263';ctx.fillRect(1020,by,740,14)}
 ctx.restore()
 ctx.strokeStyle='#151722';ctx.lineWidth=14;ctx.stroke(win)
 // Volumetric light beams streaming from window
 ctx.globalCompositeOperation='screen'
 const beam=ctx.createLinearGradient(1420,260,420,980)
 beam.addColorStop(0,'#fff2cf66');beam.addColorStop(.45,'#ffe0a326');beam.addColorStop(1,'#ffe0a300')
 ctx.fillStyle=beam
 ctx.beginPath();ctx.moveTo(1030,135);ctx.lineTo(1750,82);ctx.lineTo(1750,535);ctx.lineTo(680,1080);ctx.lineTo(140,1080);ctx.lineTo(1030,505);ctx.closePath();ctx.fill()
 ctx.restore()
 // Bottom atmospheric mist
 const mist=ctx.createLinearGradient(0,780,0,1080)
 mist.addColorStop(0,'#9e907800');mist.addColorStop(1,'#b5a38752')
 ctx.fillStyle=mist;ctx.fillRect(0,780,1920,300)
 return canvas
}
export async function makeBackdrop(world:World){
 if(world==='Nachtstadt')return nightCity()
 if(world==='Gefängnis')return prisonCell()
 const index=worlds.indexOf(world),[top,horizon,sun]=sky[index]
 const forest=index===0,island=index===1,nether=index===2,ice=index===3,end=index===4,cave=index===5
 const day=forest||island||ice
 const out=document.createElement('canvas')
 out.width=1920;out.height=1080
 const c=out.getContext('2d')!
 const g=c.createLinearGradient(0,0,0,750)
 g.addColorStop(0,top);g.addColorStop(1,horizon)
 c.fillStyle=g;c.fillRect(0,0,1920,1080)
 const glow=c.createRadialGradient(1130,354,38,1130,354,620)
 glow.addColorStop(0,sun);glow.addColorStop(.24,sun+'88');glow.addColorStop(1,sun+'00')
 c.fillStyle=glow;c.fillRect(0,0,1920,1080)
 let seed=137
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 if(day){
  c.fillStyle='#fffee9';c.fillRect(1070,294,120,120)
  for(let i=0;i<32;i++){
   c.fillStyle='#ffffff65';const y=rand()*520,x=rand()*2100-240
   c.fillRect(x,y,100+rand()*380,10+rand()*32)
  }
 }
 const blocks=new Map<string,Pos[]>()
 function put(name:string,x:number,y:number,z:number){
  if(!blocks.has(name))blocks.set(name,[])
  blocks.get(name)!.push([x,y,z])
 }
 function tree(x:number,y:number,z:number,h:number){
  for(let j=1;j<=h;j++)put(ice?'spruce_log':'oak_log',x,y+j,z)
  for(let j=-2;j<=2;j++){
   const r=ice?Math.floor((3-j)/2):j<=0?2:1
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    if((!a&&!b&&j<=0)||(r&&Math.abs(a*b)===r*r&&rand()<.72))continue
    put(ice?'spruce_leaves':'oak_leaves',x+a,y+h+j,z+b)
   }
  }
 }
 if(island){
  for(const [x,y,z,r] of [[3,0,1,3],[-6,2,-7,3],[7,4,-19,4],[-14,-3,-18,5],[0,-3,-10,2]]){
   for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
    const dist=Math.hypot(a,b)
    if(dist>r+.25)continue
    put('grass',x+a,y,z+b)
    for(let j=1;j<=r-dist+1+rand();j++)put(j<=2?'Block':'stone',x+a,y-j,z+b)
   }
   if(z===-10)put('Diamantblock',x,y+1,z)
   else if(z===1)put('TNT',x-2,y+1,z)
   else tree(x,y,z,4)
  }
 }else{
  for(let z=6;z>=-34;z--)for(let x=-27;x<=27;x++){
   const side=Math.abs(x+Math.sin(z*.26)*2)
   const ridge=Math.max(0,side-4)*(.56+.31*Math.sin(z*.45+x*.33))
   const mountain=Math.max(0,-z-12)*(.29+.24*Math.cos(x*.37))
   const h=Math.floor((ridge+mountain)*(ice?1.65:1)+rand()*.65)
   const surface=forest?'grass':ice?'snow':nether?'netherrack':end?'end_stone':'deepslate'
   const wall=forest?'Block':ice?'blue_ice':surface
   for(let j=0;j<Math.min(h+1,5);j++){
    let material=j?wall:surface
    if(nether&&(!h&&side<2||rand()<.07))material=!h?'lava_still':'magma'
    if(cave&&rand()<.10)material='diamond_ore'
    put(material,x,h-j,z)
   }
   if((forest||ice)&&side>4&&z<2&&x%4===0&&z%4===0&&rand()<.66)tree(x,h,z,4+Math.floor(rand()*3))
   if(cave||nether){
    const ceiling=10+Math.floor(rand()*2+Math.cos(x*.55)*2)
    if(h<ceiling)put(cave?'deepslate':'netherrack',x,ceiling,z)
   }
  }
  if(nether||end||cave){
   for(const z of [1,-6,-14,-21])for(const sign of [-1,1]){
    const x=sign*(z===1?6:5),h=end?13:9
    for(let j=1;j<=h;j++)for(let k=0;k<2;k++){
     put(end?'Obsidian':nether?'nether_bricks':'stone_bricks',x+k*sign,j,z)
     if(j===4||j===8)put(cave?'Diamantblock':'Glühstein',x+k*sign,j,z+1)
    }
    if(nether)for(let y=1;y<=10;y++)put('lava_still',x-sign,y,z-3)
   }
  }
 }
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,16/9,.1,95)
 camera.position.set(0,3.8,8);camera.lookAt(0,island?1.5:2.55,-6);camera.rotateZ(island?.085:-.045)
 scene.fog=new T.FogExp2(horizon,day?.033:.049)
 scene.add(new T.HemisphereLight(day?0xd4edff:0xffe6ff,day?0x847297:0x564578,day?1.95:1.28))
 const light=new T.DirectionalLight(sun,day?2.45:2.1)
 light.position.set(9,15,-5);light.castShadow=true;light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-22,right:22,top:22,bottom:-22,far:65})
 light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.035
 scene.add(light)
 const materials=new Map<string,T.MeshLambertMaterial>()
 const cube=new T.BoxGeometry()
 let renderer:T.WebGLRenderer|undefined
 try{
  const names=[...new Set([...blocks.keys()].flatMap(k=>k==='grass'?['grass_block_top','grass_block_side','Block']:[k]))]
  const loaded=await Promise.allSettled(names.map(async key=>{
   const name=/^[a-z]/.test(key)?'world:'+key:key
   const map=await new T.TextureLoader().loadAsync('./api/item?name='+encodeURIComponent(name))
   map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter
   if(map.image.height>map.image.width){
    map.repeat.y=map.image.width/map.image.height
    map.offset.y=1-map.repeat.y
   }
   const leaves=key.includes('leaves')
   const color=key==='grass_block_top'?0x88df37:leaves?ice?0x388b72:0x63b624:0xffffff
   const emissive=['lava_still','magma','Glühstein','Diamantblock'].includes(key)
   materials.set(key,new T.MeshLambertMaterial({map,color,alphaTest:.4,emissive:emissive?0xffffff:0,emissiveMap:emissive?map:null}))
  }))
  const missing=names.filter((_,i)=>loaded[i].status==='rejected')
  if(missing.length===names.length)throw Error('Keine Blocktexturen gefunden. Minecraft Java einmal starten oder ein Bild laden. Ein Spielstand ist nicht nötig.')
  if(missing.length)throw Error('„'+world+'“ benötigt weitere Java-Texturen ('+missing.join(', ')+'). Eine neuere Version einmal starten oder ein Bild laden.')
  for(const [name,positions] of blocks){
   const side=materials.get('grass_block_side')!
   const material=name==='grass'?[side,side,materials.get('grass_block_top')!,materials.get('Block')!,side,side]:materials.get(name)!
   const mesh=new T.InstancedMesh(cube,material,positions.length)
   positions.forEach((v,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(...v)))
   mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
  }
  try{
   renderer=new T.WebGLRenderer({alpha:true,antialias:true})
   renderer.setSize(1920,1080);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
   renderer.render(scene,camera)
   if(renderer.getContext().isContextLost())throw Error()
   c.drawImage(renderer.domElement,0,0)
  }catch{throw Error('Die Blockkulisse konnte mit WebGL 2 nicht gerendert werden. GPU-Beschleunigung prüfen oder ein Bild laden.')}
 }finally{
  for(const m of materials.values()){m.map?.dispose();m.dispose()}
  scene.children.forEach(m=>{if(m instanceof T.InstancedMesh)m.dispose()})
  light.shadow.dispose();cube.dispose();renderer?.dispose();renderer?.forceContextLoss()
 }
 if(!day){
  c.globalCompositeOperation='screen'
  for(let i=0;i<115;i++){
   const s=rand()*8,x=rand()*1920,y=rand()*1080
   c.fillStyle=sun+'bf';c.shadowBlur=s*3;c.shadowColor=sun;c.fillRect(x,y,s,s)
  }
 }
 return out
}
