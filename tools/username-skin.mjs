const signature=Buffer.from([137,80,78,71,13,10,26,10])
const usernamePattern=/^[A-Za-z0-9_]{3,16}$/
const uuidPattern=/^[0-9a-f]{32}$/i
const pending=new Map()

class SkinError extends Error {
 constructor(status,message,retryAfter){
  super(message)
  this.status=status
  this.retryAfter=retryAfter
 }
}
async function request(url,signal){
 const res=await fetch(url,{signal,redirect:'error'})
 if(res.status===204||res.status===404)throw new SkinError(404,'Minecraft-Java-Profil nicht gefunden.')
 if(res.status===429)throw new SkinError(429,'Mojang begrenzt gerade die Abfragen. Versuch es später erneut.',res.headers.get('Retry-After'))
 if(!res.ok)throw new SkinError(502,'Mojang konnte die Skin-Abfrage gerade nicht beantworten.')
 return res
}
export async function lookupSkin(username){
 if(!usernamePattern.test(username))throw new SkinError(400,'Ein Java-Username besteht aus 3 bis 16 Buchstaben, Ziffern oder Unterstrichen.')
 const key=username.toLowerCase()
 if(pending.has(key))return pending.get(key)
 const job=(async()=>{
  const signal=AbortSignal.timeout(10000)
  const account=await (await request('https://api.mojang.com/users/profiles/minecraft/'+encodeURIComponent(username),signal)).json()
  if(!uuidPattern.test(account.id)||!usernamePattern.test(account.name))throw new SkinError(502,'Mojang hat ein ungültiges Profil zurückgegeben.')
  const session=await (await request('https://sessionserver.mojang.com/session/minecraft/profile/'+account.id,signal)).json()
  const property=Array.isArray(session.properties)?session.properties.find(p=>p.name==='textures'):null
  const skin=property?JSON.parse(Buffer.from(property.value,'base64').toString('utf8')).textures?.SKIN:null
  if(!skin?.url)throw new SkinError(404,'Für dieses Profil ist kein eigener Skin hinterlegt.')
  const src=new URL(skin.url)
  if(src.hostname!=='textures.minecraft.net'||!['https:','http:'].includes(src.protocol)||src.username||src.password||src.port||!/^\/texture\/[0-9a-f]{32,64}$/i.test(src.pathname)){
   throw new SkinError(502,'Mojang hat eine unbekannte Texturadresse zurückgegeben.')
  }
  const bytes=Buffer.from(await (await request('https://textures.minecraft.net'+src.pathname,signal)).arrayBuffer())
  if(bytes.length>5_000_000||!bytes.subarray(0,8).equals(signature))throw new SkinError(502,'Mojang hat keine gültige PNG-Textur geliefert.')
  return {name:account.name,model:skin.metadata?.model==='slim'?'slim':'classic',data:'data:image/png;base64,'+bytes.toString('base64')}
 })()
 pending.set(key,job)
 try{return await job}finally{pending.delete(key)}
}
export async function serveSkin(req,res,url){
 const reply=(status,data,retryAfter)=>{
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
  if(retryAfter)headers['Retry-After']=retryAfter
  res.writeHead(status,headers).end(JSON.stringify(data))
 }
 if(req.method!=='GET'){reply(405,{error:'Methode nicht unterstützt.'});return}
 if(req.headers['sec-fetch-site']==='cross-site'){reply(403,{error:'Die Anfrage muss aus dem lokalen Studio kommen.'});return}
 try{
  reply(200,await lookupSkin(url.searchParams.get('username')??''))
 }catch(error){
  if(error instanceof SkinError)reply(error.status,{error:error.message},error.retryAfter)
  else reply(502,{error:'Der Minecraft-Skinservice ist gerade nicht erreichbar.'})
 }
}
