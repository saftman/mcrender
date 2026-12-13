import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveSkin } from './tools/username-skin.mjs'
import { serveMinecraftAssets } from './tools/minecraft-assets.mjs'

const root=fileURLToPath(new URL('./dist/',import.meta.url))
const port=process.env.REALTM_PORT?Number(process.env.REALTM_PORT):47831
const types={'.ttf':'font/ttf','.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.json':'application/json','.woff2':'font/woff2'}
const server=createServer(async (req,res)=>{
 if(req.headers.host!=='127.0.0.1:'+port&&req.headers.host!=='localhost:'+port){res.writeHead(403).end();return}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 try{
  const request=new URL(req.url,'http://127.0.0.1:'+port)
  if(request.pathname==='/api/skin'){await serveSkin(req,res,request);return}
  if(request.pathname==='/api/items'||request.pathname==='/api/item'||request.pathname==='/api/armor'){await serveMinecraftAssets(req,res,request);return}
  const target=path.resolve(root,'.'+decodeURIComponent(request.pathname==='/'?'/index.html':request.pathname))
  const relative=path.relative(root,target)
  if(!relative||relative.startsWith('..')||path.isAbsolute(relative)){res.writeHead(404).end();return}
  const size=await stat(target)
  if(!size.isFile()){res.writeHead(404).end();return}
  res.writeHead(200,{'Content-Type':types[path.extname(target)]??'application/octet-stream','Content-Length':size.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"})
  if(req.method==='HEAD')res.end()
  else createReadStream(target).on('error',()=>res.destroy()).pipe(res)
 }catch{res.writeHead(404).end()}
})
server.on('error',error=>{
 console.error('Render Studio konnte nicht gestartet werden:',error.message)
 process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>console.log('RealTM Render Studio  http://127.0.0.1:'+port))
