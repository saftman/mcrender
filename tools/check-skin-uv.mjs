import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { strict as assert } from 'node:assert'

const bundle=await build({
 stdin:{contents:`import { defaultSkin, texture } from './src/skins'
 import { SkinObject } from 'skinview3d/libs/model.js'
 import { fitSkinSurfaces, makeSkinRelief } from './src/skin-surface'
 const ctx=defaultSkin.getContext('2d')
 const skin=new SkinObject()
 skin.map=texture(defaultSkin)
 fitSkinSurfaces(skin)
 const holes={}
 for (const part of [skin.leftArm,skin.rightArm,skin.leftLeg,skin.rightLeg,skin.head,skin.body]){
  const uv=part.innerLayer.geometry.getAttribute('uv')
  for(let face=0;face<uv.count;face+=4){
   const u=uv.getX(face),v=uv.getY(face)
   const w=Math.round(64*Math.abs(uv.getX(face+1)-u)),h=Math.round(64*Math.abs(uv.getY(face+2)-v))
   const x=Math.round(64*Math.min(u,uv.getX(face+1))),y=Math.round(64*(1-Math.max(v,uv.getY(face+2))))
   const data=ctx.getImageData(x,y,w,h).data
   for(let i=3;i<data.length;i+=4)if(data[i]!==255)holes[part.name]=(holes[part.name]??0)+1
  }
 }
 const left=makeSkinRelief(skin).find(m=>m.parent===skin.leftArm.innerLayer.parent)
 left.geometry.computeBoundingBox()
 window.report={holes,leftSleeveHeight:left.geometry.boundingBox.max.y-left.geometry.boundingBox.min.y}`,
 resolveDir:process.cwd()},bundle:true,write:false
})
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const report=await page.evaluate(()=>window.report)
 console.log(report)
 assert.deepEqual(report.holes,{})
 assert.ok(report.leftSleeveHeight<1.2,'The decorative sleeve stripe must not cover an entire arm side')
}finally{await browser.close()}
