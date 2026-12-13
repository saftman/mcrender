import { deflateSync, inflateSync } from 'fflate'
import { validateProject } from './project-validation'
import type { Project } from './store'

// v1: ASCII RRENDER, version byte, UTF-8 byte length, CRC32 of uncompressed JSON.
// Each 1 MiB block has its own compressed length, CRC32 and raw DEFLATE payload.
// All integers are little-endian. No archive names, paths or executable content.
const magic=new TextEncoder().encode('RRENDER')
const blockSize=1024*1024
const headerSize=16
const maxJson=0x1fffffe8 // V8 string length boundary for ASCII JSON
const invalid=()=>new Error('Die Projektdatei ist unvollständig oder beschädigt.')
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let bit=0;bit<8;bit++)i=(i>>>1)^((i&1)?0xedb88320:0)
 return i
})
function crc32(data:Uint8Array,previous=0){
 let c=~previous
 for(let i=0;i<data.length;i++)c=(c>>>8)^crcTable[(c^data[i])&255]
 return (~c)>>>0
}
function checkSize(size:number){
 if(!size||size>maxJson)throw new Error('Das Projekt ist leer oder zu groß für den lokalen JSON-Parser.')
}

export function encodeProject(project:Project):Blob{
 validateProject(project)
 const data=new TextEncoder().encode(JSON.stringify(project))
 checkSize(data.length)
 const header=new DataView(new ArrayBuffer(headerSize))
 new Uint8Array(header.buffer).set(magic)
 header.setUint8(7,1)
 header.setUint32(8,data.length,true)
 header.setUint32(12,crc32(data),true)
 const parts:BlobPart[]=[header.buffer]
 for(let i=0;i<data.length;i+=blockSize){
  const packed=deflateSync(data.subarray(i,i+blockSize),{level:6})
  const block=new DataView(new ArrayBuffer(8))
  block.setUint32(0,packed.length,true)
  block.setUint32(4,crc32(packed),true)
  parts.push(block.buffer,packed)
 }
 return new Blob(parts,{type:'application/octet-stream'})
}

async function unpack(file:File,header:DataView){
 if(header.byteLength<headerSize)throw invalid()
 if(header.getUint8(7)!==1)throw new Error('Diese .rrender-Version wird von diesem Studio noch nicht unterstützt.')
 const length=header.getUint32(8,true)
 checkSize(length)
 const decoder=new TextDecoder('utf-8',{fatal:true})
 const chunks:string[]=[]
 let offset=headerSize,crc=0
 for(let i=0;i<length;i+=blockSize){
  if(file.size-offset<8)throw invalid()
  const info=new DataView(await file.slice(offset,offset+8).arrayBuffer())
  offset+=8
  const size=info.getUint32(0,true)
  const expected=Math.min(blockSize,length-i)
  if(!size||size>expected+65536||size>file.size-offset)throw invalid()
  const packed=new Uint8Array(await file.slice(offset,offset+size).arrayBuffer())
  offset+=size
  if(crc32(packed)!==info.getUint32(4,true))throw invalid()
  // Limit decompression before reading the payload. The extra byte detects overflow.
  try{
   const data=inflateSync(packed,{out:new Uint8Array(expected+1)})
   if(data.length!==expected)throw invalid()
   crc=crc32(data,crc)
   chunks.push(decoder.decode(data,{stream:i+expected<length}))
  }catch{throw invalid()}
 }
 if(offset!==file.size||crc!==header.getUint32(12,true))throw invalid()
 return chunks.join('')
}

export async function decodeProject(file:File):Promise<Project>{
 const start=await file.slice(0,headerSize).arrayBuffer()
 const bytes=new Uint8Array(start)
 const binary=magic.every((byte,i)=>bytes[i]===byte)
 if(!binary)checkSize(file.size)
 const text=binary?await unpack(file,new DataView(start)):await file.text()
 let parsed
 try{parsed=JSON.parse(text)}catch{throw invalid()}
 if(!binary&&parsed?.format!=='realtm-render-studio/1')throw new Error('Die Datei ist kein unterstütztes RealTM-Projekt.')
 const project:Project=binary?parsed:parsed.project
 validateProject(project)
 return project
}
