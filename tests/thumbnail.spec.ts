import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'

test('Thumbnail-Export funktioniert ohne lokale Minecraft-Texturen',async({page})=>{
 await page.route('**/api/item?*',route=>route.fulfill({status:404}))
 await page.route('**/api/items',route=>route.fulfill({json:{items:[],armor:[]}}))
 await page.goto('/')
 await page.getByRole('button',{name:'Einstellungen'}).click()
 await page.getByLabel(/Beta-Modus/).check()
 await page.getByRole('button',{name:'Fertig'}).click()
 await page.getByRole('button',{name:'Thumbnail-Modus'}).click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 await expect(editor.getByRole('status')).toContainText('Der Farbverlauf bleibt aktiv')
 await editor.getByRole('button',{name:'0 vs. 48 Stunden',exact:true}).click()
 await expect(editor.getByRole('status')).toContainText('Blocktexturen fehlen',{timeout:30000})
 await expect(editor.getByRole('button',{name:'Thumbnail-PNG'})).toBeEnabled()
 const output=page.waitForEvent('download')
 await editor.getByRole('button',{name:'Thumbnail-PNG'}).click()
 expect((await output).suggestedFilename()).toMatch(/-Thumbnail\.png$/)
})

test('Defektes eingebettetes Bild blockiert das Thumbnail nicht',async({page})=>{
 await page.goto('/')
 await expect(page.getByText('Lokal gespeichert',{exact:true})).toBeVisible()
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
  const request=indexedDB.open('realtm-render-studio')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   const transaction=db.transaction('studio','readwrite')
   const store=transaction.objectStore('studio')
   const current=store.get('current')
   current.onsuccess=()=>store.put({...current.result,thumbnail:{
    a:'#ff0000',b:'#111111',rays:false,layers:[
     {kind:'image',name:'Defektes Bild',data:'data:image/png;base64,abcd',x:960,y:540,size:100,angle:0,color:'#ffffff',stroke:0,opacity:100}
    ]
   }},'current')
   transaction.onerror=()=>reject(transaction.error)
   transaction.oncomplete=()=>{db.close();resolve()}
  }
 }))
 await page.reload()
 await page.getByRole('button',{name:'Einstellungen'}).click()
 await page.getByLabel(/Beta-Modus/).check()
 await page.getByRole('button',{name:'Fertig'}).click()
 await page.getByRole('button',{name:'Thumbnail-Modus'}).click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 await expect(editor.getByRole('status')).toContainText('Ein Projektbild konnte nicht angezeigt werden')
 await expect(editor.getByRole('button',{name:'Thumbnail-PNG'})).toBeEnabled()
 await editor.getByRole('button',{name:'Ebene löschen',exact:true}).click()
 await expect(editor.getByRole('button',{name:'Defektes Bild',exact:true})).toHaveCount(0)
})
test('Beta-Thumbnail mit Ebenen, PNG-Export und Projekt-Restore',async({page})=>{
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await page.goto('/')
 await expect(button('Thumbnail-Modus')).toHaveCount(0)
 await button('Einstellungen').click()
 await page.getByLabel(/Beta-Modus/).check()
 await button('Fertig').click()
 await button('Thumbnail-Modus').click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 const canvas=editor.locator('canvas')
 const png=button('Thumbnail-PNG')
 await expect(png).toBeEnabled({timeout:30000})
 await expect(editor.getByRole('status')).toContainText('1920 × 1080',{timeout:30000})
 await page.screenshot({path:'qa-results/editor.png'})
 await button('Frost · Challenge').click()
 await expect(png).toBeEnabled({timeout:30000})
 await expect(editor.getByRole('status')).toContainText('1920 × 1080',{timeout:30000})
 await editor.getByLabel('Titeltext').fill('TEST')
 await button('Ebene duplizieren').click()
 await expect(editor.locator('nav button')).toHaveCount(4)
 await page.keyboard.press('Delete')
 await expect(editor.locator('nav button')).toHaveCount(3)
 const selectedTitle=editor.getByRole('button',{name:'TEST',exact:true})
 await selectedTitle.click()
 await expect(selectedTitle).toHaveAttribute('aria-pressed','true')
 const outline=editor.locator('.thumb-hitbox')
 const layerCenter=()=>outline.evaluate(polygon=>{
  const points=Array.from((polygon as SVGPolygonElement).points)
  return {
   x:points.reduce((sum,p)=>sum+p.x,0)/points.length,
   y:points.reduce((sum,p)=>sum+p.y,0)/points.length
  }
 })
 const initial=await layerCenter()
 await canvas.scrollIntoViewIfNeeded()
 const box=(await canvas.boundingBox())!
 const start={x:box.x+box.width*initial.x/1920,y:box.y+box.height*initial.y/1080}
 const delta={x:-72,y:48}
 await page.mouse.move(start.x,start.y,{steps:2})
 await page.mouse.down()
 await page.mouse.move(start.x+delta.x,start.y+delta.y,{steps:5})
 await page.mouse.up()
 await expect(selectedTitle).toHaveAttribute('aria-pressed','true')
 const expected={x:initial.x+delta.x*1920/box.width,y:initial.y+delta.y*1080/box.height}
 await expect.poll(async()=>{
  const actual=await layerCenter()
  return Math.hypot(actual.x-expected.x,actual.y-expected.y)
 }).toBeLessThan(3)
 const event=page.waitForEvent('download')
 await png.click()
 const buffer=await readFile(await (await event).path())
 expect([buffer.readUInt32BE(16),buffer.readUInt32BE(20)]).toEqual([1920,1080])
 expect(buffer.equals(Buffer.from(await canvas.evaluate(c=>c.toDataURL().split(',')[1]),'base64'))).toBe(true)
 await editor.locator('input[accept^="image/png"]').setInputFiles({name:'Bild.png',mimeType:'image/png',buffer})
 await expect(button('Bild.png')).toBeVisible()
 await button('Nach hinten').click()
 const layout=page.waitForEvent('download')
 await button('Layout speichern').click()
 const file=await (await layout).path()
 await button('Clean').click()
 await expect(button('Bild.png')).toHaveCount(0)
 await editor.getByLabel('Layout laden').setInputFiles(file)
 await expect(button('Bild.png')).toBeVisible()
 await button('Übernehmen').click()
 await expect(editor).toHaveCount(0)
 await expect(page.getByText('Lokal gespeichert',{exact:true})).toBeVisible()
 const stored=await page.evaluate(()=>new Promise<{name:string;x:number;y:number}[]>((resolve,reject)=>{
  const db=indexedDB.open('realtm-render-studio')
  db.onsuccess=()=>{
   const current=db.result.transaction('studio').objectStore('studio').get('current')
   current.onsuccess=()=>{resolve(current.result?.thumbnail?.layers??[]);db.result.close()}
   current.onerror=reject
  }
 }))
 const savedTitle=stored.find(layer=>layer.name==='TEST')
 expect(savedTitle).toBeDefined()
 expect(Math.hypot(savedTitle!.x-expected.x,savedTitle!.y-expected.y)).toBeLessThan(3)
 await page.reload()
 await button('Thumbnail-Modus').click()
 await expect(png).toBeEnabled()
 await expect(button('TEST')).toBeVisible()
 await expect(button('Bild.png')).toBeVisible()
 await button('Verwerfen').click()
 await expect(editor).toHaveCount(0)
 await button('Projektmenü').click()
 const projectEvent=page.waitForEvent('download')
 await button('Projektdatei herunterladen').click()
 const project=await projectEvent
 expect(project.suggestedFilename()).toMatch(/\.rrender$/)
 const data=await readFile(await project.path())
 expect(data.subarray(0,7).toString()).toBe('RRENDER')
 await button('Projektmenü').click()
 await button('Neues Projekt').click()
 await page.getByLabel('Projektdatei',{exact:true}).setInputFiles(await project.path())
 await expect(page.getByText('Projekt geöffnet',{exact:true})).toBeVisible()
 await button('Thumbnail-Modus').click()
 await expect(button('Bild.png')).toBeVisible()
 await expect(button('TEST')).toBeVisible()
})

