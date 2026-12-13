// The split is at x=1010 on top and x=890 at the bottom of the 16:9 frame.
const width=1920,height=1080,horizon=446
function surface(w:number,h:number){
 const result=document.createElement('canvas')
 result.width=w;result.height=h
 return result.getContext('2d')!
}
function seeded(seed:number){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function clamp(x:number){return Math.max(0,Math.min(x,1))}
function sky(){
 const c=surface(width/2,horizon/2),im=c.createImageData(c.canvas.width,c.canvas.height)
 const random=seeded(500),noise=Float32Array.from({length:65536},random)
 function field(x:number,y:number){
  const u=Math.floor(x),v=Math.floor(y)
  const a=x-u,b=y-v,tx=a*a*(3-2*a),ty=b*b*(3-2*b)
  const line=(i:number)=>noise[(i+u)&65535]*(1-tx)+noise[(i+u+1)&65535]*tx
  return line(v*256)*(1-ty)+line((v+1)*256)*ty
 }
 function clouds(x:number,y:number){
  let n=0,value=.49
  for(let i=0;i<7;i++){
   n+=value*field(x,y)
   const prev=x;x=1.69*x-1.22*y;y=1.22*prev+1.69*y;value*=.52
  }
  return n
 }
 for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){
  const i=(y*im.width+x)*4,t=y/im.height
  const billow=clouds(x/115,y/60+4)
  const cloud=clamp((billow-.49)*4.1)*.84
  const day=[55+139*t,171+56*t,238+10*t]
  const u=(x-725)/209,v=(y-108)/144
  const galactic=clouds(11+u*1.6+billow,7+v*1.4-billow*1.7)
  const glow=Math.exp(-1.36*(u*u+v*v))*(.25+galactic**3*6)
  const spark=clamp((galactic-.54)*4)*glow
  const night=[5+15*glow+139*spark,12+99*glow+128*spark,11+48*glow+27*spark]
  for(let j=0;j<3;j++)im.data[i+j]=x<505-y/9?day[j]*(1-cloud)+cloud*255:night[j]
  im.data[i+3]=255
 }
 c.putImageData(im,0,0)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<730;i++){
  const x=507+random()*453,y=random()*im.height,r=random()**5
  c.fillStyle='rgba(225,255,190,'+(.15+r*.75)+')'
  c.fillRect(x,y,.5+r,.5+r)
  if(r>.88){
   const shine=c.createRadialGradient(x,y,0,x,y,6)
   shine.addColorStop(0,'#ccff9ab0');shine.addColorStop(1,'#73ff6000')
   c.fillStyle=shine;c.fillRect(x-6,y-6,12,12)
  }
 }
 return c.canvas
}
async function texture(name:string){
 const img=new Image()
 img.src='./api/item?name='+encodeURIComponent(name)
 try{await img.decode()}catch{
  const label=name==='Block'?'Erde':name
  throw Error('Die lokale Java-Textur „'+label+'“ fehlt für das Blumenfeld. Minecraft Java einmal starten. Ein Spielstand ist nicht nötig.')
 }
 return img
}
function field(c:CanvasRenderingContext2D,ground:HTMLImageElement,flower:HTMLImageElement,center:number){
 const tile=surface(16,16)
 tile.drawImage(ground,0,0,16,16)
 const dirt=tile.getImageData(0,0,16,16).data
 const floor=surface(width,height-horizon),im=floor.createImageData(width,height-horizon)
 // Inverse perspective map, one block per 16 texels, camera 2.45 blocks high.
 for(let y=0;y<im.height;y++){
  const size=(y+1)/2.45,depth=Math.floor(16*960/size)&15
  for(let x=0;x<width;x++){
   const index=4*(16*depth+(Math.floor((x-center)*16/size+8)&15))
   const pixel=4*(y*width+x)
   const shade=.91+.12*Math.cos((x-center)*Math.PI*2/size)
   for(let j=0;j<3;j++)im.data[pixel+j]=dirt[index+j]*shade
   im.data[pixel+3]=255
  }
 }
 floor.putImageData(im,0,0)
 c.drawImage(floor.canvas,0,horizon)
 const random=seeded(240)
 c.imageSmoothingEnabled=false
 for(let row=105;row>=3;row--){
  const size=960/(row+.23)
  const count=Math.ceil(660/size)+1
  for(let i=-count;i<=count;i++){
   if(!i)continue
   const x=center+size*(i+(random()-.5)*.23),y=horizon+size*(2.45+(random()-.5)*.2)
   c.fillStyle='#190e047a'
   c.beginPath();c.ellipse(x,y,size*.31,size*.066,0,0,Math.PI*2);c.fill()
   const w=Math.round(size*(1.12+random()*.15))
   c.drawImage(flower,Math.round(x-w/2),Math.round(y-w),w,w)
  }
 }
 const mist=c.createLinearGradient(0,horizon,0,horizon+170)
 mist.addColorStop(0,'#fff797');mist.addColorStop(.1,'#ffec84ee');mist.addColorStop(.24,'#ffec8444');mist.addColorStop(1,'#ffef9a00')
 c.fillStyle=mist;c.fillRect(0,horizon,width,200)
}

export async function makeComparison():Promise<HTMLCanvasElement>{
 const [ground,flower]=await Promise.all([texture('Block'),texture('Löwenzahn')])
 const c=surface(width,height)
 c.drawImage(sky(),0,0,width,horizon)
 for(const right of [false,true]){
  const edge=right?width:0
  c.save()
  c.beginPath();c.moveTo(edge,0);c.lineTo(1010,0);c.lineTo(890,height);c.lineTo(edge,height);c.closePath();c.clip()
  field(c,ground,flower,right?1440:480)
  if(right){
   const dusk=c.createLinearGradient(0,horizon,0,height)
   dusk.addColorStop(0,'#0c210ec7');dusk.addColorStop(.54,'#071b193b');dusk.addColorStop(1,'#000d13a1')
   c.fillStyle=dusk;c.fillRect(0,horizon,width,height-horizon)
  }
  c.restore()
 }
 const seam=c.createLinearGradient(980,-30/9,1040,30/9)
 seam.addColorStop(0,'#0000');seam.addColorStop(.5,'#0009');seam.addColorStop(1,'#0000')
 c.fillStyle=seam;c.fillRect(0,0,width,height)
 c.strokeStyle='#090e12';c.lineWidth=5
 c.beginPath();c.moveTo(1010,0);c.lineTo(890,height);c.stroke()
 return c.canvas
}
