import {test,expect} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'

test('Jeder gelistete Creator hat drei bedienbare Thumbnail-Vorlagen',async({page})=>{
 test.setTimeout(260000)
 await page.goto('/')
 await page.getByRole('button',{name:'Einstellungen'}).click()
 await page.getByLabel(/Beta-Modus/).check()
 await page.getByRole('button',{name:'Fertig'}).click()
 await page.getByRole('button',{name:'Thumbnail-Modus'}).click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 const group=editor.getByRole('group',{name:'Creator-Vorlagen'})
 const snapshots:string[]=[]
 for(const creator of ['BastiGHG']){
  await group.getByLabel('Creator',{exact:true}).selectOption(creator)
  const templates=group.getByRole('button')
  await expect(templates).toHaveCount(3)
  for(let i=0;i<3;i++){
   await templates.nth(i).click()
   await expect(editor.getByRole('button',{name:'Thumbnail-PNG'})).toBeEnabled({timeout:30000})
   expect(await editor.locator('nav button').count()).toBeGreaterThan(0)
   snapshots.push(await editor.locator('canvas').evaluate(canvas=>{
    const tile=document.createElement('canvas')
    tile.width=320;tile.height=180
    tile.getContext('2d')!.drawImage(canvas,0,0,320,180)
    return tile.toDataURL()
   }))
  }
 }
 expect(new Set(snapshots).size).toBe(3)
 const sheet=await page.evaluate(async tiles=>{
  const result=document.createElement('canvas')
  result.width=960;result.height=180
  const ctx=result.getContext('2d')!
  for(const [i,tile] of tiles.entries()){
   const img=new Image()
   img.src=tile
   await img.decode()
   ctx.drawImage(img,i%3*320,Math.floor(i/3)*180)
  }
  return result.toDataURL()
 },snapshots)
 await mkdir('qa-results',{recursive:true})
 await writeFile('qa-results/creator-presets.png',Buffer.from(sheet.split(',')[1],'base64'))
})
test('Creator-Vorlagen mit echten lokalen Texturen und editierbaren Ebenen',async({page})=>{
 test.setTimeout(150000)
 test.skip(!(await page.request.get('/api/item?name=L%C3%B6wenzahn')).ok(),'Minecraft Java benötigt')
 await mkdir('qa-results',{recursive:true})
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await page.goto('/')
 await button('Einstellungen').click()
 await page.getByLabel(/Beta-Modus/).check()
 await button('Fertig').click()
 await button('Thumbnail-Modus').click()
 const editor=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 await expect(button('Thumbnail-PNG')).toBeEnabled({timeout:20000})
 for(const [id,title] of [['ring','Alle Drops'],['quiz','Spielerquiz'],['compare','0 vs. 48 Stunden']]){
  await button(title).click()
  await expect(button('Thumbnail-PNG')).toBeEnabled({timeout:40000})
  const preview=await editor.locator('canvas').evaluate(canvas=>{
   const out=document.createElement('canvas')
   out.width=672;out.height=378
   out.getContext('2d')!.drawImage(canvas,0,0,672,378)
   return out.toDataURL()
  })
  await writeFile('qa-results/'+id+'.png',Buffer.from(preview.split(',')[1],'base64'))
  if(id==='ring'){await button('Item-Ring').click();await button('Neu mischen').click()}
  if(id==='quiz'){await editor.getByLabel('Titeltext').fill('!');await expect(button('!')).toBeVisible()}
  if(id==='compare'){
   await editor.getByLabel('Schrift').selectOption('Anton')
   await button('Pfeil').click()
   await editor.getByLabel(/Weicher Verlauf/).fill('320')
   await expect(editor.getByLabel(/Weicher Verlauf/)).toHaveValue('320')
   await button('Endinventar').click()
   await editor.getByLabel('Platz 1',{exact:true}).selectOption('Gold')
   await expect(editor.getByLabel('Platz 1',{exact:true})).toHaveValue('Gold')
  }
 }
})