test('Alle sechs Minecraft-Welten mit Originaltexturen',async({page})=>{
 const assets=await page.request.get('/api/item?name=world:oak_log')
 test.skip(!assets.ok(),'Minecraft-Blocktexturen nicht installiert')
 await page.goto('/')
 await page.getByRole('button',{name:'Einstellungen'}).click()
 await page.getByLabel(/Beta-Modus/).check()
 await page.getByRole('button',{name:'Fertig'}).click()
 await page.getByRole('button',{name:'Thumbnail-Modus'}).click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 const images=new Set<string>()
 for(const name of ['Wald','Skyblock','Nether','Eisberge','End','Diamantmine']){
  await editor.getByLabel('Hintergrundkulisse').selectOption(name)
  await expect(editor.getByRole('button',{name:'Thumbnail-PNG'})).toBeEnabled({timeout:15000})
  await expect(editor.getByText(/Unschärfe/)).toBeVisible()
  const preview=await editor.locator('canvas').evaluate(canvas=>{
   const out=document.createElement('canvas')
   out.width=400;out.height=225
   out.getContext('2d')!.drawImage(canvas,0,0,400,225)
   return out.toDataURL()
  })
  images.add(preview)
  const {writeFile}=await import('node:fs/promises')
  await writeFile('qa-results/'+name+'.png',Buffer.from(preview.split(',')[1],'base64'))
 }
 expect(images.size).toBe(6)
})
