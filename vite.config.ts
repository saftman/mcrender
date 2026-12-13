import { defineConfig } from 'vite'
import { serveSkin } from './tools/username-skin.mjs'
import { serveMinecraftAssets } from './tools/minecraft-assets.mjs'
export default defineConfig({
 resolve:{dedupe:['three']},base:'./',server:{host:'127.0.0.1'},
 build:{
  rollupOptions:{
   output:{
    manualChunks(id){
     if(id.includes('node_modules/three/'))return 'three'
     if(id.includes('node_modules/skinview'))return 'skinview'
     if(id.includes('node_modules/react'))return 'react'
    }
   }
  }
 },
 plugins:[{
  name:'minecraft-skin-lookup',
  configureServer(server){
   server.middlewares.use((req,res,next)=>{
    const url=new URL(req.url??'/','http://127.0.0.1')
    if(url.pathname==='/api/skin')void serveSkin(req,res,url)
    else if(url.pathname==='/api/items'||url.pathname==='/api/item'||url.pathname==='/api/armor')void serveMinecraftAssets(req,res,url)
    else next()
   })
  }
 }]
})
