import { chromium } from '@playwright/test';
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const devtools=await page.context().newCDPSession(page);
const scripts=new Set();
await devtools.send('Network.enable');
devtools.on('Network.responseReceived',({type,response})=>{
 const url=new URL(response.url);
 if(type==='Script'&&url.origin==='https://www.mcrender.net') scripts.add(url.pathname);
});
try {
 for(const path of ['/','/p/hero-pose-bR0phJ','/made','/studio']){
  await page.goto('https://www.mcrender.net'+path,{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForLoadState('load',{timeout:15000}).catch(()=>{});
  const result=await page.evaluate(()=>({title:document.title,canvases:document.querySelectorAll('canvas').length,scripts:[...document.scripts].filter(s=>s.src).length,next:[...document.scripts].some(s=>s.src.includes('/_next/')),buttons:[...new Set([...document.querySelectorAll('button')].map(e=>e.getAttribute('aria-label')||e.innerText.trim()).filter(Boolean))].slice(0,40)}));
  console.log(JSON.stringify({path,...result}));
 }
 console.log(JSON.stringify({publicScriptCount:scripts.size,examples:[...scripts].slice(0,8)}));
}finally{await browser.close()}
