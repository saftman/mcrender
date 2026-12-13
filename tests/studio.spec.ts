import {readPortable} from '../src/portable'
import { expect,test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('lokal starten, Pose anwenden, Skin ersetzen und transparente PNG-Datei exportieren',async ({page,context},info)=>{
 const errors:string[]=[], external:string[]=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',entry=>{if(entry.type()==='error'&&entry.text().includes('THREE.WebGLProgram'))errors.push(entry.text())})
 page.on('request',req=>{if(/^https?:\/\//.test(req.url())&&!req.url().startsWith(String(info.project.use.baseURL)+'/'))external.push(req.url())})
 await page.goto('/')
 await expect(page.getByRole('heading',{name:'Thumbnail-Look'})).toBeVisible()
 await expect(page.getByRole('button',{name:'Transparent',exact:true})).toHaveAttribute('aria-pressed','true')
 await expect(page.getByRole('alert')).toHaveCount(0)
 await page.screenshot({path:info.outputPath('studio-basis.png')})
 await page.getByRole('textbox',{name:'Posen suchen'}).fill('Shocked')
 await page.getByRole('button',{name:'Shocked',exact:true}).click()
 await page.getByRole('button',{name:'Pose',exact:true}).click()
 const head=page.getByRole('spinbutton',{name:'Gelenkrotation X'})
 await expect(head).toHaveValue('-13')
 const data=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64
  const c=canvas.getContext('2d')!;c.fillStyle='#1994be'
  for(const [x,y,w,h] of [[0,0,32,16],[0,16,56,16],[16,48,32,16]])c.fillRect(x,y,w,h)
  return canvas.toDataURL().split(',')[1]
 })
 await page.getByLabel('Skin-PNG',{exact:true}).setInputFiles({name:'Test-Skin.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
 await expect(page.getByRole('button',{name:'Test-Skin',exact:true})).toBeVisible()
 await expect(head).toHaveValue('-13')
 await expect(page.getByText('Lokal gespeichert')).toBeVisible()
 await page.reload()
 await expect(page.getByRole('button',{name:'Test-Skin',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 await page.getByLabel('Kamera-Preset').selectOption('Frontal')
 await page.getByRole('button',{name:'Look',exact:true}).click()
 await expect(page.getByLabel('Kantenstil')).toHaveValue('rim')
 await context.setOffline(true)
 await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
 await page.getByLabel('Exportformat',{exact:true}).selectOption('1280×720')
 const result=page.waitForEvent('download')
 await page.getByRole('button',{name:'PNG herunterladen'}).click()
 const download=await result
 const bytes=await readFile((await download.path())!)
 await download.saveAs(info.outputPath('freisteller-1280.png'))
 expect(bytes.readUInt32BE(16)).toBe(1280)
 expect(bytes.readUInt32BE(20)).toBe(720)
 const metrics=await page.evaluate(async base64=>{
  const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode()
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
  const c=canvas.getContext('2d')!
  c.drawImage(image,0,0)
  const data=c.getImageData(0,0,canvas.width,canvas.height).data
  let transparent=0,white=0,blue=0,shadow=0
  for(let i=0;i<data.length;i+=4){
   const [r,g,b,a]=data.subarray(i,i+4)
   if(a===0)transparent++
   if(a>240&&r>148&&g>157&&b>170&&Math.max(r,g,b)-Math.min(r,g,b)<47)white++
   if(a>245&&b>1.3*r&&g>1.15*r)blue++
   if(a>4&&a<150&&r<60&&g<50&&b<70)shadow++
  }
  return {transparent,white,blue,shadow,corner:data[3]}
 },bytes.toString('base64'))
 expect(metrics.corner).toBe(0)
 expect(metrics.transparent).toBeGreaterThan(500000)
 expect(metrics.white).toBeLessThan(2600)
 expect(metrics.blue).toBeGreaterThan(10000)
 expect(metrics.shadow).toBeGreaterThan(500)
 await page.getByLabel('Kantenstil').selectOption('off')
 await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
 const plainEvent=page.waitForEvent('download')
 await page.getByRole('button',{name:'PNG herunterladen'}).click()
 const plain=await plainEvent
 const plainBytes=await readFile((await plain.path())!)
 const highlights=await page.evaluate(async ({effect,plain})=>{
  async function pixels(value:string){
   const image=new Image();image.src='data:image/png;base64,'+value;await image.decode()
   const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
   const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0)
   return ctx.getImageData(0,0,canvas.width,canvas.height).data
  }
  const [a,b]=await Promise.all([pixels(effect),pixels(plain)])
  let count=0
  for(let i=0;i<a.length;i+=4)if(a[i+3]>245&&a[i]+a[i+1]+a[i+2]>b[i]+b[i+1]+b[i+2]+9)count++
  return count
 },{effect:bytes.toString('base64'),plain:plainBytes.toString('base64')})
 expect(highlights).toBeGreaterThan(70)
 expect(highlights).toBeLessThan(3200)
 expect(errors).toEqual([])
 expect(external).toEqual([])
})

test('Java-Skin nach Username laden, separat herunterladen und offline aus dem Cache anwenden',async ({page,context})=>{
 await page.goto('/')
 await expect(page.getByText('Lokal gespeichert')).toBeVisible()
 const png=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=64;c.height=64
  const ctx=c.getContext('2d')!;ctx.fillStyle='#7755aa';ctx.fillRect(0,0,64,32)
  return c.toDataURL()
 })
 await page.route('**/api/skin?username=ExampleName',route=>route.fulfill({json:{name:'ExampleName',model:'slim',data:png}}))
 await page.getByLabel('Minecraft-Username').fill('ExampleName')
 await page.getByRole('button',{name:'Skin laden',exact:true}).click()
 await expect(page.getByText('ExampleName · Skin geladen',{exact:true})).toBeVisible()
 await expect(page.getByLabel('Modell')).toHaveValue('slim')
 const event=page.waitForEvent('download')
 await page.getByRole('button',{name:'Aktuellen Skin als PNG speichern'}).click()
 expect((await event).suggestedFilename()).toBe('ExampleName.png')
 await page.unroute('**/api/skin?username=ExampleName')
 await context.setOffline(true)
 await page.getByRole('button',{name:'Skin laden',exact:true}).click()
 await expect(page.getByText('ExampleName · Skin aus lokalem Cache',{exact:true})).toBeVisible()
})

test('Haar- und Ärmel-Layer bilden ein begrenztes 3D-Relief',async ({page},info)=>{
 await page.goto('/')
 const skin=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')!
  ctx.scale(2,2)
  ctx.fillStyle='#384e8b'
  for(const [x,y,w,h] of [[0,0,32,16],[0,16,56,16],[16,48,32,16]])ctx.fillRect(x,y,w,h)
  ctx.fillStyle='#ff4466'
  for(const [x,y,w,h] of [[40,0,8,7],[40,8,8,4],[32,8,8,3],[40,44,16,4],[48,60,16,4]])ctx.fillRect(x,y,w,h)
  return c.toDataURL().split(',')[1]
 })
 await page.getByLabel('Skin-PNG',{exact:true}).setInputFiles({name:'Kanten-Test.png',mimeType:'image/png',buffer:Buffer.from(skin,'base64')})
 await expect(page.getByRole('button',{name:'Kanten-Test',exact:true})).toBeVisible()
 await page.getByLabel('Modell').selectOption('classic')
 await page.getByRole('textbox',{name:'Posen suchen'}).fill('Reaching Towards Camera')
 await page.getByRole('button',{name:'Reaching Towards Camera',exact:true}).click()
 await page.getByRole('button',{name:'Duplizieren'}).click()
 await page.getByRole('button',{name:'Pose',exact:true}).click()
 for(const [field,value] of [['Position X','-1.6'],['Position Y','1.12'],['Charaktergröße','0.55']]){
  const control=page.getByRole('spinbutton',{name:field,exact:true})
  await control.fill(value)
  await control.press('Enter')
 }
 await page.getByRole('button',{name:'Kanten-Test',exact:true}).click()
 await page.getByRole('button',{name:'Look',exact:true}).click()
 async function capture(first=false){
  await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
  if(first)await page.getByLabel('Exportformat',{exact:true}).selectOption('1280×720')
  const pending=page.waitForEvent('download')
  await page.getByRole('button',{name:'PNG herunterladen'}).click()
  const file=await pending
  await expect(page.getByRole('button',{name:'PNG herunterladen'})).toHaveCount(0)
  return (await readFile((await file.path())!)).toString('base64')
 }
 const withLayer=await capture(true)
 await page.screenshot({path:info.outputPath('kanten-haar-und-aermel.png')})
 await page.getByLabel('Außenlayer anzeigen').uncheck()
 const withoutLayer=await capture()
 const comparison=await page.evaluate(async ({withLayer,withoutLayer})=>{
  async function pixels(value:string){
   const image=new Image()
   image.src='data:image/png;base64,'+value
   await image.decode()
   const c=document.createElement('canvas');c.width=image.width;c.height=image.height
   const ctx=c.getContext('2d')!
   ctx.drawImage(image,0,0)
   return {data:ctx.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}
  }
  const front=await pixels(withLayer),base=await pixels(withoutLayer)
  let displaced=0,paintedTop=0,paintedLower=0
  for(let i=0;i<front.data.length;i+=4){
   if((front.data[i+3]>=150)!==(base.data[i+3]>=150))displaced++
   if(front.data[i+3]>245&&front.data[i]>base.data[i]+30){
    if(Math.floor(i/4/front.w)<front.h*.33)paintedTop++
    else paintedLower++
   }
  }
  return {displaced,paintedTop,paintedLower}
 },{withLayer,withoutLayer})
 expect(comparison.displaced).toBeGreaterThan(70)
 expect(comparison.displaced).toBeLessThan(5600)
 expect(comparison.paintedTop).toBeGreaterThan(300)
 expect(comparison.paintedLower).toBeGreaterThan(100)
})

test('Item-Posen wählen passendes Modell und passende Hand',async ({page},info)=>{
 await page.goto('/')
 const item=page.getByLabel('Gehaltenes Item')
 await expect(page.getByText(/^Minecraft Java |Keine lokale Minecraft-Installation/)).toBeVisible()
 test.skip((await item.locator('option').count())<4,'Benötigt eine lokale Minecraft-Java-JAR.')
 const sword=page.waitForResponse(r=>r.url().endsWith('/api/item?name=Schwert'))
 await page.getByRole('button',{name:'Sword Attack',exact:true}).click()
 expect((await sword).headers()['content-type']).toBe('image/png')
 await expect(item).toHaveValue('Schwert')
 await expect(page.getByLabel('Hand',{exact:true})).toHaveValue('handR')
 await page.screenshot({path:info.outputPath('schwert-pose.png')})
 const bow=page.waitForResponse(r=>r.url().endsWith('/api/item?name=Bogen'))
 await page.getByRole('textbox',{name:'Posen suchen'}).fill('Bow Aiming')
 await page.getByRole('button',{name:'Bow Aiming',exact:true}).click()
 expect((await bow).headers()['content-type']).toBe('image/png')
 await expect(item).toHaveValue('Bogen')
 await expect(page.getByLabel('Hand',{exact:true})).toHaveValue('handL')
 await page.getByRole('textbox',{name:'Posen suchen'}).fill('Standing')
 await page.getByRole('button',{name:'Standing',exact:true}).click()
 await expect(item).toHaveValue('')
})

test('Render-Modus entspricht dem PNG-Export mit 2× Supersampling',async ({page})=>{
 await page.goto('/')
 await page.getByLabel('Post-Processing',{exact:true}).uncheck()
 await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
 await page.getByLabel('Exportformat',{exact:true}).selectOption('1280×720')
 await expect(page.getByLabel('Kantenglättung',{exact:true})).toHaveValue('2')
 await page.getByRole('button',{name:'Export schließen',exact:true}).click()
 await page.getByRole('button',{name:'Render-Modus',exact:true}).click()
 const image=page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})
 await expect(image).toBeVisible()
 await expect.poll(()=>image.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBe(1280)
 await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'PNG herunterladen'}).click()
 const png=await pending
 const data=(await readFile((await png.path())!)).toString('base64')
 const difference=await image.evaluate(async (preview,value)=>{
  const exported=new Image();exported.src='data:image/png;base64,'+value
  await exported.decode()
  const canvas=document.createElement('canvas');canvas.width=exported.width;canvas.height=exported.height
  const c=canvas.getContext('2d')!
  c.drawImage(preview as HTMLImageElement,0,0)
  const a=c.getImageData(0,0,canvas.width,canvas.height).data
  c.clearRect(0,0,canvas.width,canvas.height)
  c.drawImage(exported,0,0)
  const b=c.getImageData(0,0,canvas.width,canvas.height).data
  let different=0
  for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1)different++
  return {different,firstAlpha:a[3]}
 },data)
 expect(difference.firstAlpha).toBe(0)
 expect(difference.different).toBeLessThan(12)
 await page.getByRole('button',{name:'Live-Ansicht',exact:true}).click()
 await expect(image).toHaveCount(0)
})

