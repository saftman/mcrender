import {test,expect} from '@playwright/test'

test('Strg+S verknüpft zuerst eine Datei und schreibt danach mit Autosave in dieselbe Datei',async({page})=>{
 await page.clock.install()
 await page.addInitScript(()=>{
  const telemetry={picks:0,writes:[] as string[]}
  Object.assign(window,{saveTest:telemetry,showSaveFilePicker:async()=>{
   telemetry.picks++
   return {
    name:'Studio.rrender',
    queryPermission:async()=> 'granted',
    requestPermission:async()=> 'granted',
    createWritable:async()=>({
     write:async(blob:Blob)=>telemetry.writes.push(await blob.slice(0,7).text()),
     close:async()=>{},abort:async()=>{}
    })
   }
  }})
 })
 await page.goto('/')
 const state=()=>page.evaluate(()=>(window as Window&{saveTest?:{picks:number;writes:string[]}}).saveTest)
 const name=page.getByLabel('Projektname',{exact:true})
 await name.fill('Erstes Studio')
 await name.press('Control+s')
 await expect.poll(state).toEqual({picks:1,writes:['RRENDER']})
 await name.fill('Zweites Studio')
 await name.press('Control+s')
 await expect.poll(state).toEqual({picks:1,writes:['RRENDER','RRENDER']})
 await name.fill('Automatisch gespeichert')
 await page.clock.fastForward(181000)
 await expect.poll(state).toEqual({picks:1,writes:['RRENDER','RRENDER','RRENDER']})
})

test('Strg+S lädt eine .rrender-Datei herunter, wenn kein Dateidialog verfügbar ist',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'showSaveFilePicker',{value:undefined}))
 await page.goto('/')
 const download=page.waitForEvent('download')
 await page.getByLabel('Projektname',{exact:true}).press('Control+s')
 expect((await download).suggestedFilename()).toMatch(/\.rrender$/)
})
