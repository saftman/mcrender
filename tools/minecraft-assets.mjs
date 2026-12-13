import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { unzipSync } from 'fflate'

const textures={
 'Löwenzahn':'block/dandelion',
 'Holzhacke':'item/wooden_hoe',
 'Schwert':'item/diamond_sword','Fackel':'block/torch','Spitzhacke':'item/diamond_pickaxe','Block':'block/dirt',
 'Axt':'item/diamond_axe','Bogen':'item/bow','Armbrust':'item/crossbow_standby','Diamant':'item/diamond',
 'Apfel':'item/apple','Buch':'item/book','Gold':'item/gold_ingot','Eisen':'item/iron_ingot',
 'Enderperle':'item/ender_pearl','Totem':'item/totem_of_undying','Rakete':'item/firework_rocket',
 'Schaufel':'item/diamond_shovel','Hacke':'item/diamond_hoe','Angel':'item/fishing_rod',
 'Netheritschwert':'item/netherite_sword','Eisenschwert':'item/iron_sword','Goldschwert':'item/golden_sword','Holzschwert':'item/wooden_sword','Steinschwert':'item/stone_sword',
 'Netheritaxt':'item/netherite_axe','Eisenaxt':'item/iron_axe','Eisenspitzhacke':'item/iron_pickaxe','Netheritspitzhacke':'item/netherite_pickaxe','Streitkolben':'item/mace',
 'Schere':'item/shears','Feuerzeug':'item/flint_and_steel','Kompass':'item/compass_16','Uhr':'item/clock_00','Laterne':'item/lantern','Seelenlaterne':'item/soul_lantern',
 'Enderauge':'item/ender_eye','Smaragd':'item/emerald','Netheritbarren':'item/netherite_ingot','Amethystscherbe':'item/amethyst_shard','Redstone':'item/redstone',
 'Brot':'item/bread','Goldener Apfel':'item/golden_apple','Karotte':'item/carrot','Kuchen':'item/cake','Fleisch':'item/cooked_beef',
 'Trank':'item/potion','Wurftrank':'item/splash_potion','Verzaubertes Buch':'item/enchanted_book','Schreibbuch':'item/writable_book',
 'Schneeball':'item/snowball','Ei':'item/egg','Pfeil':'item/arrow','Dreizack':'item/trident','Kartentisch':'block/cartography_table_top',
 'Obsidian':'block/obsidian','Diamantblock':'block/diamond_block','TNT':'block/tnt_side','Glühstein':'block/glowstone','Ziegel':'block/bricks',
 'Diamanthelm':'item/diamond_helmet','Diamantbrustplatte':'item/diamond_chestplate','Diamantstiefel':'item/diamond_boots','Netheritbrustplatte':'item/netherite_chestplate','Goldbeinschutz':'item/golden_leggings','Eisenhelm':'item/iron_helmet',
 // Mob drops and rare finds
 'Knochen':'item/bone','Faden':'item/string','Feder':'item/feather','Schwarzpulver':'item/gunpowder',
 'Verrottetes Fleisch':'item/rotten_flesh','Spinnenauge':'item/spider_eye','Leder':'item/leather','Schleimball':'item/slime_ball',
 'Lohenrute':'item/blaze_rod','Lohenstaub':'item/blaze_powder','Magmacreme':'item/magma_cream','Ghastträne':'item/ghast_tear',
 'Phantomhaut':'item/phantom_membrane','Shulker-Schale':'item/shulker_shell','Prismarinscherbe':'item/prismarine_shard',
 'Prismarinkristalle':'item/prismarine_crystals','Kaninchenpfote':'item/rabbit_foot','Tintenbeutel':'item/ink_sac','Leuchttintenbeutel':'item/glow_ink_sac',
 'Böenrute':'item/breeze_rod','Windladung':'item/wind_charge','Feuerkugel':'item/fire_charge','Spektralpfeil':'item/spectral_arrow',
 'Netherstern':'item/nether_star','Enderkristall':'item/end_crystal','Drachenatem':'item/dragon_breath','Erfahrungsfläschchen':'item/experience_bottle',
 'Herz des Meeres':'item/heart_of_the_sea','Nautilusschale':'item/nautilus_shell','Echoscherbe':'item/echo_shard',
 'Prüfungsschlüssel':'item/trial_key','Unheilvoller Prüfungsschlüssel':'item/ominous_trial_key','Unheilvolle Flasche':'item/ominous_bottle',
 // Food and crops
 'Goldene Karotte':'item/golden_carrot','Kartoffel':'item/potato','Ofenkartoffel':'item/baked_potato','Melonenscheibe':'item/melon_slice',
 'Glitzernde Melonenscheibe':'item/glistering_melon_slice','Keks':'item/cookie','Kürbiskuchen':'item/pumpkin_pie','Pilzsuppe':'item/mushroom_stew',
 'Hühnchen':'item/chicken','Gebratenes Hühnchen':'item/cooked_chicken','Schweinefleisch':'item/porkchop','Gebratenes Schweinefleisch':'item/cooked_porkchop',
 'Rindfleisch':'item/beef','Lachs':'item/salmon','Gebratener Lachs':'item/cooked_salmon','Kabeljau':'item/cod','Kugelfisch':'item/pufferfish',
 'Tropenfisch':'item/tropical_fish','Süßbeeren':'item/sweet_berries','Leuchtbeeren':'item/glow_berries','Chorusfrucht':'item/chorus_fruit',
 'Honigflasche':'item/honey_bottle','Honigwabe':'item/honeycomb','Weizen':'item/wheat','Weizenkörner':'item/wheat_seeds',
 'Zuckerrohr':'item/sugar_cane','Zucker':'item/sugar','Bambus':'item/bamboo','Netherwarze':'item/nether_wart',
 // Equipment, utility and storage
 'Eimer':'item/bucket','Wassereimer':'item/water_bucket','Lavaeimer':'item/lava_bucket','Milcheimer':'item/milk_bucket',
 'Axolotleimer':'item/axolotl_bucket','Pulverschneeeimer':'item/powder_snow_bucket','Glasflasche':'item/glass_bottle','Pinsel':'item/brush',
 'Holzaxt':'item/wooden_axe','Steinaxt':'item/stone_axe','Goldaxt':'item/golden_axe','Kupferaxt':'item/copper_axe',
 'Holzspitzhacke':'item/wooden_pickaxe','Steinspitzhacke':'item/stone_pickaxe','Goldspitzhacke':'item/golden_pickaxe','Kupferspitzhacke':'item/copper_pickaxe',
 'Eisenschaufel':'item/iron_shovel','Netheritschaufel':'item/netherite_shovel','Eisenhacke':'item/iron_hoe','Netherithacke':'item/netherite_hoe',
 'Kupferschwert':'item/copper_sword','Diamantspeer':'item/diamond_spear','Netheritspeer':'item/netherite_spear','Fernrohr':'item/spyglass',
 'Diamantbeinschutz':'item/diamond_leggings','Netherithelm':'item/netherite_helmet','Netheritbeinschutz':'item/netherite_leggings','Netheritstiefel':'item/netherite_boots',
 'Eisenbrustplatte':'item/iron_chestplate','Eisenbeinschutz':'item/iron_leggings','Eisenstiefel':'item/iron_boots','Elytren':'item/elytra',
 'Sattel':'item/saddle','Leine':'item/lead','Namensschild':'item/name_tag','Stock':'item/stick','Papier':'item/paper','Leere Karte':'item/map',
 'Lore':'item/minecart','TNT-Lore':'item/tnt_minecart','Trichter':'item/hopper','Güterlore':'item/chest_minecart','Braustand':'item/brewing_stand',
 // Minerals and square block faces
 'Kohle':'item/coal','Holzkohle':'item/charcoal','Feuerstein':'item/flint','Kupferbarren':'item/copper_ingot',
 'Goldklumpen':'item/gold_nugget','Eisenklumpen':'item/iron_nugget','Lapislazuli':'item/lapis_lazuli','Netherquarz':'item/quartz',
 'Roheisen':'item/raw_iron','Rohkupfer':'item/raw_copper','Rohgold':'item/raw_gold','Netheritplatten':'item/netherite_scrap',
 'Leuchtsteinstaub':'item/glowstone_dust','Knochenmehl':'item/bone_meal','Diamanterz':'block/diamond_ore','Eisenerz':'block/iron_ore',
 'Golderz':'block/gold_ore','Kohleerz':'block/coal_ore','Smaragderz':'block/emerald_ore','Kupfererz':'block/copper_ore',
 'Redstone-Erz':'block/redstone_ore','Lapislazulierz':'block/lapis_ore','Tiefenschiefer-Diamanterz':'block/deepslate_diamond_ore',
 'Antiker Schrott':'block/ancient_debris_side','Nethergolderz':'block/nether_gold_ore','Netherquarzerz':'block/nether_quartz_ore',
 'Goldblock':'block/gold_block','Eisenblock':'block/iron_block','Smaragdblock':'block/emerald_block','Netheritblock':'block/netherite_block',
 'Redstone-Block':'block/redstone_block','Kohleblock':'block/coal_block','Lapislazuliblock':'block/lapis_block','Amethystblock':'block/amethyst_block',
 'Stein':'block/stone','Bruchstein':'block/cobblestone','Steinziegel':'block/stone_bricks','Eichenholzbretter':'block/oak_planks',
 'Eichenstamm':'block/oak_log','Werkbank':'block/crafting_table_front','Ofen':'block/furnace_front','Sand':'block/sand','Schnee':'block/snow',
 'Netherrack':'block/netherrack','Endstein':'block/end_stone','Grundgestein':'block/bedrock','Heuballen':'block/hay_block_side'
}
const prefix='assets/minecraft/textures/'
const itemNames=new Map(Object.entries(textures).map(([name,file])=>[prefix+file+'.png',name]))
const names=new Map(itemNames)
for(const block of ['grass_block_top','grass_block_side','oak_log','oak_leaves','stone','stone_bricks','snow','blue_ice','spruce_log','spruce_leaves','netherrack','nether_bricks','magma','lava_still','end_stone','purpur_block','diamond_ore','deepslate','cobblestone','sandstone']){
 names.set(prefix+'block/'+block+'.png','world:'+block)
}
names.set(prefix+'entity/shield_base_nopattern.png','Schild')
names.set(prefix+'entity/shield/shield_base_nopattern.png','Schild')
names.set(prefix+'entity/equipment/wings/elytra.png','armor:elytra:1')
names.set(prefix+'entity/elytra.png','armor:elytra:1')
names.set(prefix+'misc/enchanted_glint_armor.png','armor:glint:1')
names.set(prefix+'font/ascii.png','art:font')
names.set(prefix+'block/iron_chain.png','art:chain')
names.set(prefix+'block/chain.png','art:chain')
names.set(prefix+'trims/entity/humanoid/sentry.png','armor:sentry:1')
names.set(prefix+'trims/entity/humanoid_leggings/sentry.png','armor:sentry:2')
const armorMaterials=['diamond','iron','gold','netherite','chainmail']
for(const material of armorMaterials){
 for(const layer of [1,2]){
  const key='armor:'+material+':'+layer
  const modern=layer===1?'humanoid':'humanoid_leggings'
  names.set(prefix+'entity/equipment/'+modern+'/'+material+'.png',key)
  names.set(prefix+'models/armor/'+material+'_layer_'+layer+'.png',key)
 }
}
// Java before 1.13 stored the same textures under plural directories, often
// with different file names. Keep the public keys independent of the client.
const legacyNames={
 grass_block_top:'grass_top',grass_block_side:'grass_side',oak_log:'log_oak',oak_leaves:'leaves_oak',
 spruce_log:'log_spruce',spruce_leaves:'leaves_spruce',stone_bricks:'stonebrick',nether_bricks:'nether_brick',
 dandelion:'flower_dandelion',oak_planks:'planks_oak',bricks:'brick',torch:'torch_on',furnace_front:'furnace_front_off',
 golden_apple:'apple_golden',totem_of_undying:'totem',bow:'bow_standby',fishing_rod:'fishing_rod_uncast',
 firework_rocket:'fireworks',golden_carrot:'carrot_golden',melon_slice:'melon',
 enchanted_book:'book_enchanted',writable_book:'book_writable',water_bucket:'bucket_water',lava_bucket:'bucket_lava',
 bucket:'bucket_empty',milk_bucket:'bucket_milk',cooked_beef:'beef_cooked',beef:'beef_raw'
}
const archivePaths=new Map()
for(const file of names.keys()){
 const match=/^assets\/minecraft\/textures\/(block|item)\/(.+)\.png$/.exec(file)
 if(!match)continue
 const [,folder,name]=match
 const legacy=legacyNames[name]??name.replace(/^wooden_/,'wood_').replace(/^golden_/,'gold_')
 archivePaths.set(prefix+folder+'s/'+legacy+'.png',file)
}
const required=new Set([...names.values(),...itemNames.values()])
const pngHeader=Buffer.from([137,80,78,71,13,10,26,10])
let current,scannedAt=0,expires=0