test('Render-Modus bleibt navigierbar und rastet Kameraansichten ein',async ({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 const x=page.getByRole('spinbutton',{name:'Kameraposition X',exact:true})
 const y=page.getByRole('spinbutton',{name:'Kameraposition Y',exact:true})
 const before=await x.inputValue()
 await page.getByRole('button',{name:'Render-Modus',exact:true}).click()
 await expect(page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})).toBeVisible({timeout:15000})
 const box=(await page.locator('.artboard canvas').boundingBox())!
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 await page.mouse.down({button:'middle'})
 await page.mouse.move(box.x+box.width/2+90,box.y+box.height/2-30,{steps:10})
 await page.mouse.up({button:'middle'})
 await expect(x).not.toHaveValue(before)
 await page.getByRole('button',{name:'Vorn',exact:true}).click()
 await expect(x).toHaveValue('0')
 await expect(y).toHaveValue('1.05')
 await page.getByRole('button',{name:'Live-Ansicht',exact:true}).click()
 await expect(page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})).toHaveCount(0)
})

test('Freie Ansicht und Export-Kamera sind getrennt, Num 0 wechselt und Adopt übernimmt',async ({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 const x=page.getByRole('spinbutton',{name:'Kameraposition X',exact:true})
 const y=page.getByRole('spinbutton',{name:'Kameraposition Y',exact:true})
 const z=page.getByRole('spinbutton',{name:'Kameraposition Z',exact:true})
 const before=[await x.inputValue(),await y.inputValue(),await z.inputValue()]
 const free=page.getByRole('button',{name:'Freie Ansicht',exact:true})
 const exported=page.getByRole('button',{name:'Export-Kamera',exact:true})
 await free.click()
 await expect(free).toHaveAttribute('aria-pressed','true')
 await page.keyboard.press('Numpad1')
 await expect(x).toHaveValue(before[0])
 await expect(y).toHaveValue(before[1])
 await expect(z).toHaveValue(before[2])
 await page.keyboard.press('Numpad0')
 await expect(exported).toHaveAttribute('aria-pressed','true')
 await page.keyboard.press('Numpad0')
 await expect(free).toHaveAttribute('aria-pressed','true')
 await page.getByRole('button',{name:'Als Export-Kamera übernehmen',exact:true}).click()
 await expect(exported).toHaveAttribute('aria-pressed','true')
 await expect(x).toHaveValue('0')
 await expect(y).toHaveValue('1.05')
 await free.click()
 await page.getByRole('button',{name:'Render-Modus',exact:true}).click()
 await expect(exported).toHaveAttribute('aria-pressed','true')
 await expect(page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})).toBeVisible({timeout:30000})
})

