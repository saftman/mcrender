type Context = CanvasRenderingContext2D
import {pixelLabel} from './glyphs'
type Paint = string | CanvasGradient

function gradient(c:Context,x:number,y:number,endX:number,endY:number,...colors:string[]){
 const g=c.createLinearGradient(x,y,endX,endY)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}

function polygon(c:Context,paint:Paint,...points:number[]){
 const path=new Path2D()
 path.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1])
 path.closePath()
 c.fillStyle=paint
 c.fill(path)
}

function box(c:Context,paint:Paint,x:number,y:number,w:number,h:number){
 c.fillStyle=paint
 c.fillRect(x,y,w,h)
}

function ellipse(c:Context,paint:Paint,x:number,y:number,w:number,h=w){
 const p=new Path2D()
 p.ellipse(x,y,w,h,0,0,Math.PI*2)
 c.fillStyle=paint
 c.fill(p)
}

// Use the measured ink, including the pixel font's asymmetric side bearings.
function label(c:Context,text:string,color:string,size:number,width:number,depth:number){
 if(pixelLabel(c,text,color,size*.88,width,depth))return
 c.font=size+'px "Press Start 2P", monospace'
 c.textAlign='left'
 c.textBaseline='alphabetic'
 const m=c.measureText(text)
 const w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
 const x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2
 const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
 c.save()
 if(w>width)c.scale(width/w,width/w)
 c.fillStyle='#080916aa'
 c.fillText(text,x+depth,y+depth)
 c.fillStyle=color
 c.fillText(text,x,y)
 c.restore()
}

export function drawBadge(c:Context,color:string,text:string):void{
 c.save()
 ellipse(c,'#131522',2,3,87)
 ellipse(c,'#fff',-1,-1,88)
 ellipse(c,color,-1,-1,85)
 ellipse(c,'#fff',-1,-1,76)
 ellipse(c,color,-1,-1,69)
 ellipse(c,gradient(c,-46,-65,30,68,'#ffffff25','#ffffff00','#190a2020'),-1,-1,69)
 c.translate(-1,-1)
 label(c,text,'#fff',90,108,5)
 c.restore()
}

export function drawQuestion(c:Context,color:string,text:string):void{
 c.save()
 box(c,'#08090d',-240,-111,480,222)
 box(c,color,-231,-102,462,204)
 box(c,'#ffffff7a',-231,-102,462,3)
 box(c,'#06070a',-221,-92,442,184)
 box(c,gradient(c,-125,-88,-72,90,'#232426','#161719','#09090b'),-218,-89,436,178)
 label(c,text,color,152,408,8)
 c.restore()
}

export function drawPodium(c:Context,color:string):void{
 c.save()
 // The reflection fades into the caller's floor without masking other layers.
 const contact=c.createRadialGradient(0,0,0,0,0,1)
 contact.addColorStop(0,'#000000ad')
 contact.addColorStop(1,'#00000000')
 c.save()
 c.translate(0,160)
 c.scale(136,30)
 ellipse(c,contact,0,0,1)
 c.restore()
 c.save()
 c.translate(0,344)
 c.scale(1,-1)
 c.globalAlpha*=.25
 polygon(c,gradient(c,0,145,0,-94,'#17191e','#35383c99','#17191e00'),
  -70,150,79,148,69,-94,-62,-94)
 box(c,color,-88,143,168,29)
 c.globalAlpha*=.55
 box(c,color,-38,-27,80,54)
 c.restore()

 // Plinth, with a bright front lip and a recessed black support.
 polygon(c,'#08090c',-88,141,-63,114,104,114,104,145,80,172,-88,172)
 polygon(c,color,-88,141,-63,114,104,114,104,145,80,172,-88,172)
 polygon(c,'#06091583',80,141,104,114,104,145,80,172)
 box(c,gradient(c,-88,0,80,0,'#ffffff45','#ffffff0a','#00000048'),-88,141,168,31)
 box(c,'#ffffff96',-88,140,168,2)
 polygon(c,'#101115',-76,136,-62,117,93,117,75,136)
 box(c,'#222327',-76,130,151,7)
 box(c,'#67676c',-76,130,151,2)

 // Upright, including the side in perspective and a cast shadow under the desk.
 polygon(c,'#0a0a0d',67,-119,85,-136,85,113,67,130)
 polygon(c,'#414145',67,-119,71,-123,71,126,67,130)
 box(c,gradient(c,-73,0,68,0,'#111116','#393a3d','#303135','#17171a'),-73,-119,141,249)
 box(c,gradient(c,0,-119,0,130,'#000000df','#0707120a','#00000024','#00000080'),-73,-119,141,249)
 box(c,'#ffffff55',-73,-119,2,249)
 box(c,'#050507',-60,-111,119,23)
 box(c,gradient(c,0,-108,0,-88,'#68696b','#36373b'),-59,-109,117,19)
 box(c,'#939499',-59,-91,117,2)

 // Raised square buzzer.
 box(c,'#0303049e',-43,-30,88,68)
 box(c,'#141517',-46,-34,86,66)
 box(c,'#c6c7cb',-45,-33,84,63)
 box(c,color,-42,-30,78,57)
 box(c,gradient(c,-24,-30,15,27,'#ffffff33','#ffffff00','#00000033'),-42,-30,78,57)
 box(c,'#00000068',-42,24,78,3)

 // Glazed sloping top. Keep the highest edge at y = -172.
 polygon(c,color,-105,-135,-78,-172,105,-172,105,-150,78,-113,-105,-113)
 polygon(c,'#00000090',105,-172,78,-135,78,-113,105,-150)
 polygon(c,gradient(c,0,-172,0,-135,'#ffffff5c','#ffffff05','#0909152a'),
  -78,-172,105,-172,78,-135,-105,-135)
 box(c,gradient(c,0,-135,0,-113,'#08091451','#070711b0'),-105,-135,183,22)
 box(c,'#ffffff90',-105,-136,183,2)
 box(c,'#ffffff65',-78,-172,183,2)
 c.restore()
}
