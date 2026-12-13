import {build} from 'esbuild'
const bundle=await build({entryPoints:['src/project-file.ts'],write:false,bundle:true,platform:'node',format:'esm'})
const {decodeProject}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
import { chromium } from '@playwright/test'
import { cpus, totalmem } from 'node:os'
import { readFile,writeFile,mkdir } from 'node:fs/promises'

const root=process.env.REALTM_BENCH_URL??'http://127.0.0.1:47831/'
const software=process.env.REALTM_SWIFT==='1'
const args=['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
if(software)args.push('--use-angle=swiftshader')
const browser=await chromium.launch({channel:process.env.REALTM_BROWSER??'chrome',args})
const report={adapter:null,hardware:{cpu:cpus()[0]?.model,ramGiB:Math.round(totalmem()/2**30)},browser:browser.version(),softwareRequested:software,viewport:'1440 × 900',scenes:[],exports:[]}
const time=()=>performance.now()
const rounded=n=>Math.round(n*10)/10
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',message=>{if(message.text().includes('THREE.WebGLProgram'))errors.push(message.text())})
 await page.goto(root)
 const canvas=page.locator('.artboard canvas')
 await canvas.waitFor()
 report.adapter=await page.evaluate(()=>{
  const gl=document.querySelector('.artboard canvas')?.getContext('webgl2')
  if(!gl)throw new Error('Der Editor läuft ohne WebGL 2.')
  const details=gl.getExtension('WEBGL_debug_renderer_info')
  return {renderer:details?gl.getParameter(details.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),samples:gl.getParameter(gl.SAMPLES)||0}
 })
 await page.getByRole('button',{name:'Projektmenü'}).click()
 const p=page.waitForEvent('download')
 await page.getByRole('button',{name:'Projektdatei herunterladen'}).click()
 const template={format:'realtm-render-studio/1',project:await decodeProject(new File([await readFile(await (await p).path())],'sample.rrender'))}
 const counts=(process.env.REALTM_COUNTS??'1,10,25,50').split(',').map(Number)
 async function exportPng(label){
  await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
  await page.getByLabel('Exportformat',{exact:true}).selectOption(label)
  const start=time(),event=page.waitForEvent('download',{timeout:120000})
  await page.getByRole('button',{name:'PNG herunterladen'}).click()
  const file=await event
  const data=await readFile(await file.path())
  await page.getByRole('button',{name:'PNG herunterladen'}).waitFor({state:'hidden'})
  return {ms:rounded(time()-start),width:data.readUInt32BE(16),height:data.readUInt32BE(20),bytes:data.length}
 }
 for(const count of counts){
  const next=structuredClone(template)
  const size=Math.ceil(Math.sqrt(count))
  next.project.actors=Array.from({length:count},(_,i)=>({...structuredClone(template.project.actors[0]),id:'actor-'+i,name:'Actor '+(i+1),rotation:[0,i%3*12-12,0],position:[(i%size-(size-1)/2)*1.23,0,-Math.floor(i/size)*1.34]}))
  if(count>1){
   const z=-Math.floor((count-1)/size)*.67
   next.project.camera={...next.project.camera,position:[1.5,2.1+size*.75,z+3.45+size*1.04],target:[0,.9,z]}
  }
  const start=time()
  await page.locator('input[aria-label="Projektdatei"]').setInputFiles({name:'benchmark.realtm.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(next))})
  await page.getByRole('button',{name:'Actor '+count,exact:true}).waitFor()
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const readyMs=rounded(time()-start)
  const frames=await page.evaluate(async ()=>{
   const canvas=document.querySelector('.artboard canvas')
   const rect=canvas.getBoundingClientRect()
   const x=rect.x+rect.width/2,y=rect.y+rect.height/2
   const values=[]
   let previous=await new Promise(requestAnimationFrame)
   for(let i=0;i<78;i++){
    canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:i%2?-1:1,clientX:x,clientY:y,bubbles:true,cancelable:true}))
    const now=await new Promise(requestAnimationFrame)
    if(i>7)values.push(now-previous)
    previous=now
   }
   return values
  })
  frames.sort((a,b)=>a-b)
  const median=rounded(frames[Math.floor(frames.length/2)]),p95=rounded(frames[Math.floor(frames.length*.95)])
  report.scenes.push({actors:count,firstFramesMs:readyMs,medianMs:median,p95Ms:p95,medianFps:rounded(1000/median)})
  report.exports.push({actors:count,...await exportPng('1920×1080')})
  if(count===1||count===50)report.exports.push({actors:count,...await exportPng('3840×2160')})
  console.log(JSON.stringify({scene:report.scenes.at(-1),export:report.exports.filter(result=>result.actors===count)}))
 }
 const closeExport=page.getByRole('button',{name:'Export schließen'})
 if(await closeExport.isVisible().catch(()=>false))await closeExport.click()
 const studioStart=time()
 await page.getByRole('button',{name:'Einstellungen'}).click()
 await page.getByLabel(/Beta-Modus/).check()
 await page.getByRole('button',{name:'Fertig'}).click()
 await page.getByRole('button',{name:'Thumbnail-Modus'}).click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 await editor.getByRole('button',{name:'Thumbnail-PNG'}).waitFor()
 await page.waitForFunction(()=>{
  const button=[...document.querySelectorAll('button')].find(node=>node.textContent?.includes('Thumbnail-PNG'))
  return button&&!button.hasAttribute('disabled')
 },{timeout:120000})
 const openMs=rounded(time()-studioStart)
 const fxStart=time()
 await editor.getByRole('button',{name:'Gefängnis · Ausbruch',exact:true}).click()
 await page.waitForFunction(()=>{
  const button=[...document.querySelectorAll('button')].find(node=>node.textContent?.includes('Thumbnail-PNG'))
  return button&&!button.hasAttribute('disabled')
 },{timeout:120000})
 const presetMs=rounded(time()-fxStart)
 report.thumbnail={openMs,presetMs,scene:await editor.locator('canvas').evaluate(canvas=>{
  const out=document.createElement('canvas');out.width=480;out.height=270
  out.getContext('2d').drawImage(canvas,0,0,480,270)
  return out.toDataURL().length
 })}
 await editor.getByRole('button',{name:'Verwerfen'}).click()
 console.log(JSON.stringify({thumbnail:report.thumbnail}))
 if(errors.length)throw new Error(errors.join('\n'))
 await mkdir('qa-results',{recursive:true})
 await writeFile('qa-results/benchmark.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify({adapter:report.adapter,hardware:report.hardware,browser:report.browser}))
}finally{await browser.close()}