test('Asset-PNG ist immer transparent und nutzt die Render-Einstellungen',async ({page})=>{
 test.setTimeout(120000)
 await page.goto('/')
 await page.getByRole('button',{name:'Look',exact:true}).click()
 await page.getByRole('button',{name:'Farbe',exact:true}).click()
 await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Render-Einstellungen'})).toBeVisible()
 await page.getByLabel('Exportformat',{exact:true}).selectOption('1280×720')
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'Asset-PNG · transparent',exact:true}).click()
 const download=await pending
 expect((await download.suggestedFilename()).endsWith('-asset.png')).toBe(true)
 const bytes=await readFile((await download.path())!)
 expect(bytes.readUInt32BE(16)).toBe(1280)
 expect(bytes.readUInt32BE(20)).toBe(720)
 const alpha=await page.evaluate(async value=>{
  const image=new Image();image.src='data:image/png;base64,'+value
  await image.decode()
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
  const context=canvas.getContext('2d')!
  context.drawImage(image,0,0)
  return context.getImageData(0,0,1,1).data[3]
 },bytes.toString('base64'))
 expect(alpha).toBe(0)
})


test('Eigenes Item bearbeiten und echte Rüstung getrennt anlegen',async ({page},info)=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Items',exact:true}).click()
 const png=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=16
  const c=canvas.getContext('2d')!;c.fillStyle='#ff5a9c';c.fillRect(2,2,12,12)
  return canvas.toDataURL().split(',')[1]
 })
 await page.getByLabel('Eigenes PNG-Item',{exact:true}).setInputFiles({name:'Eigener-Würfel.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
 await expect(page.getByLabel('Ausgerüstete Items')).toContainText('Eigener-Würfel')
 await page.getByLabel('Item-Befestigung').selectOption('handL')
 await expect(page.getByLabel('Item-Befestigung')).toHaveValue('handL')
 const x=page.getByRole('spinbutton',{name:'Item-Position X',exact:true})
 await x.fill('0.2');await x.press('Enter')
 await expect(x).toHaveValue('0.2')
 await page.getByLabel('Eigenleuchten').check()
 const metadata=await (await page.request.get('/api/items')).json()
 test.skip(!metadata.armor.includes('diamond'),'Benötigt eine lokale Minecraft-Rüstungstextur.')
 await page.getByRole('button',{name:'Rüstung & Elytra',exact:true}).click()
 const helmet=page.waitForResponse(r=>r.url().endsWith('/api/armor?material=diamond&layer=1'))
 await page.getByLabel('Helm',{exact:true}).selectOption('diamond')
 expect((await helmet).headers()['content-type']).toBe('image/png')
 await page.getByLabel('Brustplatte',{exact:true}).selectOption('diamond')
 await page.getByLabel('Beinschutz',{exact:true}).selectOption('diamond')
 await page.getByLabel('Stiefel',{exact:true}).selectOption('diamond')
 await page.getByRole('button',{name:'Render-Modus',exact:true}).click()
 await expect(page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})).toBeVisible({timeout:15000})
 await expect(page.getByRole('alert')).toHaveCount(0)
 await page.screenshot({path:info.outputPath('ausruestung-und-ruestung.png')})
})

