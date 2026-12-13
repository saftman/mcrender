import {useEffect,useRef,useState} from 'react'
import {encodeProject} from './project-file'
import {getProjectFileBinding,setProjectFileBinding,useStudio,type Project} from './store'
import type {Language} from './preferences'

export type ProjectFileHandle=FileSystemFileHandle&{
 queryPermission?(options:{mode:'readwrite'}):Promise<PermissionState>
 requestPermission?(options:{mode:'readwrite'}):Promise<PermissionState>
}
type SavePicker=(options:{suggestedName:string;types:{description:string;accept:Record<string,string[]>}[]})=>Promise<ProjectFileHandle>
export type OpenPicker=(options:{types:{description:string;accept:Record<string,string[]>}[];multiple:false})=>Promise<ProjectFileHandle[]>
export const projectFileTypes=[{description:'RealTM-Projekt',accept:{'application/octet-stream':['.rrender']}}]
export const getProjectFileTypes=(language:Language='de')=>language==='en'
 ?projectFileTypes.map(type=>({...type,description:'RealTM project'}))
 :projectFileTypes
export const projectFilename=(name:string,language:Language='de')=>(name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/[. ]+$/,'')||(language==='en'?'Project':'Projekt'))+'.rrender'

const diskMessages={
 linked:['Datei verknüpft','File linked'],
 autosaved:['Automatisch in Datei gespeichert','Automatically saved to file'],
 saved:['In Datei gespeichert','Saved to file'],
 failed:['Datei konnte nicht gespeichert werden','Could not save the file']
}

export function useProjectDisk(report:(message:string)=>void,download:(blob:Blob,name:string)=>void,language:Language='de'){
 const handle=useRef<ProjectFileHandle|undefined>(undefined)
 const lastWritten=useRef<Project|undefined>(undefined)
 const revision=useRef(0)
 const busy=useRef(false)
 const [filename,setFilename]=useState('')
 const [diskStatus,setDiskStatus]=useState<keyof typeof diskMessages|''>('')
 useEffect(()=>{
  const generation=revision.current
  let live=true
  getProjectFileBinding().then(binding=>{
   if(live&&generation===revision.current&&binding){handle.current=binding;setFilename(binding.name)}
  }).catch(()=>{})
  return ()=>{live=false}
 },[])
 const clear=()=>{
  revision.current++;handle.current=undefined;lastWritten.current=undefined
  setFilename('');setDiskStatus('');void setProjectFileBinding(undefined).catch(()=>{})
 }
 const bind=(file:ProjectFileHandle)=>{
  revision.current++;handle.current=file;lastWritten.current=undefined
  setFilename(file.name);setDiskStatus('linked');void setProjectFileBinding(file).catch(()=>{})
 }
 async function save(project:Project,automatic=false,saveAs=false){
  if(busy.current)return
  const generation=revision.current
  busy.current=true
  try{
   const disk=window as Window&{showSaveFilePicker?:SavePicker}
   let target=saveAs?undefined:handle.current
   if(automatic){
    if(!target||lastWritten.current===project)return
    if(await target.queryPermission?.({mode:'readwrite'})!=='granted')return
   }else if(target?.requestPermission&&await target.requestPermission({mode:'readwrite'})!=='granted'){
    target=undefined
   }
   if(!target){
    if(!disk.showSaveFilePicker){
     download(encodeProject(project),projectFilename(project.name,language))
     return
    }
    target=await disk.showSaveFilePicker({
     suggestedName:projectFilename(project.name,language),
     types:getProjectFileTypes(language)
    })
   }
   if(generation!==revision.current)return
   const file=encodeProject(project)
   const stream=await target.createWritable()
   try{await stream.write(file);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
   if(generation!==revision.current)return
   handle.current=target;lastWritten.current=project
   setFilename(target.name);setDiskStatus(automatic?'autosaved':'saved')
   if(!automatic)void setProjectFileBinding(target).catch(()=>{})
  }catch(e){
   if(e instanceof DOMException&&e.name==='AbortError')return
   if(generation===revision.current){
    const detail=language==='en'?'Could not write the project file. Check file access and try again.':e instanceof Error?e.message:'Schreibzugriff fehlt.'
    setDiskStatus('failed')
    if(!automatic)report(detail)
   }
  }finally{busy.current=false}
 }
 useEffect(()=>{
  const timer=window.setInterval(()=>{
   const state=useStudio.getState()
   if(state.ready&&!document.querySelector('.thumb[open]'))void save(state.project,true)
  },180000)
  return ()=>clearInterval(timer)
 },[])
 return {save,clear,bind,filename,diskStatus:diskStatus?diskMessages[diskStatus][language==='en'?1:0]:''}
}
