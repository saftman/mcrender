import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Run just the codec in memory with Node's native File and Blob implementations.
const bundle=await build({entryPoints:['src/project-file.ts'],bundle:true,format:'esm',write:false})
const {encodeProject,decodeProject}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const project={
 name:'Überraschung 🧊',actors:[],sceneItems:[],lights:[],
 camera:{position:[1,2,3],target:[0,0,0],fov:36,zoom:1,roll:0,projection:'perspective'},
 look:{background:'transparent',a:'#112233',b:'#223344'}
}
const file=(...parts)=>new File(parts,'studio.rrender')
const encodeLegacy=p=>JSON.stringify({format:'realtm-render-studio/1',project:p})
assert.deepEqual(await decodeProject(file(encodeLegacy(project))),project)
const normal=encodeProject(project)
assert.deepEqual(await decodeProject(file(normal)),project)
const bytes=new Uint8Array(await normal.arrayBuffer())
assert.equal(new TextDecoder().decode(bytes.slice(0,7)),'RRENDER')
assert.equal(bytes[7],1)
for(const offset of [0,7,8,12,16,20,24,bytes.length-1]){
 const edited=bytes.slice()
 edited[offset]^=255
 await assert.rejects(decodeProject(file(edited)))
}
for(const invalid of [file(),file(bytes.slice(0,-1)),file(bytes,'!'),file('{}'),file(encodeLegacy({...project,actors:[null]}))]){
 await assert.rejects(decodeProject(invalid))
}
// Put a four-byte UTF-8 character across the block boundary.
const large={...project,name:'X'.repeat(1024*1024-10)+'🧊'+'y'.repeat(1024*1024)}
const compressed=encodeProject(large)
assert.ok(compressed.size<1024*1024)
assert.deepEqual(await decodeProject(file(compressed)),large)
console.log('OK: RRENDER v1, legacy JSON, multi-block UTF-8, compression and 13 invalid files')
