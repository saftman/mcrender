import { gzipSync, gunzipSync } from 'fflate'
import type { Design } from './thumbnail-editor'
import type { SavedPose } from './store'

type Kind='layout'|'pose'
const magic={layout:'RRL1',pose:'RRP1'}
const extensions={layout:'rrlayout',pose:'rrpose'}
// Bound allocation before inflating a file supplied by another user.
const bytesLimit=256*1024*1024
const decoder=new TextDecoder('utf-8',{fatal:true})
const encoder=new TextEncoder()
const invalid=()=>new Error('Datei beschädigt oder inkompatibel. Bitte eine gültige RealTM-Datei wählen.')

// gunzipSync does not verify the gzip checksum itself.
const crcTable=Uint32Array.from({length:256},(_,value)=>{
 for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xedb88320:0)
 return value
})
function crc32(bytes:Uint8Array){
 let sum=0xffffffff
 for(const value of bytes)sum=(sum>>>8)^crcTable[(sum^value)&255]
 return (sum^0xffffffff)>>>0
}

// Four ASCII bytes identify type and version, followed by one gzip member
// containing UTF-8 JSON. Keep the payload identical to the legacy format.
export function encodePortable(data:unknown,kind:Kind):Blob{
 const raw=encoder.encode(JSON.stringify(data))
 if(raw.length>bytesLimit)throw new Error('Datei zu groß. Bitte weniger Bilder einbetten oder die Bilder verkleinern.')
 return new Blob([encoder.encode(magic[kind]),gzipSync(raw,{mtime:0,level:4})],{type:'application/octet-stream'})
}

export async function readPortable(file:Blob,kind:Kind):Promise<unknown>{
 if(file.size>bytesLimit+1024*1024)throw new Error('Diese Datei ist zu groß zum Öffnen.')
 const bytes=new Uint8Array(await file.arrayBuffer())
 try{
  // Restrict legacy JSON fallback to files without a RealTM binary signature.
  if(bytes[0]!==82||bytes[1]!==82)return JSON.parse(decoder.decode(bytes))
  if(bytes.length<24||decoder.decode(bytes.subarray(0,4))!==magic[kind])throw invalid()
  const trailer=new DataView(bytes.buffer,bytes.length-8)
  const size=trailer.getUint32(4,true)
  if(!size||size>bytesLimit)throw invalid()
  const raw=gunzipSync(bytes.subarray(4),{out:new Uint8Array(size+1)})
  if(raw.length!==size||crc32(raw)!==trailer.getUint32(0,true))throw invalid()
  return JSON.parse(decoder.decode(raw))
 }catch{throw invalid()}
}

export function portableName(name:string,kind:Kind){
 const clean=name.normalize('NFC').replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]+/gu,' ').replace(/\s+/gu,' ').trim()
 const stem=Array.from(clean).slice(0,80).join('').replace(/[ .]+$/,'')||(kind==='layout'?'Thumbnail':'Posen')
 return 'RealTM – '+stem+'.'+extensions[kind]
}
function download(data:unknown,kind:Kind,name:string){
 const url=URL.createObjectURL(encodePortable(data,kind))
 const link=document.createElement('a')
 link.href=url
 link.download=portableName(name,kind)
 try{link.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),3000)}
}
export function saveTemplate(design:Design){
 const title=design.layers.filter(l=>l.kind==='text'&&l.opacity>0).map(l=>l.name).join(' ')
 download(design,'layout',title||'Thumbnail')
}
// The editor validates layer contents before committing the returned candidate.
export async function loadTemplate(file:File):Promise<Design>{
 return await readPortable(file,'layout') as Design
}
export function savePoses(poses:SavedPose[]){
 const name=poses.length===1?poses[0].name:'Meine Posen ('+poses.length+')'
 download({format:'realtm-poses/1',poses},'pose',name)
}