test('Eigene Pose mit Mitteltaste bearbeiten, lokal speichern und als JSON zurückladen',async ({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Pose',exact:true}).click()
 const rotation=page.getByRole('spinbutton',{name:'Gelenkrotation X',exact:true})
 const before=Number(await rotation.inputValue()),box=(await rotation.boundingBox())!
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
 await page.mouse.down({button:'middle'})
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2-39,{steps:9})
 await page.mouse.up({button:'middle'})
 const changed=Number(await rotation.inputValue())
 expect(changed).toBeGreaterThan(before+10)
 await page.getByRole('button',{name:'Rückgängig',exact:true}).click()
 await expect(rotation).toHaveValue(String(before))
 await page.getByRole('button',{name:'Wiederholen',exact:true}).click()
 await expect(rotation).toHaveValue(String(Number(changed.toFixed(2))))
 await page.getByRole('button',{name:'Pose speichern',exact:true}).click()
 await page.getByRole('textbox',{name:'Name der Pose'}).fill('Flanke links')
 await page.getByRole('textbox',{name:'Posen-Kategorie'}).fill('Studio')
 await page.getByRole('button',{name:'Speichern',exact:true}).click()
 await expect(page.getByText('Pose lokal gespeichert',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Flanke links zu Favoriten hinzufügen',exact:true}).click()
 const event=page.waitForEvent('download')
 await page.getByRole('button',{name:'Eigene Posen exportieren'}).click()
 const data=await readFile((await (await event).path())!)
 const library=await readPortable(new Blob([new Uint8Array(data)]),'pose') as any
 expect(library.poses[0].pose.head[0]).toBe(changed)
 await page.reload()
 await page.getByRole('button',{name:'Favoriten',exact:true}).click()
 await expect(page.getByRole('button',{name:'Flanke links',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Flanke links',exact:true}).click()
 await page.getByRole('button',{name:'Pose',exact:true}).click()
 await expect(rotation).toHaveValue(String(Number(changed.toFixed(2))))
 library.poses[0].name='Datei-Pose'
 await page.getByLabel('Posendatei',{exact:true}).setInputFiles({name:'posen.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))})
 await expect(page.getByRole('button',{name:'Datei-Pose',exact:true})).toBeVisible()
})

test('Rüstungslicht und Elytra laden Originaltexturen ohne die transparente Ausgabe zu füllen',async ({page},info)=>{
 await page.goto('/')
 const metadata=await (await page.request.get('/api/items')).json()
 test.skip(!metadata.elytra||!metadata.glint||!metadata.armor.includes('diamond'),'Benötigt die lokale Minecraft-Rüstung, Elytra und Glint-Textur.')
 const programErrors:string[]=[]
 page.on('console',message=>{if(message.text().includes('THREE.WebGLProgram'))programErrors.push(message.text())})
 await page.getByRole('button',{name:'Rüstung öffnen',exact:true}).click()
 await page.getByLabel('Rüstungsset',{exact:true}).selectOption('diamond')
 const glint=page.waitForResponse(r=>r.url().endsWith('/api/armor?material=glint&layer=1'))
 await page.getByLabel('Rüstung verzaubern').check()
 expect((await glint).ok()).toBe(true)
 const wings=page.waitForResponse(r=>r.url().endsWith('/api/armor?material=elytra&layer=1'))
 await page.getByLabel('Elytra',{exact:true}).selectOption('spread')
 expect((await wings).ok()).toBe(true)
 await expect(page.getByLabel('Brustplatte',{exact:true})).toBeDisabled()
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 await page.getByLabel('Kamera-Preset').selectOption('Rücken')
 await page.getByRole('button',{name:'Render-Modus',exact:true}).click()
 const preview=page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})
 await expect(preview).toBeVisible()
 const images=await preview.evaluate(async el=>{
  const image=el as HTMLImageElement
  await image.decode()
  const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight
  const ctx=c.getContext('2d')!;ctx.drawImage(image,0,0)
  let visible=0
  const pixels=ctx.getImageData(0,0,c.width,c.height).data
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>240)visible++
  return {corner:pixels[3],visible}
 })
 expect(images.corner).toBe(0)
 expect(images.visible).toBeGreaterThan(22000)
 expect(programErrors).toEqual([])
 await page.screenshot({path:info.outputPath('elytra-verzauberte-ruestung.png')})
})

test('Freies Szenenitem bleibt unabhängig und Flugkamera verändert den Render-Ausschnitt erst nach Übernahme',async ({page})=>{
 await page.goto('/')
 const metadata=await (await page.request.get('/api/items')).json()
 test.skip(!metadata.items.includes('Diamant'),'Benötigt das lokale Diamant-Item.')
 await page.getByRole('button',{name:'Items',exact:true}).click()
 await page.getByRole('button',{name:'Gegenstände',exact:true}).click()
 await page.getByRole('textbox',{name:'Minecraft-Items suchen'}).fill('Diamant')
 await page.getByLabel('Item auswählen',{exact:true}).selectOption('Diamant')
 await page.getByRole('button',{name:'In Szene',exact:true}).click()
 await expect(page.getByRole('button',{name:'Diamant',exact:true})).toBeVisible()
 const position=page.getByRole('spinbutton',{name:'Szenenitem-Position Y',exact:true})
 const y=Number(await position.inputValue())
 await page.keyboard.press('PageUp')
 await expect(position).toHaveValue(String(Number((y+.1).toFixed(2))))
 await page.keyboard.press('r')
 await expect(page.getByRole('button',{name:'Skalieren (R)'})).toHaveAttribute('aria-pressed','true')
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 const mode=page.getByLabel('Kameranavigation',{exact:true})
 const cameraPos=page.getByRole('spinbutton',{name:'Kameraposition Z',exact:true})
 const shot=await cameraPos.inputValue()
 await mode.selectOption('fixed')
 await expect(cameraPos).toHaveValue(shot)
 await mode.selectOption('fly')
 await page.locator('.artboard canvas').focus()
 await page.keyboard.down('w')
 await page.evaluate(async()=>{for(let i=0;i<16;i++)await new Promise(requestAnimationFrame)})
 await page.keyboard.up('w')
 await expect(cameraPos).toHaveValue(shot)
 await page.getByRole('button',{name:'Flugposition übernehmen',exact:true}).click()
 await expect(mode).toHaveValue('fixed')
 await expect(cameraPos).not.toHaveValue(shot)
})

test('Thumbnail-Presets rendern mit eigenem Skin und optionalem Hintergrund',async ({page},info)=>{
 test.setTimeout(180000)
 await page.goto('/')
 await page.getByRole('button',{name:'Pose',exact:true}).click()
 await page.getByLabel('Charaktername',{exact:true}).fill('Mein Thumbnail-Skin')
 await page.getByRole('button',{name:'Look',exact:true}).click()
 const control=page.getByLabel('Thumbnail-Preset',{exact:true})
 const apply=page.getByRole('button',{name:'Thumbnail-Preset anwenden',exact:true})
 await expect(control).toHaveValue('bastighg')
 await apply.click()
 await expect(page.getByText('BastiGHG · Hero angewendet',{exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Mein Thumbnail-Skin',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Render-Modus',exact:true}).click()
 const preview=page.getByRole('img',{name:'Gerenderte PNG-Vorschau'})
 await expect(preview).toBeVisible()
 const getSource=()=>preview.getAttribute('src')
 const first=await getSource()
 await preview.evaluate(async el=>{await (el as HTMLImageElement).decode()})
 await page.screenshot({path:info.outputPath('bastighg-thumbnail-preset.png')})
 const groups=await control.locator('optgroup').evaluateAll(groups=>groups.map(group=>[group.getAttribute('label'),group.children.length]))
 expect(groups).toEqual([['BastiGHG',6]])
 const values=await control.locator('option').evaluateAll(options=>options.map(option=>(option as HTMLOptionElement).value))
 for(const name of values.filter(name=>name!=='bastighg')){
  const previous=await getSource()
  await control.selectOption(name)
  await apply.click()
  await expect.poll(getSource).not.toBe(previous)
  await preview.evaluate(async el=>{await (el as HTMLImageElement).decode()})
 }
 await expect.poll(getSource).not.toBe(first)
 await expect(page.getByRole('button',{name:'Transparent',exact:true})).toHaveAttribute('aria-pressed','true')
 await page.getByLabel('Preset-Hintergrund übernehmen').check()
 await apply.click()
 await expect(page.getByRole('button',{name:'Verlauf',exact:true})).toHaveAttribute('aria-pressed','true')
})

test('Strg+C und Strg+V kopieren Figuren und Szenenitems, Entf lässt sich rückgängig machen',async ({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Aster',exact:true}).click()
 await page.keyboard.press('Control+c')
 await expect(page.getByText('Szenenauswahl kopiert',{exact:true})).toBeVisible()
 await page.keyboard.press('Control+v')
 await expect(page.getByRole('button',{name:'Aster Kopie',exact:true})).toBeVisible()
 await page.keyboard.press('Delete')
 await expect(page.getByRole('button',{name:'Aster Kopie',exact:true})).toHaveCount(0)
 await page.keyboard.press('Control+z')
 await expect(page.getByRole('button',{name:'Aster Kopie',exact:true})).toBeVisible()
 const metadata=await (await page.request.get('/api/items')).json()
 test.skip(!metadata.items.includes('Diamant'),'Benötigt das lokale Diamant-Item.')
 await page.getByRole('button',{name:'Items',exact:true}).click()
 await page.getByRole('button',{name:'Gegenstände',exact:true}).click()
 await page.getByLabel('Item auswählen',{exact:true}).selectOption('Diamant')
 await page.getByRole('button',{name:'In Szene',exact:true}).click()
 await page.getByRole('button',{name:'Diamant',exact:true}).click()
 await page.keyboard.press('Control+c')
 await page.keyboard.press('Control+v')
 await expect(page.getByRole('button',{name:'Diamant Kopie',exact:true})).toBeVisible()
 await page.keyboard.press('Delete')
 await expect(page.getByRole('button',{name:'Diamant Kopie',exact:true})).toHaveCount(0)
 await page.keyboard.press('Control+z')
 await expect(page.getByRole('button',{name:'Diamant Kopie',exact:true})).toBeVisible()
})

test('Hotkeys und Höhenachse bewegen den ganzen Charakter mit Undo',async ({page},info)=>{
 await page.goto('/')
 await expect(page.getByText('Lokal gespeichert')).toBeVisible()
 await page.keyboard.press('w')
 await expect(page.getByRole('button',{name:'Verschieben (W)'})).toHaveAttribute('aria-pressed','true')
 const pos=page.getByRole('spinbutton',{name:'Position Y'})
 await expect(pos).toHaveValue('0')
 await page.keyboard.press('PageUp')
 await expect(pos).toHaveValue('0.1')
 const canvas=page.locator('.artboard canvas')
 const bounds=(await canvas.boundingBox())!
 const shot=await canvas.screenshot({path:info.outputPath('transformationsgizmo.png')})
 const handle=await page.evaluate(async png=>{
  const image=new Image();image.src='data:image/png;base64,'+png;await image.decode()
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height
  const context=c.getContext('2d')!;context.drawImage(image,0,0)
  const pixels=context.getImageData(0,0,c.width,c.height).data
  const results:[number,number][]=[]
  for(let y=c.height*.45|0;y<c.height*.87;y++)for(let x=c.width*.4|0;x<c.width*.6;x++){
   const i=(y*c.width+x)*4
   if(pixels[i+1]>175&&pixels[i]<150&&pixels[i+2]<165&&pixels[i+1]>1.35*pixels[i]&&pixels[i+1]>1.35*pixels[i+2])results.push([x,y])
  }
  if(!results.length)return null
  const top=Math.min(...results.map(point=>point[1]))
  const tip=results.filter(point=>point[1]<top+9)
  return {x:tip.reduce((sum,p)=>sum+p[0],0)/tip.length/c.width,y:tip.reduce((sum,p)=>sum+p[1],0)/tip.length/c.height}
 },shot.toString('base64'))
 expect(handle).not.toBeNull()
 const x=bounds.x+bounds.width*handle!.x,y=bounds.y+bounds.height*handle!.y
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x,y-48,{steps:10})
 await page.mouse.up()
 await expect.poll(async()=>Number(await pos.inputValue())).toBeGreaterThan(.13)
 await page.keyboard.press('Control+z')
 await expect(pos).toHaveValue('0.1')
 await page.keyboard.press('e')
 await expect(page.getByRole('button',{name:'Drehen (E)'})).toHaveAttribute('aria-pressed','true')
 await page.keyboard.press('r')
 await expect(page.getByRole('button',{name:'Skalieren (R)'})).toHaveAttribute('aria-pressed','true')
})

test('Charakter duplizieren, Kamera wechseln und 4K-PNG gekachelt ausgeben',async ({page},info)=>{
 await page.goto('/')
 await expect(page.getByRole('button',{name:'Aster',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Duplizieren'}).click()
 await expect(page.getByRole('button',{name:'Aster Kopie',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Rückgängig'}).click()
 await expect(page.getByRole('button',{name:'Aster Kopie',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 await page.getByLabel('Kamera-Preset').selectOption('Isometrisch')
 await expect(page.getByLabel('Projektion')).toHaveValue('orthographic')
 await page.getByRole('button',{name:'PNG exportieren',exact:true}).click()
 await page.getByLabel('Exportformat',{exact:true}).selectOption('3840×2160')
 const result=page.waitForEvent('download')
 await page.getByRole('button',{name:'PNG herunterladen'}).click()
 const download=await result
 const buffer=await readFile((await download.path())!)
 expect(buffer.readUInt32BE(16)).toBe(3840)
 expect(buffer.readUInt32BE(20)).toBe(2160)
 const continuity=await page.evaluate(async data=>{
  const image=new Image();image.src='data:image/png;base64,'+data;await image.decode()
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
  const c=canvas.getContext('2d')!
  c.drawImage(image,0,0)
  const bands=[2044,2048,2052].map(x=>{
   const strip=c.getImageData(x,0,1,image.height).data
   return Array.from({length:image.height},(_,i)=>strip[i*4+3]).filter(a=>a>240).length
  })
  return bands
 },buffer.toString('base64'))
 expect(Math.min(...continuity)).toBeGreaterThan(200)
 expect(Math.max(...continuity)-Math.min(...continuity)).toBeLessThan(160)
 await download.saveAs(info.outputPath('freisteller-4k.png'))
})
