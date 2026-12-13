export function paintPixelHearts(ctx:CanvasRenderingContext2D){
 const heart=['01100110','11111111','11111111','01111110','00111100','00011000']
 const shade=ctx.createRadialGradient(960,484,20,960,484,950)
 shade.addColorStop(0,'#ff401d')
 shade.addColorStop(.38,'#5e1522')
 shade.addColorStop(1,'#0d0716')
 ctx.fillStyle=shade
 ctx.fillRect(0,0,1920,1080)
 for(let row=0;row<8;row++){
  for(let col=0;col<13;col++){
   const x=col*162-50+(row%2)*81,y=row*138-48
   for(let j=0;j<heart.length;j++)for(let i=0;i<8;i++){
    if(heart[j][i]==='1'){
     ctx.fillStyle=j<2?'#ff3a4938':'#d11a423b'
     ctx.fillRect(x+i*15,y+j*15,15,15)
    }
   }
  }
 }
}
