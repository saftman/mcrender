// Cinematic 2D compositing helpers for the 1920x1080 Thumbnail Studio canvas.

function hexRgba(hex:string,alpha:number){
 const clean=/^#[a-f0-9]{6}$/i.test(hex)?hex:'#ffffff'
 const r=parseInt(clean.slice(1,3),16),g=parseInt(clean.slice(3,5),16),b=parseInt(clean.slice(5,7),16)
 return `rgba(${r},${g},${b},${Math.max(0,Math.min(1,alpha)).toFixed(3)})`
}

export function drawVolumetricRays(c:CanvasRenderingContext2D,strength:number,color:string,angleDeg:number){
 if(strength<=0)return
 const intensity=Math.min(1,strength/100)
 const originX=960+Math.sin(angleDeg*Math.PI/180)*780
 const originY=-180+Math.abs(Math.sin(angleDeg*Math.PI/180))*120
 c.save()
 c.globalCompositeOperation='screen'
 const halo=c.createRadialGradient(originX,Math.max(40,originY+220),20,originX,Math.max(40,originY+220),1250)
 halo.addColorStop(0,hexRgba(color,.48*intensity))
 halo.addColorStop(.4,hexRgba(color,.16*intensity))
 halo.addColorStop(1,hexRgba(color,0))
 c.fillStyle=halo
 c.fillRect(0,0,1920,1080)

 // Layered soft conical light shafts
 const baseAngle=Math.PI/2+angleDeg*Math.PI/180*.65
 const shafts=[[-.52,.11,.42],[-.34,.08,.65],[-.18,.13,.9],[-.02,.09,1],[.14,.12,.82],[.31,.09,.58],[.49,.11,.36]]
 for(const [offset,spread,weight] of shafts){
  const a=baseAngle+offset
  const len=2100
  const x1=originX+Math.cos(a-spread)*len,y1=originY+Math.sin(a-spread)*len
  const x2=originX+Math.cos(a+spread)*len,y2=originY+Math.sin(a+spread)*len
  const grad=c.createLinearGradient(originX,originY,originX+Math.cos(a)*1450,originY+Math.sin(a)*1450)
  grad.addColorStop(0,hexRgba(color,.34*intensity*weight))
  grad.addColorStop(.55,hexRgba(color,.12*intensity*weight))
  grad.addColorStop(1,hexRgba(color,0))
  c.fillStyle=grad
  c.beginPath();c.moveTo(originX,originY);c.lineTo(x1,y1);c.lineTo(x2,y2);c.closePath();c.fill()
 }
 c.restore()
}

export function drawAtmosphereFog(c:CanvasRenderingContext2D,strength:number,color:string){
 if(strength<=0)return
 const intensity=Math.min(1,strength/100)
 c.save()
 const base=c.createLinearGradient(0,620,0,1080)
 base.addColorStop(0,hexRgba(color,0))
 base.addColorStop(.45,hexRgba(color,.24*intensity))
 base.addColorStop(1,hexRgba(color,.62*intensity))
 c.fillStyle=base
 c.fillRect(0,620,1920,460)

 // Soft drifting mist clouds along the floor
 for(let i=0;i<6;i++){
  const cx=180+i*310,cy=980+(i%2)*45,rx=380+(i%3)*90,ry=150
  c.save()
  c.translate(cx,cy);c.scale(1,ry/rx)
  const cloud=c.createRadialGradient(0,0,10,0,0,rx)
  cloud.addColorStop(0,hexRgba(color,.32*intensity))
  cloud.addColorStop(.6,hexRgba(color,.12*intensity))
  cloud.addColorStop(1,hexRgba(color,0))
  c.fillStyle=cloud
  c.fillRect(-rx,-rx,rx*2,rx*2)
  c.restore()
 }
 c.restore()
}

export function drawParticles(c:CanvasRenderingContext2D,strength:number,color:string,seedBase=73){
 if(strength<=0)return
 const count=Math.round(Math.min(90,strength*.85))
 let seed=(seedBase|0)+1337
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 c.save()
 c.globalCompositeOperation='lighter'
 for(let i=0;i<count;i++){
  const x=rand()*1920,y=rand()*1080
  const r=3+rand()*11,alpha=.22+rand()*.55
  const glow=c.createRadialGradient(x,y,0,x,y,r*2.4)
  glow.addColorStop(0,hexRgba('#ffffff',alpha*.9))
  glow.addColorStop(.35,hexRgba(color,alpha*.7))
  glow.addColorStop(1,hexRgba(color,0))
  c.fillStyle=glow
  c.fillRect(x-r*2.5,y-r*2.5,r*5,r*5)
 }
 c.restore()
}

