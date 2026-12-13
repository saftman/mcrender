import {test,expect} from '@playwright/test'

test('Freie Ansichten und Einpassen lassen die gespeicherte Export-Kamera intakt',async({page})=>{
 await page.goto('/')
 await expect(page.getByText('Lokal gespeichert',{exact:true})).toBeVisible()
 const camera=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('realtm-render-studio')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   const current=db.transaction('studio').objectStore('studio').get('current')
   current.onerror=()=>{db.close();reject(current.error)}
   current.onsuccess=()=>{resolve(current.result.camera);db.close()}
  }
 }))
 const before=await camera()
 await page.getByRole('button',{name:'Kamera',exact:true}).click()
 await page.getByRole('button',{name:'Freie Ansicht',exact:true}).click()
 const axes=page.getByRole('group',{name:'Ansichtsorientierung'})
 await axes.getByRole('button',{name:'Oben'}).click()
 await expect(axes.getByRole('button',{name:'Oben'})).toHaveAttribute('aria-pressed','true')
 await page.getByRole('button',{name:'Einpassen',exact:true}).click()
 expect(await camera()).toEqual(before)
 await page.getByRole('button',{name:'Als Export-Kamera übernehmen',exact:true}).click()
 await expect.poll(camera).not.toEqual(before)
})

test('Klick auf den Körper aktiviert das Gelenk-Werkzeug in der Live-Ansicht',async({page})=>{
 await page.goto('/')
 await expect(page.getByText('Lokal gespeichert',{exact:true})).toBeVisible()
 const orientation=page.getByRole('group',{name:'Ansichtsorientierung'})
 await orientation.getByRole('button',{name:'Frontal'}).click()
 const surface=page.getByLabel('Interaktive 3D-Vorschau',{exact:true})
 const bounds=(await surface.boundingBox())!
 await page.mouse.click(bounds.x+bounds.width*.5,bounds.y+bounds.height*.43)
 await expect(page.getByRole('button',{name:'Gelenk drehen (B)',exact:true})).toHaveAttribute('aria-pressed','true')
 await expect(page.getByRole('spinbutton',{name:'Gelenkrotation X',exact:true})).toBeVisible()
 const bone=page.getByRole('combobox',{name:'Körperteil',exact:true})
 await expect(bone).toHaveValue('torso')
 const torso={x:bounds.x+bounds.width*.5,y:bounds.y+bounds.height*.43}
 await page.mouse.dblclick(torso.x,torso.y)
 await expect(bone).toHaveValue('root')
 await page.mouse.dblclick(torso.x,torso.y)
 await expect(bone).toHaveValue('torso')
 await page.getByRole('button',{name:'Verschieben (W)',exact:true}).click()
 await expect(page.getByRole('button',{name:'Verschieben (W)',exact:true})).toHaveAttribute('aria-pressed','true')
})