async function installedClients(){
 const appData=process.env.APPDATA
 const custom=process.env.REALTM_MINECRAFT_DIR?.trim()
 const roots=appData?['.minecraft/versions','ModrinthApp/meta/versions','com.modrinth.theseus/meta/versions','PrismLauncher/libraries/com/mojang/minecraft'].map(dir=>path.join(appData,dir)):[]
 const hits=[],seen=new Set()
 async function add(filename,version,priority){
  if(seen.has(filename))return
  seen.add(filename)
  const info=await stat(filename).catch(()=>null)
  if(info?.isFile()&&info.size>0&&info.size<200_000_000){
   const parts=(version.match(/\d+\.\d+(?:\.\d+)?/)?.[0]??'0.0').split('.').map(Number)
   hits.push({filename,version,parts,priority})
  }
 }
 if(custom){
  const folder=path.resolve(custom)
  if(/\.jar$/i.test(folder))await add(folder,path.basename(folder).slice(0,-4),0)
  else roots.unshift(path.join(folder,'versions'),path.join(folder,'meta','versions'),folder)
 }
 for(const [index,folder] of roots.entries()){
  const versions=await readdir(folder,{withFileTypes:true}).catch(()=>[])
  for(const entry of versions){
   const version=entry.name
   if(!entry.isDirectory()||!/^(?:(?:fabric|quilt)-loader-[\w.-]+-)?\d+\.\d+(?:\.\d+)?(?:-[\w.-]+)?$/.test(version))continue
   const priority=custom&&index<3&&!/\.jar$/i.test(custom)?0:1
   await add(path.join(folder,version,version+'.jar'),version,priority)
   if(folder.endsWith(path.join('com','mojang','minecraft')))await add(path.join(folder,version,'minecraft-'+version+'-client.jar'),version,priority)
  }
 }
 return hits.sort((a,b)=>(a.priority-b.priority)||(b.parts[0]-a.parts[0])||(b.parts[1]-a.parts[1])||((b.parts[2]??0)-(a.parts[2]??0))||(a.version.length-b.version.length))
}
export async function readMinecraftAssets(){
 const files=new Map(),versions=new Set()
 let filename
 for(const client of await installedClients()){
  try{
   const archive=unzipSync(await readFile(client.filename),{filter:entry=>{
    const file=archivePaths.get(entry.name)??entry.name
    return names.has(file)&&entry.originalSize<=1_000_000&&(!files.has(names.get(file))||(itemNames.has(file)&&!files.has(itemNames.get(file))))
   }})
   const count=files.size
   for(const [source,bytes] of Object.entries(archive)){
    const file=archivePaths.get(source)??source
    const png=Buffer.from(bytes)
    if(png.length<45||!png.subarray(0,8).equals(pngHeader)||png.toString('ascii',12,16)!=='IHDR'||png.toString('ascii',png.length-8,png.length-4)!=='IEND')continue
    const key=names.get(file)
    // A block face can be both a world texture and a standalone inventory icon.
    // Keep animation strips out of the item renderer without filtering world/armor atlases.
    if(key.includes(':')&&!files.has(key))files.set(key,png)
    if(png.readUInt32BE(16)===png.readUInt32BE(20)){
     const item=itemNames.get(file)??(!key.includes(':')?key:null)
     if(item&&!files.has(item))files.set(item,png)
    }
   }
   if(files.size>count){
    filename??=client.filename
    versions.add(client.version)
   }
   if(files.size===required.size)break
  }catch{continue}
 }
 return {version:versions.values().next().value??null,versions:[...versions],files,filename}
}
export async function serveMinecraftAssets(req,res,url){
 if(req.method!=='GET'||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403).end();return}
 try{
  const now=Date.now(),refresh=url.pathname==='/api/items'&&url.searchParams.get('refresh')==='1'
  if(!current||now>=expires||(refresh&&now-scannedAt>=2000)){
   scannedAt=now
   expires=Infinity
   current=readMinecraftAssets().then(result=>{
    expires=Date.now()+(result.files.size?300_000:3000)
    return result
   }).catch(error=>{current=undefined;throw error})
  }
  const {version,versions,files}=await current
  if(url.pathname==='/api/items'){
   res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
    .end(JSON.stringify({version,versions,items:[...files.keys()].filter(name=>!name.includes(':')),armor:armorMaterials.filter(material=>files.has('armor:'+material+':1')&&files.has('armor:'+material+':2')),elytra:files.has('armor:elytra:1'),glint:files.has('armor:glint:1')}))
   return
  }
  const key=url.pathname==='/api/armor'?'armor:'+url.searchParams.get('material')+':'+url.searchParams.get('layer'):url.searchParams.get('name')
  const bytes=files.get(key)
  if(!bytes){res.writeHead(404).end();return}
  res.writeHead(200,{'Content-Type':'image/png','Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-cache'}).end(bytes)
 }catch{res.writeHead(500).end()}
}