export function drawSpeedlines(c:CanvasRenderingContext2D,strength:number,color:string){
 if(strength<=0)return
 const intensity=Math.min(1,strength/100)
 let seed=512
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 c.save()
 c.translate(960,540)
 c.globalCompositeOperation='screen'
 const count=Math.round(38+intensity*54)
 for(let i=0;i<count;i++){
  const a=rand()*Math.PI*2
  const inner=430+rand()*260
  const outer=1220
  const halfWidth=(.005+rand()*.014)*(1+.4*intensity)
  const alpha=(.12+rand()*.32)*intensity
  const grad=c.createLinearGradient(Math.cos(a)*inner,Math.sin(a)*inner,Math.cos(a)*outer,Math.sin(a)*outer)
  grad.addColorStop(0,hexRgba(color,0))
  grad.addColorStop(.35,hexRgba(color,alpha*.55))
  grad.addColorStop(1,hexRgba('#ffffff',alpha))
  c.fillStyle=grad
  c.beginPath()
  c.moveTo(Math.cos(a)*inner,Math.sin(a)*inner)
  c.lineTo(Math.cos(a-halfWidth)*outer,Math.sin(a-halfWidth)*outer)
  c.lineTo(Math.cos(a+halfWidth)*outer,Math.sin(a+halfWidth)*outer)
  c.closePath()
  c.fill()
 }
 c.restore()
}

export function drawLensFlare(c:CanvasRenderingContext2D,strength:number,color:string,angleDeg:number){
 if(strength<=0)return
 const intensity=Math.min(1,strength/100)
 const a=angleDeg*Math.PI/180
 const x=960+Math.sin(a)*620,y=110+Math.abs(Math.cos(a))*120
 c.save()
 c.globalCompositeOperation='screen'
 // Anamorphic streak across the frame
 const streak=c.createLinearGradient(x-760,y,x+760,y)
 streak.addColorStop(0,hexRgba(color,0))
 streak.addColorStop(.5,hexRgba(color,.4*intensity))
 streak.addColorStop(1,hexRgba(color,0))
 c.fillStyle=streak;c.fillRect(x-760,y-3,1520,6)
 // Bright core and soft halo
 const core=c.createRadialGradient(x,y,0,x,y,78)
 core.addColorStop(0,hexRgba('#ffffff',.9*intensity))
 core.addColorStop(.25,hexRgba(color,.55*intensity))
 core.addColorStop(1,hexRgba(color,0))
 c.fillStyle=core;c.fillRect(x-80,y-80,160,160)
 // Ghost circles along the optical axis
 for(const [offset,size,alpha] of [[-.55,46,.16],[-.3,24,.2],[.26,34,.14],[.55,58,.1],[.78,26,.12]] as const){
  const gx=x+offset*760,gy=y+offset*210,r=size*(1+intensity*.4)
  const ghost=c.createRadialGradient(gx,gy,r*.2,gx,gy,r)
  ghost.addColorStop(0,hexRgba(color,alpha*intensity))
  ghost.addColorStop(1,hexRgba(color,0))
  c.fillStyle=ghost;c.fillRect(gx-r,gy-r,r*2,r*2)
 }
 c.restore()
}

export function drawTint(c:CanvasRenderingContext2D,color:string,strength:number){
 if(strength<=0)return
 const alpha=Math.min(.62,strength/100*.5)
 c.save()
 c.globalCompositeOperation='overlay'
 c.globalAlpha=alpha
 c.fillStyle=color
 c.fillRect(0,0,1920,1080)
 c.restore()
}

let clarityBuffer:HTMLCanvasElement|undefined
export function drawClarity(c:CanvasRenderingContext2D,source:HTMLCanvasElement,strength:number){
 if(strength<=0)return
 if(!clarityBuffer){clarityBuffer=document.createElement('canvas');clarityBuffer.width=480;clarityBuffer.height=270}
 const q=clarityBuffer.getContext('2d')!
 q.clearRect(0,0,480,270)
 q.filter=`contrast(${1+Math.min(.5,strength/100*.36).toFixed(3)}) brightness(1.015)`
 q.drawImage(source,0,0,480,270)
 c.save()
 c.globalCompositeOperation='overlay'
 c.globalAlpha=Math.min(.5,.2+strength/100*.3)
 c.imageSmoothingEnabled=true
 c.drawImage(clarityBuffer,0,0,1920,1080)
 c.restore()
}

let bloomBuffer:HTMLCanvasElement|undefined
export function drawPostGrade(c:CanvasRenderingContext2D,source:HTMLCanvasElement,vignette:number,bloom:number,tintColor?:string,tintStrength?:number,sharpen?:number){
 if(bloom>0){
  if(!bloomBuffer){bloomBuffer=document.createElement('canvas');bloomBuffer.width=320;bloomBuffer.height=180}
  const b=bloomBuffer.getContext('2d')!
  b.clearRect(0,0,320,180)
  b.save()
  b.filter='blur(8px) brightness(1.18) contrast(1.25)'
  b.drawImage(source,0,0,320,180)
  b.restore()
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=Math.min(.65,(bloom/100)*.52)
  c.drawImage(bloomBuffer,0,0,1920,1080)
  c.restore()
 }
 if(tintColor&&(tintStrength??0)>0)drawTint(c,tintColor,tintStrength??0)
 if((sharpen??0)>0)drawClarity(c,source,sharpen??0)
 if(vignette>0){
  const v=Math.min(1,vignette/100)
  const shade=c.createRadialGradient(960,520,420,960,540,1240)
  shade.addColorStop(0,'rgba(7,4,18,0)')
  shade.addColorStop(.68,`rgba(7,4,18,${(.28*v).toFixed(3)})`)
  shade.addColorStop(1,`rgba(5,3,14,${(.82*v).toFixed(3)})`)
  c.fillStyle=shade
  c.fillRect(0,0,1920,1080)
 }
}
