import {test,expect} from '@playwright/test'

test('Windows-Sprachvorgabe und spätere manuelle Wahl erscheinen an der Oberfläche',async({page})=>{
 await page.route('**/setup-language.txt',route=>route.fulfill({contentType:'text/plain',body:'en'}))
 await page.goto('/')
 await expect(page.locator('html')).toHaveAttribute('lang','en')
 await expect(page.getByRole('button',{name:'Live view',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Settings',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'Settings'})
 await dialog.getByRole('combobox',{name:'Language'}).selectOption('de')
 await expect(page.locator('html')).toHaveAttribute('lang','de')
 await expect(page.getByRole('button',{name:'Fertig',exact:true})).toBeVisible()
 await page.reload()
 await expect(page.locator('html')).toHaveAttribute('lang','de')
 await expect(page.getByRole('button',{name:'Live-Ansicht',exact:true})).toBeVisible()
})
