import { BoxGeometry, Mesh, MeshStandardMaterial, RepeatWrapping, Vector3, type BufferGeometry } from 'three'
import { ElytraObject, SkinObject, type BodyPart } from 'skinview3d/libs/model.js'
import { loadCapeToCanvas, loadSkinToCanvas } from 'skinview-utils'
import { texture } from './skins'
import type { ArmorMaterial, ArmorSlot } from './model'

type SurfaceMesh = Mesh<BufferGeometry, MeshStandardMaterial>
type ArmorPart='head'|'body'|'leftArm'|'rightArm'|'leftLeg'|'rightLeg'
const slots:Record<ArmorSlot,ArmorPart[]> = {
 head:['head'],chest:['body','leftArm','rightArm'],legs:['body','leftLeg','rightLeg'],feet:['leftLeg','rightLeg']
}

// Vanilla armor atlases use classic arm UVs regardless of the character's arm width.
const reference = new SkinObject()
const templates = Object.fromEntries([...new Set(Object.values(slots).flat())].map(name=>{
 const geometry=(reference[name].innerLayer as SurfaceMesh).geometry
 return [name,geometry.getAttribute('uv').clone()]
}))

async function armorImage(material:ArmorMaterial|'elytra'|'glint'|'sentry',layer:number){
 const response=await fetch('./api/armor?material='+encodeURIComponent(material)+'&layer='+layer)
 if(!response.ok)throw new Error('Die Rüstungstextur fehlt in der lokalen Minecraft-Installation.')
 const url=URL.createObjectURL(await response.blob())
 const image=new Image()
 image.src=url
 try{await image.decode()}finally{URL.revokeObjectURL(url)}
 return image
}

export const defaultEnchantStrength=22

export async function makeVanillaArmor(skin:SkinObject,slot:ArmorSlot,material:ArmorMaterial,enchanted=false,trim=false){
 const [image,glintImage]=await Promise.all([armorImage(material,slot==='legs'?2:1),enchanted?armorImage('glint',1):undefined])
 const atlas=document.createElement('canvas')
 loadSkinToCanvas(atlas,image)
 if(trim){
  const mask=await armorImage('sentry',slot==='legs'?2:1).catch(()=>null)
  if(mask){
   const overlay=document.createElement('canvas')
   loadSkinToCanvas(overlay,mask)
   const ctx=overlay.getContext('2d')!
   ctx.globalCompositeOperation='source-in';ctx.fillStyle='#22fa6d'
   ctx.fillRect(0,0,overlay.width,overlay.height)
   const target=atlas.getContext('2d')!
   target.globalCompositeOperation='source-atop'
   target.drawImage(overlay,0,0,atlas.width,atlas.height)
  }
 }
 const map=texture(atlas)
 const surface=new MeshStandardMaterial({map,alphaTest:.06,roughness:.72,metalness:.1})
 const glintCanvas=glintImage?document.createElement('canvas'):undefined
 if(glintCanvas&&glintImage){
  glintCanvas.width=glintImage.naturalWidth
  glintCanvas.height=glintImage.naturalHeight
  glintCanvas.getContext('2d')!.drawImage(glintImage,0,0)
 }
 const glint=glintCanvas?texture(glintCanvas):undefined
 const glintIntensity={value:defaultEnchantStrength/100}
 if(glint){
  glint.wrapS=glint.wrapT=RepeatWrapping
  surface.onBeforeCompile=shader=>{
   shader.uniforms.armorGlint={value:glint}
   shader.uniforms.armorGlintIntensity=glintIntensity
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nuniform sampler2D armorGlint; uniform float armorGlintIntensity;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec2 glintUv=mat2(.87,-.5,.5,.87)*vMapUv*3.2;
     vec4 enchanted=texture2D(armorGlint,glintUv);
     float glintStrength=max(enchanted.r,max(enchanted.g,enchanted.b))*enchanted.a;
     totalEmissiveRadiance+=vec3(.45,.065,.95)*glintStrength*1.12*armorGlintIntensity;
    `)
  }
  surface.customProgramCacheKey=()=> 'realtm-armor-glint'
 }
 const inflation={head:.38,chest:.52,legs:.24,feet:.43}[slot]
 const meshes=slots[slot].map(name=>{
  const part:BodyPart=skin[name]
  const base=part.innerLayer as SurfaceMesh
  base.geometry.computeBoundingBox()
  const size=base.geometry.boundingBox!.getSize(new Vector3()).multiply(base.scale).addScalar(inflation*2)
  // The leggings torso is below the chestplate. Transparent texels select the actual coverage.
  const geometry=new BoxGeometry(size.x,size.y,size.z)
  geometry.setAttribute('uv',templates[name])
  const mesh=new Mesh(geometry,surface)
  mesh.position.copy(base.position)
  mesh.visible=true
  mesh.castShadow=true
  mesh.receiveShadow=true
  mesh.userData={...base.userData,armor:true}
  return {mesh,parent:base.parent}
 })
 return {meshes,surface,map,glint,glintIntensity}
}

export async function makeVanillaElytra(spread:boolean){
 const image=await armorImage('elytra',1)
 const canvas=document.createElement('canvas')
 loadCapeToCanvas(canvas,image)
 const wings=new ElytraObject()
 wings.map=texture(canvas)
 wings.position.set(0,10,-2.25)
 if(spread){
  wings.leftWing.rotation.set(.22,.06,1.22)
  wings.updateRightWing()
 }
 wings.traverse(node=>{if((node as Mesh).isMesh){node.castShadow=true;node.receiveShadow=true}})
 return wings
}
