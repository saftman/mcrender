import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { strict as assert } from 'node:assert'

const bundle=await build({
 stdin:{contents:`import { fresh, useStudio } from './src/store'
 import { attachment, freeItem } from './src/model'
 import { defaultSkin } from './src/skins'
 import { applyThumbnailStyle, thumbnailStyles } from './src/thumbnail-styles'
 const project=fresh()
 project.actors[0].skin=defaultSkin.toDataURL()
 project.actors[0].attachments.push(attachment('Diamant'))
 project.sceneItems=[freeItem(attachment('PNG','custom','handL',defaultSkin.toDataURL()))]
 const load=useStudio.getState().load
 for(const style of thumbnailStyles){
  const assets=[...style.gear,...(style.props??[])].map(item=>item.name)
  const {actor,props,camera,look,lights}=applyThumbnailStyle(style,project.actors[0],project.look,assets,['diamond','netherite'],true,true)
  load(JSON.parse(JSON.stringify({...project,actors:[actor],sceneItems:props,camera,look,lights})))
 }
 load(JSON.parse(JSON.stringify(project)))
 const previous=useStudio.getState().project
 const cases={
  pose:p=>p.actors[0].pose.head='bad',
  camera:p=>delete p.camera.target,
  cameraZoom:p=>p.camera.zoom=0,
  cameraFov:p=>p.camera.fov=180,
  cameraProjection:p=>p.camera.projection='invalid',
  cameraOrthographic:p=>{p.camera.projection='orthographic';p.camera.position=p.camera.target},
  transform:p=>p.actors[0].proportions=null,
  scene:p=>p.sceneItems={},
  duplicate:p=>p.sceneItems.push({...p.sceneItems[0]}),
  empty:p=>p.actors[0].attachments.push(null),
  source:p=>p.sceneItems[0].data='https://invalid.local/png',
  light:p=>p.lights[0].position=[1,2]
 }
 const accepted=[]
 for(const [name,mutate] of Object.entries(cases)){
  const invalid=structuredClone(project)
  mutate(invalid)
  try{load(invalid);accepted.push(name)}catch{}
 }
 window.result={accepted,unchanged:previous===useStudio.getState().project}`,
 resolveDir:process.cwd()},bundle:true,define:{'process.env.NODE_ENV':'"production"'},write:false
})
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.route('http://127.0.0.1/',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
 await page.goto('http://127.0.0.1/')
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const result=await page.evaluate(()=>window.result)
 console.log(result)
 assert.deepEqual(result,{accepted:[],unchanged:true})
}finally{await browser.close()}
