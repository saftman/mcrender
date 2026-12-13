import {decodeSkin} from './skins'
import {cacheSkin,savedSkin,type CachedSkin} from './store'
import type {Language} from './preferences'

const usernamePattern=/^[A-Za-z0-9_]{3,16}$/
const cacheAge=15*60*1000
const englishServerErrors=new Map([
 ['Minecraft-Java-Profil nicht gefunden.','Minecraft Java profile not found.'],
 ['Für dieses Profil ist kein eigener Skin hinterlegt.','This profile does not have a custom skin.'],
 ['Mojang begrenzt gerade die Abfragen. Versuch es später erneut.','Mojang is limiting requests. Try again later.'],
 ['Mojang konnte die Skin-Abfrage gerade nicht beantworten.','Mojang could not respond to the skin request.'],
 ['Mojang hat ein ungültiges Profil zurückgegeben.','Mojang returned an invalid profile.'],
 ['Mojang hat eine unbekannte Texturadresse zurückgegeben.','Mojang returned an unknown texture URL.'],
 ['Mojang hat keine gültige PNG-Textur geliefert.','Mojang did not return a valid PNG texture.'],
 ['Der Minecraft-Skinservice ist gerade nicht erreichbar.','The Minecraft skin service is currently unavailable.']
])

export async function lookupThumbnailPlayer(input:string,language:Language='de'):Promise<CachedSkin>{
 const t=(de:string,en:string)=>language==='en'?en:de
 const unavailable=t('Der Skin konnte nicht geladen werden. Prüfe deine Internetverbindung.','Could not load the skin. Check your internet connection.')
 const invalid=t('Der lokale Skinservice hat ungültige Daten geliefert.','The local skin service returned invalid data.')
 const username=input.trim()
 if(!usernamePattern.test(username))throw new Error(t('Bitte einen gültigen Minecraft-Java-Username eingeben.','Enter a valid Minecraft Java username.'))

 const cached=await savedSkin(username).catch(()=>undefined)
 if(cached&&Date.now()-cached.fetched<=cacheAge)return cached

 // The existing local endpoint handles Mojang. Cache hits need no remote lookup.
 const response=await fetch('./api/skin?username='+encodeURIComponent(username),{
  signal:AbortSignal.timeout(14000)
 }).catch(()=>null)
 if(!response?.ok){
  if(cached&&response?.status!==404)return cached
  const body=await response?.json().catch(()=>null)
  const message=typeof body?.error==='string'?body.error:undefined
  throw new Error(message?t(message,englishServerErrors.get(message)??unavailable):unavailable)
 }

 const remote=await response.json().catch(()=>null)
 if(!remote||typeof remote.name!=='string'||remote.name.toLowerCase()!==username.toLowerCase()
  ||(remote.model!=='classic'&&remote.model!=='slim')||typeof remote.data!=='string'
  ||!/^data:image\/png;base64,iVBORw0KGgo/.test(remote.data)){
  throw new Error(invalid)
 }
 await decodeSkin(remote.data).catch(()=>{throw new Error(invalid)})
 const skin:CachedSkin={name:remote.name,model:remote.model,data:remote.data,fetched:Date.now()}
 await cacheSkin(username,skin).catch(()=>{})
 return skin
}
