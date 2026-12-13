import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { unzipSync } from 'fflate'

const pkg=JSON.parse(await readFile('package.json','utf8'))
const zip=path.join('release','RealTM-Render-Studio-'+pkg.version+'-Windows-x64.zip')
const compressed=await readFile(zip)
const digest=createHash('sha256').update(compressed).digest('hex')
const checksum=(await readFile(zip+'.sha256','utf8')).split(' ')[0]
if(digest!==checksum)throw new Error('Das Release-Archiv stimmt nicht mit seiner Prüfsumme überein.')
const entries=unzipSync(compressed)
const prefix='RealTM-Render-Studio/'
for(const face of ['BebasNeue','Anton','PressStart2P']){
 if(!entries[prefix+'dist/fonts/'+face+'-Regular.ttf']?.length||!entries[prefix+'public/fonts/'+face+'-OFL.txt']?.length)throw new Error('Unvollständige Schrift: '+face)
}
for(const name of ['dist/index.html','runtime/node.exe','runtime/NODE_LICENSE.txt','Studio starten.cmd','server.mjs','QA.md']){
 if(!entries[prefix+name]?.length)throw new Error('Fehlender Archiveintrag: '+name)
}
const temp=await mkdtemp(path.join(tmpdir(),'realtm-release-'))
let child
try{
 for(const [name,bytes] of Object.entries(entries)){
  if(!name.startsWith(prefix)||name.includes('..')||name.endsWith('.jar')||name.endsWith('.png'))throw new Error('Unerwarteter Archiveintrag: '+name)
  const file=path.resolve(temp,name.slice(prefix.length))
  if(!file.startsWith(temp+path.sep))throw new Error('Datei liegt außerhalb des Prüfverzeichnisses.')
  await mkdir(path.dirname(file),{recursive:true})
  await writeFile(file,bytes)
 }
 const available=createServer()
 await new Promise(resolve=>available.listen(0,'127.0.0.1',resolve))
 const port=available.address().port
 await new Promise(resolve=>available.close(resolve))
 async function freePort(){
  const probe=createServer()
  await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve))
  const selected=probe.address().port
  await new Promise(resolve=>probe.close(resolve))
  return selected
 }
 function checkLauncher(expected,selectedPort=port){
  const result=spawnSync(path.join(temp,'RealTM Render Studio.exe'),['--check'],{
   env:{...process.env,REALTM_PORT:String(selectedPort)},windowsHide:true,timeout:16000
  })
  if(result.error||result.status!==expected)throw new Error('Launcher-Test fehlgeschlagen: '+(result.error??result.status))
 }
 checkLauncher(1,0)
 checkLauncher(0)
 let busyPort=await freePort()
 while(busyPort===port)busyPort=await freePort()
 const blocker=spawn(process.execPath,['-e',`require('node:http').createServer((request,response)=>{response.writeHead(200,{'Content-Type':'text/html'});response.end('<title>Other local app</title>')}).listen(${busyPort},'127.0.0.1',()=>console.log('ready'))`],{stdio:['ignore','pipe','pipe'],windowsHide:true})
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('Der lokale Testdienst startet nicht.')),8000)
   blocker.stdout.once('data',()=>{clearTimeout(timer);resolve()})
   blocker.once('exit',code=>{clearTimeout(timer);reject(new Error('Der lokale Testdienst wurde beendet: '+code))})
  })
  checkLauncher(0,busyPort)
 }finally{
  if(blocker.exitCode===null){blocker.kill();await new Promise(resolve=>blocker.once('close',resolve))}
 }
 child=spawn(path.join(temp,'runtime','node.exe'),['server.mjs'],{cwd:temp,env:{...process.env,REALTM_PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','pipe']})
 let childOutput=''
 child.stderr.on('data',data=>{childOutput+=String(data)})
 const url='http://127.0.0.1:'+port
 let html=''
 for(let i=0;i<30;i++){
  if(child.exitCode!==null)break
  const response=await fetch(url).catch(()=>null)
  if(response?.ok){html=await response.text();break}
  await sleep(100)
 }
 if(!html.includes('RealTM Render Studio'))throw new Error('Das entpackte Studio startet nicht: '+childOutput)
 checkLauncher(0)
 const assets=await (await fetch(url+'/api/items')).json()
 const invalidSkin=await fetch(url+'/api/skin?username=!')
 if(invalidSkin.status!==400)throw new Error('Der lokale Skin-Endpunkt reagiert im Release nicht korrekt.')
 const module=html.match(/src="(\.\/assets\/[^"]+\.js)"/)?.[1]
 const client=module&&await fetch(new URL(module,url+'/'))
 if(!client?.ok)throw new Error('Der Client-Build fehlt im entpackten Release.')
 const bundledVersion=(await readFile(path.join(temp,'runtime','NODE_VERSION.txt'),'utf8')).split('\n')[0]
 console.log(JSON.stringify({sha256:digest,entries:Object.keys(entries).length,node:bundledVersion,status:200,localItems:assets.items.length,minecraft:assets.version}))
}finally{
 if(child&&child.exitCode===null){
  child.kill()
  await new Promise(resolve=>child.once('close',resolve))
 }
 if(path.dirname(temp)===path.resolve(tmpdir())&&path.basename(temp).startsWith('realtm-release-')){
  await rm(temp,{recursive:true,force:true})
 }
}
