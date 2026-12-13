import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { zipSync } from 'fflate'
import { execFileSync } from 'node:child_process'

const localRust=join(process.cwd(),'.rust')
const localTools=join(localRust,'cargo','bin')
const localRustc=join(localTools,'rustc.exe')
const useLocalRust=existsSync(localRustc)
const toolEnv=useLocalRust?{
 ...process.env,
 CARGO_HOME:join(localRust,'cargo'),
 RUSTUP_HOME:join(localRust,'rustup'),
 PATH:localTools+';'+(process.env.PATH??'')
}:process.env
const cargo=useLocalRust?join(localTools,'cargo.exe'):'cargo'
const rustc=useLocalRust?localRustc:'rustc'

execFileSync(cargo,['build','--release','--offline','--locked','--manifest-path','launcher/Cargo.toml'],{stdio:'inherit',env:toolEnv})
execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File','tools/set-exe-icon.ps1','-Exe','launcher/target/release/realtm-launcher.exe','-Icon','installer/realtm.ico'],{stdio:'inherit'})
const rustDocs=join(execFileSync(rustc,['--print','sysroot'],{encoding:'utf8',env:toolEnv}).trim(),'share/doc/rust')

async function get(url){
 const result=await fetch(url,{signal:AbortSignal.timeout(60000)})
 if(!result.ok)throw new Error('Download fehlgeschlagen: '+url+' ('+result.status+')')
 return result
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const releases=await (await get('https://nodejs.org/dist/index.json')).json()
const node=releases.find(entry=>entry.version.startsWith('v24.')&&entry.lts&&entry.files.includes('win-x64-exe'))?.version
if(!node)throw new Error('Keine Node.js 24 LTS-Laufzeit für Windows x64 gefunden.')
const url='https://nodejs.org/dist/'+node+'/'
const [sums,binary,license]=await Promise.all([
 get(url+'SHASUMS256.txt').then(result=>result.text()),
 process.env.REALTM_RUNTIME_EXE?readFile(process.env.REALTM_RUNTIME_EXE):get(url+'win-x64/node.exe').then(async result=>new Uint8Array(await result.arrayBuffer())),
 get('https://raw.githubusercontent.com/nodejs/node/'+node+'/LICENSE').then(async result=>new Uint8Array(await result.arrayBuffer()))
])
const expected=sums.split(/\r?\n/).find(line=>line.endsWith('  win-x64/node.exe'))?.split(' ')[0]
if(hash(binary)!==expected)throw new Error('Die Prüfsumme der Node.js-Laufzeit stimmt nicht.')
const {version}=JSON.parse(await readFile('package.json','utf8'))
const prefix='RealTM-Render-Studio/'
const entries={}
async function add(source,destination=source){
 entries[prefix+destination.replaceAll('\\','/')]=new Uint8Array(await readFile(source))
}
async function addFolder(directory){
 for(const item of await readdir(directory,{withFileTypes:true})){
  const file=join(directory,item.name)
  if(item.isDirectory())await addFolder(file)
  else if(item.isFile())await add(file)
 }
}
for(const path of ['LICENSE','CHANGELOG.md','server.mjs','Studio starten.cmd','README.md','THIRD_PARTY_LICENSES.md','THIRD_PARTY_NOTICES.txt','RESEARCH.md','QA.md','tools/username-skin.mjs','tools/minecraft-assets.mjs']){
 await add(path)
}
for(const path of ['node_modules/fflate/package.json','node_modules/fflate/esm/index.mjs','node_modules/fflate/esm/index.d.mts','node_modules/fflate/LICENSE']){
 await add(path)
}
await addFolder('dist')
for(const name of await readdir('public/fonts')){
 if(name.endsWith('-OFL.txt'))await add('public/fonts/'+name)
}
await add('launcher/target/release/realtm-launcher.exe','RealTM Render Studio.exe')
await add(join(rustDocs,'COPYRIGHT-library.html'),'runtime/RUST_COPYRIGHT-library.html')
for(const name of await readdir(join(rustDocs,'licenses'))){
 await add(join(rustDocs,'licenses',name),'runtime/licenses/'+name)
}
entries[prefix+'runtime/node.exe']=binary
entries[prefix+'runtime/NODE_LICENSE.txt']=license
entries[prefix+'runtime/NODE_VERSION.txt']=new TextEncoder().encode(node+'\nSHA-256 '+expected+'\n')
await mkdir('release',{recursive:true})
const file='RealTM-Render-Studio-'+version+'-Windows-x64.zip'
const archive=zipSync(entries,{level:5})
await writeFile(join('release',file),archive)
await writeFile(join('release',file+'.sha256'),hash(archive)+'  '+file+'\n')
console.log(JSON.stringify({file,files:Object.keys(entries).length,bytes:archive.byteLength,node,sha256:hash(archive)}))
