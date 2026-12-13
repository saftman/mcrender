import {test,expect} from '@playwright/test'

test('Thumbnail-Usernamen verändern den Render und bleiben beim Projekt gespeichert',async({page})=>{
 test.setTimeout(100000)
 await page.goto('/')
 const fixture=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=c.height=64
  const ctx=c.getContext('2d')!
  ctx.fillStyle='#ff36b2';ctx.fillRect(0,0,64,32)
  ctx.fillStyle='#1df3bc';ctx.fillRect(3,10,26,6)
  return c.toDataURL()
 })
 let requests=0
 await page.route('**/api/skin?username=*',route=>{
  requests++
  const name=new URL(route.request().url()).searchParams.get('username')
  return route.fulfill({json:{name,model:'classic',data:fixture}})
 })
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('Einstellungen').click()
 await page.getByLabel(/Beta-Modus/).check()
 await button('Fertig').click()
 await button('Thumbnail-Modus').click()
 const dialog=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 await button('Spielerquiz').click()
 const png=dialog.getByRole('button',{name:'Thumbnail-PNG'})
 await expect(png).toBeEnabled({timeout:30000})
 const preview=()=>dialog.locator('canvas').evaluate(canvas=>{
  const reduced=document.createElement('canvas');reduced.width=240;reduced.height=135
  reduced.getContext('2d')!.drawImage(canvas,0,0,240,135)
  return reduced.toDataURL()
 })
 const before=await preview()
 for(const [slot,name] of [[1,'StudioOne'],[3,'StudioThree']]){
  await dialog.getByLabel('Minecraft-Name · Figur '+slot,{exact:true}).fill(String(name))
  await button('Skin laden · Figur '+slot).click()
  await expect(dialog.getByText('Skin geladen · '+name,{exact:true})).toBeVisible()
  await expect(png).toBeEnabled({timeout:35000})
 }
 expect(requests).toBe(2)
 expect(await preview()).not.toBe(before)
 await button('Übernehmen').click()
 await expect(dialog).toHaveCount(0)
 await expect(button('Aster')).toBeVisible()
 await expect(page.getByText('Lokal gespeichert',{exact:true})).toBeVisible()
 await page.reload()
 await button('Thumbnail-Modus').click()
 await expect(dialog.getByLabel('Minecraft-Name · Figur 3',{exact:true})).toHaveValue('StudioThree')
 await expect(png).toBeEnabled({timeout:30000})
 expect(requests).toBe(2)
 await button('Skin zurücksetzen · Figur 3').click()
 await expect(dialog.getByLabel('Minecraft-Name · Figur 3',{exact:true})).toHaveValue('')
})

test('Eigene Szenenaufnahme ist in der gespeicherten Ebene eingebettet',async({page})=>{
 await page.goto('/')
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('Einstellungen').click()
 await page.getByLabel(/Beta-Modus/).check()
 await button('Fertig').click()
 await button('Thumbnail-Modus').click()
 const dialog=page.getByRole('dialog',{name:'Thumbnail-Studio'})
 await button('Clean').click()
 await button('Aufnahme für diese Ebene').click()
 await expect(dialog.getByRole('button',{name:'Aktuelle 3D-Szene',exact:true})).toBeVisible()
 await button('Übernehmen').click()
 await expect(page.getByText('Lokal gespeichert',{exact:true})).toBeVisible()
 await page.reload()
 await button('Thumbnail-Modus').click()
 await expect(dialog.getByRole('button',{name:'Aktuelle 3D-Szene',exact:true})).toBeVisible()
 await expect(dialog.getByRole('button',{name:'Thumbnail-PNG'})).toBeEnabled()
})
