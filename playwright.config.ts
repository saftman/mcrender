import { defineConfig } from '@playwright/test';
const baseURL='http://127.0.0.1:'+(process.env.REALTM_PORT||'47831')
export default defineConfig({
 testDir:'./tests',workers:1,timeout:120000,use:{baseURL,viewport:{width:1440,height:900},launchOptions:{args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']}},
 webServer:{command:'node server.mjs',url:baseURL,reuseExistingServer:true}
})
