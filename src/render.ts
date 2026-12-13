import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { SkinObject } from 'skinview3d/libs/model.js'
import { decodeSkin, defaultSkin, texture } from './skins'
import { fitSkinSurfaces, makeSkinRelief } from './skin-surface'
import { vanillaItem } from './vanilla-item'
import { defaultEnchantStrength, makeVanillaArmor, makeVanillaElytra } from './vanilla-armor'
import type { Actor, Attachment, Bone, Camera, Light, Pose, SceneItem, Vec } from './model'
import { armorSlots, zero } from './model'

export const editableBones:Bone[]=['root','torso','head','armL','armR','legL','legR']
export type EditTool='select'|'move'|'rotate'|'scale'|'bone'
export type CameraNavigation='orbit'|'fixed'|'fly'
export type CameraView='front'|'back'|'left'|'right'|'top'|'bottom'
type ActorTransform=Pick<Actor,'position'|'rotation'|'proportions'>
type ObjectTransform=Pick<SceneItem,'position'|'rotation'|'stretch'>
type ArmorSet=Awaited<ReturnType<typeof makeVanillaArmor>>
type Avatar={group:T.Group; skin:SkinObject; joints:Partial<Record<Bone,T.Object3D>>; source?:string; relief:ReturnType<typeof makeSkinRelief>; assetKey:string; assetLoad?:symbol; armorKey:string; armorLoad?:symbol; elytraMode?:Actor['elytra']; elytraLoad?:symbol; elytra?:Awaited<ReturnType<typeof makeVanillaElytra>>; actor:Actor; accessories:T.Group[]; armor:ArmorSet[]}
export type Look={postProcessing:boolean; edgeMode:'rim'|'stroke'|'off'; outline:number; outlineColor:string; shadow:number; selfShadow:number; bevel:number; exposure:number; bloom?:number; bloomThreshold?:number; background:'transparent'|'color'|'gradient'; a:string; b:string}
export const defaultLook:Look={postProcessing:true,edgeMode:'rim',outline:2.6,outlineColor:'#f6f7ff',shadow:34,selfShadow:67,bevel:58,exposure:1.1,bloom:24,bloomThreshold:38,background:'transparent',a:'#494058',b:'#171822'}
const radians=T.MathUtils.degToRad
const degrees=T.MathUtils.radToDeg
const vec=(v:T.Vector3):Vec=>v.toArray() as Vec

// MSAA can place the pixel center outside a covered triangle. Sample the
// atlas inside the face so an empty sleeve cannot borrow a neighbouring texel.
const atlasVertex=T.ShaderChunk.uv_pars_vertex.replace('varying vec2 vMapUv;', 'centroid varying vec2 vMapUv;')
const atlasFragment=T.ShaderChunk.uv_pars_fragment.replace('varying vec2 vMapUv;', 'centroid varying vec2 vMapUv;')
function centroidAtlas(shader:{vertexShader:string;fragmentShader:string}){
 shader.vertexShader=shader.vertexShader.replace('#include <uv_pars_vertex>',atlasVertex)
 shader.fragmentShader=shader.fragmentShader.replace('#include <uv_pars_fragment>',atlasFragment)
}

function dispose(node:T.Object3D,withMaps=false){
 const materials=new Set<T.Material>(), geometries=new Set<T.BufferGeometry>()
 node.traverse(obj=>{
  const mesh=obj as T.Mesh
  if(!mesh.isMesh)return
  geometries.add(mesh.geometry)
  for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material])materials.add(mat)
 })
 materials.forEach(m=>{if(withMaps)(m as T.MeshStandardMaterial).map?.dispose();m.dispose()})
 geometries.forEach(g=>g.dispose())
}
function disposeArmor(set:ArmorSet){
 for(const {mesh} of set.meshes){mesh.removeFromParent();mesh.geometry.dispose()}
 set.surface.dispose()
 set.map.dispose()
 set.glint?.dispose()
}
function itemAppearance(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,asset:Pick<Attachment,'color'|'emissive'>){
 mesh.material.color.set(asset.color||'#ffffff')
 mesh.material.emissive.set(asset.emissive?asset.color||'#ffffff':'#000000')
 mesh.material.emissiveIntensity=asset.emissive?.26:0
 mesh.material.onBeforeCompile=shader=>{
  centroidAtlas(shader)
  // Keep the original sprite contrast, including darker extruded side faces.
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
    float brightness=dot(vColor.rgb,vec3(.2126,.7152,.0722));
    totalEmissiveRadiance*=.045+1.6*smoothstep(.002,.17,brightness);
   #elif defined(USE_MAP)
    totalEmissiveRadiance*=sampledDiffuseColor.rgb;
   #endif
  `)
 }
}
function visibleHit(hit:T.Intersection){
 const mesh=hit.object as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 if(!mesh.visible)return false
 const material=mesh.material,map=material?.map,uv=hit.uv
 const image=map?.image
 if(!uv||!material.alphaTest||!(image instanceof HTMLCanvasElement))return true
 const x=Math.floor(T.MathUtils.clamp(uv.x*image.width,0,image.width-1))
 const y=Math.floor(T.MathUtils.clamp((1-uv.y)*image.height,0,image.height-1))
 const alpha=image.getContext('2d')?.getImageData(x,y,1,1).data[3]
 return alpha===undefined||alpha/255>=material.alphaTest
}

export class Viewport {
 private scene=new T.Scene()
 private lightGroup=new T.Group()
 private shadowsDirty=true
 private keyLights:{light:T.DirectionalLight;offset:T.Vector3}[]=[]
 private grid=new T.GridHelper(40,40,0x848191,0x4f4c60)
 private camera:T.PerspectiveCamera|T.OrthographicCamera
 private controls:OrbitControls
 private gizmo:TransformControls
 private renderer:T.WebGLRenderer
 portraitTrim=false
 private avatars=new Map<string,Avatar>()
 private objects=new Map<string,{group:T.Group;item:SceneItem;model?:T.Group;loading?:symbol}>()
 private pendingAssets=new Set<Promise<void>>()
 private maps=new Map<string,{count:number;map:Promise<T.Texture>}>()
 private fallback=texture(defaultSkin)
 private observer:ResizeObserver
 private canvas:HTMLCanvasElement
 private animation=0
 private selected:[string,Bone]|null=null
 private sceneSelection=''
 private tool:EditTool='select'
 private navigation:CameraNavigation='orbit'
 private mode:'free'|'export'='export'
 private freeState:Camera
 private flightKeys=new Set<string>()
 private flightPointer?:{id:number;x:number;y:number}
 private lastTime=0
 private frameChanged=true
 private exporting=false
 private lights?: Light[]
 private cameraState:Camera
 private editing=false
 private edgeWidth={value:0}
 private edgeColor={value:new T.Color().setRGB(.965,.969,1,T.LinearSRGBColorSpace)}
 private bevelStrength={value:.58}
 private edgeMaterials=new WeakSet<T.Material>()
 private rimLook=defaultLook
 private dragStart:[number,number]=[0,0]
 onPick?: (actor:string,bone:Bone)=>void
 onPickTorso?: (actor:string)=>void
 onPose?: (actor:string,bone:Bone,rotation:Vec)=>void
 onTransform?: (actor:string,update:Partial<ActorTransform>)=>void
 onObjectTransform?: (id:string,update:Partial<ObjectTransform>)=>void
 onObjectPick?: (id:string)=>void
 onCamera?: (camera:Camera)=>void
 onFreeCamera?: (camera:Camera)=>void
 onError?: (error:unknown)=>void
 constructor(public host:HTMLElement,initial:Camera){
  this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'high-performance'})
  this.renderer.setClearColor(0x000000,0)
  this.renderer.shadowMap.enabled=true
  this.renderer.shadowMap.type=T.PCFShadowMap
  this.renderer.toneMapping=T.ACESFilmicToneMapping
  this.renderer.toneMappingExposure=1.1
  this.canvas=this.renderer.domElement
  this.canvas.setAttribute('aria-label','Interaktive 3D-Vorschau')
  host.append(this.canvas)
  this.cameraState=initial
  this.freeState=initial
  this.camera=this.makeCamera(initial,1)
  this.controls=new OrbitControls(this.camera,this.canvas)
  // Blender-Belegung: mittlere Maustaste dreht, Umschalt verschiebt, Strg zoomt.
  this.controls.mouseButtons={LEFT:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.ROTATE,RIGHT:T.MOUSE.PAN}
  this.controls.target.set(...initial.target)
  this.controls.enableDamping=false
  this.controls.minDistance=.05
  this.controls.maxDistance=2000
  this.controls.update()
  this.controls.addEventListener('change',()=>this.frameChanged=true)
  this.controls.addEventListener('end',()=>this.commitView())
  this.gizmo=new TransformControls(this.camera.clone(),this.canvas)
  this.gizmo.setMode('rotate')
  this.gizmo.setSpace('local')
  this.gizmo.setSize(.76)
  this.gizmo.addEventListener('change',()=>{this.frameChanged=true;if(this.editing)this.shadowsDirty=true})
  this.gizmo.addEventListener('dragging-changed',event=>{
   this.editing=Boolean(event.value);this.controls.enabled=!this.editing&&this.navigation==='orbit'
   const target=this.gizmo.object
   if(!this.editing&&this.selected&&target)this.commitTransform(target)
  })
  this.scene.add(this.lightGroup,this.grid,this.gizmo.getHelper())
  this.grid.position.y=-.03
  this.host.addEventListener('pointerdown',this.middleModifier,{capture:true})
  this.canvas.addEventListener('pointerdown',this.pointerDown)
  this.canvas.addEventListener('pointerup',this.pointerUp)
  this.canvas.addEventListener('dblclick',this.doubleClick)
  this.canvas.addEventListener('pointermove',this.flyLook)
  this.canvas.addEventListener('lostpointercapture',this.endFlightLook)
  this.canvas.addEventListener('contextmenu',this.flyContextMenu)
  window.addEventListener('keydown',this.flyKeyDown)
  window.addEventListener('keydown',this.navKeyDown)
  window.addEventListener('keyup',this.flyKeyUp)
  window.addEventListener('blur',this.clearFlight)
  this.observer=new ResizeObserver(this.resize)
  this.observer.observe(host)
  this.resize()
  this.tick(performance.now())
 }
 private tick=(now:number)=>{
  this.animation=requestAnimationFrame(this.tick)
  const delta=Math.min(.05,(now-this.lastTime)/1000)
  this.lastTime=now
  if(this.navigation==='fly'&&this.flightKeys.size)this.flyMove(delta)
  if(!this.frameChanged||this.exporting)return
  this.frameChanged=false
  this.syncGizmoCamera()
  this.draw(this.camera,this.navigation==='fly'?0:this.activeState().roll)
 }
 private syncGizmoCamera(){
  const camera=this.gizmo.camera
  camera.copy(this.camera,false)
  camera.rotateZ(radians(this.navigation==='fly'?0:this.activeState().roll))
  camera.updateMatrixWorld()
 }
 private commitTransform(target:T.Object3D){
  if(this.sceneSelection){
   const selected=this.objects.get(this.sceneSelection)
   if(!selected)return
   if(this.tool==='move')this.onObjectTransform?.(selected.item.id,{position:vec(target.position)})
   if(this.tool==='rotate')this.onObjectTransform?.(selected.item.id,{rotation:[target.rotation.x,target.rotation.y,target.rotation.z].map(degrees) as Vec})
   if(this.tool==='scale')this.onObjectTransform?.(selected.item.id,{stretch:vec(target.scale).map(value=>Math.max(.01,value/selected.item.scale)) as Vec})
   return
  }
  if(!this.selected)return
  const [id,bone]=this.selected
  const actor=this.avatars.get(id)?.actor
  if(!actor)return
  const angles=[target.rotation.x,target.rotation.y,target.rotation.z].map(degrees) as Vec
  if(this.tool==='bone')this.onPose?.(id,bone,angles)
  if(this.tool==='move')this.onTransform?.(id,{position:vec(target.position)})
  if(this.tool==='rotate')this.onTransform?.(id,{rotation:angles})
  if(this.tool==='scale')this.onTransform?.(id,{proportions:vec(target.scale).map(n=>Math.max(.01,n/actor.scale)) as Vec})
 }
 private draw(camera:T.Camera,roll:number){
  if(this.shadowsDirty){
   this.shadowsDirty=false
   this.fitShadows()
  }
  const orientation=camera.quaternion.clone()
  camera.rotateZ(radians(roll))
  this.renderer.render(this.scene,camera)
  camera.quaternion.copy(orientation)
 }
 private fitShadows(){
  const bounds=new T.Box3()
  for(const a of this.avatars.values())if(a.actor.visible)bounds.expandByObject(a.group)
  for(const entry of this.objects.values())if(entry.item.visible)bounds.expandByObject(entry.group)
  const center=bounds.isEmpty()?new T.Vector3(0,1,0):bounds.getCenter(new T.Vector3())
  const radius=bounds.isEmpty()?1.5:Math.max(.75,bounds.getSize(new T.Vector3()).length()*.54)
  for(const {light,offset} of this.keyLights){
   const distance=Math.max(offset.length(),radius*2.15)
   light.position.copy(offset.lengthSq()>0?offset:new T.Vector3(-3,6,4)).setLength(distance).add(center)
   light.target.position.copy(center)
   light.target.updateMatrixWorld()
   const shadow=light.shadow,camera=shadow.camera
   camera.left=camera.bottom=-radius
   camera.right=camera.top=radius
   camera.near=Math.max(.05,distance-radius*1.25)
   camera.far=distance+radius*1.25
   // Keep the contact gap close to one shadow texel at typical portrait scales.
   const texel=2*radius/shadow.mapSize.x
   shadow.normalBias=Math.min(.016,texel*1.4)
   shadow.radius=T.MathUtils.clamp(.012/texel,1.3,4)
   camera.updateProjectionMatrix()
   shadow.needsUpdate=true
  }
 }
 private addSkinLighting(root:T.Object3D){
  root.traverse(node=>{
   const mesh=node as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
   if(!mesh.isMesh||!mesh.visible||!mesh.geometry.attributes.uv||!mesh.material.isMeshStandardMaterial)return
   const geometry=mesh.geometry,mat=mesh.material
   geometry.computeBoundingBox()
   const bounds=geometry.boundingBox!, center=bounds.getCenter(new T.Vector3()), half=bounds.getSize(new T.Vector3()).multiplyScalar(.5)
   const xyz=geometry.attributes.position
   const normalized=new Float32Array(xyz.count*3)
   for(let i=0;i<xyz.count;i++){
    normalized[i*3]=(xyz.getX(i)-center.x)/Math.max(.0001,half.x)
    normalized[i*3+1]=(xyz.getY(i)-center.y)/Math.max(.0001,half.y)
    normalized[i*3+2]=(xyz.getZ(i)-center.z)/Math.max(.0001,half.z)
   }
   geometry.setAttribute('thumbnailBox',new T.BufferAttribute(normalized,3))
   if(this.edgeMaterials.has(mat))return
   this.edgeMaterials.add(mat)
   const compile=mat.onBeforeCompile,enchanted=mat.customProgramCacheKey()==='realtm-armor-glint'
   mat.onBeforeCompile=(shader,renderer)=>{
    compile.call(mat,shader,renderer)
    centroidAtlas(shader)
    shader.uniforms.thumbnailWidth=this.edgeWidth
    shader.uniforms.thumbnailColor=this.edgeColor
    shader.uniforms.thumbnailBevel=this.bevelStrength
    const varyings='varying vec3 vThumbBox; varying vec3 vThumbFace; varying vec3 vThumbX; varying vec3 vThumbY; varying vec3 vThumbZ;'
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 thumbnailBox; '+varyings)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
       vThumbBox=thumbnailBox;
       vThumbFace=normal;
       vThumbX=normalize(normalMatrix[0]);vThumbY=normalize(normalMatrix[1]);vThumbZ=normalize(normalMatrix[2]);
     `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+varyings+' uniform float thumbnailWidth; uniform vec3 thumbnailColor; uniform float thumbnailBevel;')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec3 toCorner=1.0-abs(vThumbBox);
       vec3 rounded=(1.0-smoothstep(vec3(0.0),vec3(.11),toCorner))*(1.0-abs(vThumbFace))*sign(vThumbBox);
       vec3 roundedView=vThumbX*rounded.x+vThumbY*rounded.y+vThumbZ*rounded.z;
       normal=normalize(normal+roundedView*(thumbnailBevel*.66)*smoothstep(.42,.95,diffuseColor.a));
     `)
     .replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
       vec3 toEdge=max(vec3(0.0),1.0-abs(vThumbBox));
       vec3 edgeDistance=toEdge/max(fwidth(vThumbBox),vec3(.001));
       edgeDistance=mix(edgeDistance,vec3(10000.0),abs(vThumbFace));
       vec3 edgeAxis=edgeDistance.x<=edgeDistance.y&&edgeDistance.x<=edgeDistance.z?vec3(1,0,0):edgeDistance.y<=edgeDistance.z?vec3(0,1,0):vec3(0,0,1);
       float nearEdge=min(edgeDistance.x,min(edgeDistance.y,edgeDistance.z));
       float inward=dot(toEdge,edgeAxis);
       float edgeEnd=dot(toEdge,max(vec3(0.0),1.0-abs(vThumbFace)-edgeAxis));
       vec3 neighbour=edgeAxis*sign(vThumbBox);
       vec3 cornerNormal=normalize(mat3(vThumbX,vThumbY,vThumbZ)*(vThumbFace*.72+neighbour));
       float lightOnCorner=0.0;
       #if NUM_DIR_LIGHTS > 0
         for(int lamp=0;lamp<NUM_DIR_LIGHTS;lamp++){
           vec3 source=directionalLights[lamp].color;
           float power=max(source.r,max(source.g,source.b));
           float incidence=dot(cornerNormal,directionalLights[lamp].direction);
           lightOnCorner=max(lightOnCorner,smoothstep(.45,.97,incidence)*smoothstep(0.0,2.7,power));
         }
       #endif
       float edge=(1.0-smoothstep(0.0,max(.001,thumbnailWidth),nearEdge))*(1.0-smoothstep(.02,.09,inward));
       float roundedEnd=mix(.28,1.0,smoothstep(.02,.2,edgeEnd));
       float glint=edge*roundedEnd*lightOnCorner*.73*step(.01,thumbnailWidth)*smoothstep(.42,.95,diffuseColor.a);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,thumbnailColor,glint);
     `)
   }
   mat.customProgramCacheKey=()=> enchanted?'thumbnail-armor-glint-v2':'thumbnail-skin-v5'
   mat.needsUpdate=true
  })
 }
 private applyRim(look:Look,pixelHeight:number){
  this.edgeWidth.value=look.edgeMode==='rim'?look.outline*pixelHeight/1080:0
  const s=new T.Color(look.outlineColor).convertLinearToSRGB()
  this.edgeColor.value.copy(s)
 }
 setLook(look:Look){
  this.rimLook=look
  this.applyRim(look,this.canvas.height)
  this.bevelStrength.value=look.bevel/100
  this.renderer.toneMappingExposure=look.exposure
  for(const {light} of this.keyLights)light.shadow.intensity=look.selfShadow/100
  this.frameChanged=true
 }
 private makeCamera(s:Camera,aspect:number){
  const h=new T.Vector3(...s.position).distanceTo(new T.Vector3(...s.target))*Math.tan(radians(s.fov)/2)
  const camera=s.projection==='perspective'
   ?new T.PerspectiveCamera(s.fov,aspect,.015,5000)
   :new T.OrthographicCamera(-h*aspect,h*aspect,h,-h,.015,5000)
  camera.position.set(...s.position);camera.zoom=s.zoom
  camera.lookAt(...s.target)
  camera.updateProjectionMatrix()
  return camera
 }
 private resize=()=>{
  const width=this.host.clientWidth,height=this.host.clientHeight
  if(!width||!height)return
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2))
  this.renderer.setSize(width,height,false)
  this.applyRim(this.rimLook,this.canvas.height)
  if(this.camera instanceof T.PerspectiveCamera){this.camera.aspect=width/height}
  else {this.camera.left=this.camera.bottom*width/height;this.camera.right=-this.camera.left}
  this.camera.updateProjectionMatrix()
  this.frameChanged=true
 }
 setCamera(s:Camera){
  this.cameraState=s
  if(this.mode==='export')this.applyCamera(s)
 }
 setCameraMode(mode:'free'|'export'){
  if(this.mode===mode)return
  this.clearFlight()
  this.mode=mode
  this.applyCamera(this.activeState())
  if(mode==='free')this.onFreeCamera?.(this.freeState)
 }
 setViewCamera(camera:Camera){
  this.applyCamera(camera)
  this.syncActive(camera)
 }
 freeShot():Camera{
  const projection=this.camera instanceof T.OrthographicCamera?'orthographic':'perspective'
  return {...this.freeState,position:vec(this.camera.position),target:vec(this.controls.target),zoom:this.camera.zoom,projection}
 }
 private activeState():Camera{
  return this.mode==='export'?this.cameraState:this.freeState
 }
 private syncActive(next:Camera){
  if(this.mode==='export')this.onCamera?.(next)
  else{this.freeState=next;this.onFreeCamera?.(next)}
 }
 private commitView(){
  const next:Camera={...this.activeState(),position:vec(this.camera.position),target:vec(this.controls.target),zoom:this.camera.zoom}
  this.syncActive(next)
 }
 private applyCamera(s:Camera){
  this.camera=this.makeCamera(s,this.host.clientWidth/Math.max(1,this.host.clientHeight))
  this.controls.object=this.camera
  this.gizmo.camera=this.camera.clone()
  this.controls.target.set(...s.target)
  if(this.navigation!=='fly')this.controls.update()
  this.frameChanged=true
 }
 setNavigation(mode:CameraNavigation){
  if(this.navigation===mode)return
  const previous=this.navigation
  this.navigation=mode
  this.clearFlight()
  this.controls.enabled=mode==='orbit'&&!this.editing
  this.gizmo.enabled=mode!=='fly'
  this.gizmo.getHelper().visible=mode!=='fly'
  if(mode==='fly'){
   this.camera=this.makeCamera({...this.activeState(),projection:'perspective'},this.host.clientWidth/Math.max(1,this.host.clientHeight))
   this.controls.object=this.camera;this.gizmo.camera=this.camera.clone()
  }else if(previous==='fly')this.applyCamera(this.activeState())
  this.frameChanged=true
 }
 flightShot():Camera{
  const state=this.activeState()
  const distance=new T.Vector3(...state.position).distanceTo(new T.Vector3(...state.target))
  const target=this.camera.position.clone().addScaledVector(this.camera.getWorldDirection(new T.Vector3()),Math.max(.25,distance))
  return {...state,position:vec(this.camera.position),target:vec(target),projection:'perspective',roll:0,zoom:this.camera.zoom}
 }
 setView(view:CameraView){
  const state=this.activeState()
  const target=new T.Vector3(...state.target)
  const distance=Math.max(.6,this.camera.position.distanceTo(target))
  const directions:{[key in CameraView]:Vec}={front:[0,0,1],back:[0,0,-1],left:[-1,0,0],right:[1,0,0],top:[0,1,.0001],bottom:[0,-1,.0001]}
  const direction=new T.Vector3(...directions[view]).normalize()
  const next:Camera={...state,position:vec(target.clone().addScaledVector(direction,distance)),target:vec(target),roll:0}
  this.applyCamera(next)
  this.syncActive(next)
 }
 toggleProjection(){
  const state=this.activeState()
  const next:Camera={...state,projection:state.projection==='perspective'?'orthographic':'perspective'}
  this.applyCamera(next)
  this.syncActive(next)
 }
 private middleModifier=(event:PointerEvent)=>{
  if(event.button!==1)return
  this.controls.mouseButtons.MIDDLE=event.shiftKey?T.MOUSE.PAN:event.ctrlKey||event.metaKey?T.MOUSE.DOLLY:T.MOUSE.ROTATE
 }
 private navKeyDown=(event:KeyboardEvent)=>{
  if(this.navigation==='fly'||this.editing)return
  if(document.querySelector('dialog[open]'))return
  if((event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return
  if(event.altKey)return
  const views:Partial<Record<string,CameraView>>={Numpad1:'front',Numpad3:'right',Numpad7:'top',Numpad9:'back'}
  const opposite:Partial<Record<CameraView,CameraView>>={front:'back',right:'left',top:'bottom'}
  const view=views[event.code]
  if(event.ctrlKey||event.metaKey){
   const flipped=view&&opposite[view]
   if(flipped){event.preventDefault();this.setView(flipped)}
   return
  }
  if(view){event.preventDefault();this.setView(view);return}
  if(event.code==='Numpad5'){event.preventDefault();this.toggleProjection();return}
  if(event.code==='NumpadDecimal'||event.code==='NumpadPeriod'){event.preventDefault();this.frameActors()}
 }
 private flyKeyDown=(event:KeyboardEvent)=>{
  if(document.querySelector('dialog[open]'))return
  if(this.navigation!=='fly'||event.ctrlKey||event.metaKey||event.altKey||(event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]'))return
  if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(event.code)){
   this.flightKeys.add(event.code);event.preventDefault()
  }
 }
 private flyKeyUp=(event:KeyboardEvent)=>{this.flightKeys.delete(event.code)}
 private clearFlight=()=>{this.flightKeys.clear();this.flightPointer=undefined}
 private endFlightLook=()=>{this.flightPointer=undefined}
 private flyContextMenu=(event:MouseEvent)=>{if(this.navigation==='fly')event.preventDefault()}
 private flyMove(delta:number){
  const key=(value:string)=>Number(this.flightKeys.has(value))
  const forward=this.camera.getWorldDirection(new T.Vector3())
  const right=new T.Vector3().crossVectors(forward,new T.Vector3(0,1,0)).normalize()
  const direction=forward.multiplyScalar(key('KeyW')-key('KeyS')).addScaledVector(right,key('KeyD')-key('KeyA'))
  direction.y+=key('KeyE')-key('KeyQ')
  if(!direction.lengthSq())return
  const speed=this.flightKeys.has('ShiftLeft')||this.flightKeys.has('ShiftRight')?8:2.6
  this.camera.position.addScaledVector(direction.normalize(),speed*delta)
  this.frameChanged=true
 }
 private flyLook=(event:PointerEvent)=>{
  const drag=this.flightPointer
  if(this.navigation!=='fly'||drag?.id!==event.pointerId)return
  const orientation=new T.Euler().setFromQuaternion(this.camera.quaternion,'YXZ')
  orientation.y-=(event.clientX-drag.x)*.004
  orientation.x=T.MathUtils.clamp(orientation.x-(event.clientY-drag.y)*.004,-1.55,1.55)
  this.camera.quaternion.setFromEuler(orientation)
  drag.x=event.clientX;drag.y=event.clientY
  this.frameChanged=true
 }
 setSelection(id:string,bone:Bone,tool:EditTool){
  this.sceneSelection=''
  this.selected=[id,bone]
  this.tool=tool
  const target=this.avatars.get(id)
  const object=tool==='bone'?target?.joints[bone]:target?.group
  this.gizmo.setMode(tool==='move'?'translate':tool==='scale'?'scale':'rotate')
  this.gizmo.setSpace(tool==='move'?'world':'local')
  if(object&&target?.actor.visible&&tool!=='select')this.gizmo.attach(object)
  else this.gizmo.detach()
  this.frameChanged=true
 }
 setSceneSelection(id:string,tool:EditTool){
  this.selected=null
  this.sceneSelection=id
  this.tool=tool
  const selected=this.objects.get(id)
  this.gizmo.setMode(tool==='move'?'translate':tool==='scale'?'scale':'rotate')
  this.gizmo.setSpace(tool==='move'?'world':'local')
  if(selected?.item.visible&&tool!=='select'&&tool!=='bone')this.gizmo.attach(selected.group)
  else this.gizmo.detach()
  this.frameChanged=true
 }
 frameActors():Camera{
  const state=this.activeState()
  const area=new T.Box3()
  for(const avatar of this.avatars.values())if(avatar.group.visible)area.expandByObject(avatar.group)
  for(const entry of this.objects.values())if(entry.item.visible)area.expandByObject(entry.group)
  if(area.isEmpty())return state
  const center=area.getCenter(new T.Vector3()),radius=area.getSize(new T.Vector3()).length()/2
  const dir=this.camera.position.clone().sub(this.controls.target).normalize()
  const a=this.host.clientWidth/Math.max(1,this.host.clientHeight)
  const distance=radius/Math.sin(Math.atan(Math.tan(radians(state.fov)/2)*Math.min(1,a)))*1.12
  const s:Camera={...state,position:vec(center.clone().addScaledVector(dir,distance)),target:vec(center),zoom:1}
  this.applyCamera(s)
  this.syncActive(s)
  return s
 }
 private pointerDown=(e:PointerEvent)=>{
  this.dragStart=[e.clientX,e.clientY]
  if(this.navigation==='fly'&&e.button===2){
   this.flightPointer={id:e.pointerId,x:e.clientX,y:e.clientY}
   this.canvas.setPointerCapture(e.pointerId)
   e.preventDefault()
  }
 }
 private pointerUp=(e:PointerEvent)=>{
  if(this.navigation==='fly'){
   if(this.flightPointer?.id===e.pointerId)this.endFlightLook()
   return
  }
  if(e.button!==0||this.editing||this.gizmo.axis||Math.hypot(e.clientX-this.dragStart[0],e.clientY-this.dragStart[1])>4)return
  const hit=this.pickAt(e.clientX,e.clientY)
  if(hit?.object.userData.sceneItem)this.onObjectPick?.(hit.object.userData.sceneItem)
  else if(hit){
   const {actor,bone}=hit.object.userData
   this.onPick?.(actor,bone==='torso'&&this.selected?.[0]===actor&&this.selected?.[1]==='root'?'root':bone)
  }
 }
 private doubleClick=(event:MouseEvent)=>{
  if(event.button!==0||this.navigation==='fly'||this.editing)return
  const hit=this.pickAt(event.clientX,event.clientY)
  if(hit?.object.userData.bone==='torso'){event.preventDefault();this.onPickTorso?.(hit.object.userData.actor)}
 }
 private pickAt(x:number,y:number){
  const bounds=this.canvas.getBoundingClientRect()
  if(!bounds.width||!bounds.height)return
  const ray=new T.Raycaster()
  this.syncGizmoCamera()
  ray.setFromCamera(new T.Vector2((x-bounds.left)/bounds.width*2-1,1-(y-bounds.top)/bounds.height*2),this.gizmo.camera)
  const models=[...this.avatars.values()].filter(a=>a.actor.visible).map(a=>a.group)
  for(const entry of this.objects.values())if(entry.item.visible)models.push(entry.group)
  return ray.intersectObjects(models,true).find(intersection=>(intersection.object.userData.actor||intersection.object.userData.sceneItem)&&visibleHit(intersection))
 }
 private createAvatar(a:Actor){
  const group=new T.Group(),skin=new SkinObject(),torso=new T.Group(),rootJoint=new T.Group()
  skin.modelType=a.model==='slim'?'slim':'default'
  fitSkinSurfaces(skin)
  group.add(rootJoint)
  rootJoint.add(skin)
  skin.position.y=24
  rootJoint.scale.setScalar(1/16)
  skin.add(torso)
  torso.position.y=-10
  skin.updateMatrixWorld(true)
  for(const part of [skin.head,skin.body,skin.leftArm,skin.rightArm])torso.attach(part)
  const joints={root:rootJoint,torso,head:skin.head,armL:skin.leftArm,armR:skin.rightArm,legL:skin.leftLeg,legR:skin.rightLeg}
  for(const [bone,part] of Object.entries(joints)){
   if(bone==='root'||bone==='torso')continue
   part.traverse(o=>{if((o as T.Mesh).isMesh)o.userData={actor:a.id,bone}})
  }
  skin.body.traverse(o=>{if((o as T.Mesh).isMesh)o.userData={actor:a.id,bone:'torso'}})
  skin.map=this.fallback
  skin.traverse(obj=>{if((obj as T.Mesh).isMesh&&obj.visible){obj.castShadow=true;obj.receiveShadow=true}})
  this.addSkinLighting(skin)
  this.scene.add(group)
  const avatar:Avatar={group,skin,joints,assetKey:'',armorKey:'',relief:[],actor:a,accessories:[],armor:[]}
  this.refreshRelief(avatar)
  this.avatars.set(a.id,avatar)
  return avatar
 }
 private refreshRelief(avatar:Avatar){
  for(const mesh of avatar.relief){
   mesh.removeFromParent()
   mesh.geometry.dispose()
   mesh.material.dispose()
  }
  avatar.relief=makeSkinRelief(avatar.skin)
  for(const mesh of avatar.relief){
   mesh.material.onBeforeCompile=centroidAtlas
   mesh.visible=avatar.actor.overlay
  }
  this.frameChanged=true
 }
 private release(source?:string){
  if(!source)return
  const res=this.maps.get(source)
  if(!res||--res.count>0)return
  this.maps.delete(source)
  void res.map.then(map=>map.dispose()).catch(()=>{})
 }
 private setSkin(avatar:Avatar,next?:string){
  this.release(avatar.source)
  avatar.source=next
  if(avatar.skin.map!==this.fallback){avatar.skin.map=this.fallback;this.refreshRelief(avatar)}
  if(!next)return
  let resource=this.maps.get(next)
  if(!resource){
   resource={count:0,map:decodeSkin(next).then(({canvas})=>texture(canvas))}
   this.maps.set(next,resource)
  }
  resource.count++
  void resource.map.then(map=>{
   if(avatar.source===next&&this.avatars.get(avatar.actor.id)===avatar){avatar.skin.map=map;this.refreshRelief(avatar);this.shadowsDirty=true}
  }).catch(error=>this.onError?.(error))
 }
 setActors(actors:Actor[]){
  const ids=new Set(actors.map(a=>a.id))
  for(const [id,avatar] of this.avatars){
   if(ids.has(id))continue
   if(this.gizmo.object&&(this.gizmo.object===avatar.group||Object.values(avatar.joints).includes(this.gizmo.object)))this.gizmo.detach()
   this.release(avatar.source)
   avatar.armor.forEach(disposeArmor)
   if(avatar.elytra){avatar.elytra.removeFromParent();dispose(avatar.elytra,true)}
   for(const node of avatar.accessories){node.removeFromParent();dispose(node,true)}
   this.scene.remove(avatar.group);dispose(avatar.group)
   this.avatars.delete(id)
  }
  for(const a of actors){
   const existing=this.avatars.get(a.id)
   if(existing?.actor===a)continue
   const v=existing??this.createAvatar(a)
   v.actor=a
   if(!this.editing||this.gizmo.object!==v.group){
    v.group.position.set(...a.position);v.group.rotation.set(...a.rotation.map(radians) as Vec)
    v.group.scale.set(...a.proportions.map(n=>n*a.scale) as Vec)
   }
   v.group.visible=a.visible
   const model=a.model==='slim'?'slim':'default'
   if(v.skin.modelType!==model){
    v.skin.modelType=model
    fitSkinSurfaces(v.skin,true)
    this.refreshRelief(v)
   }
   for(const mesh of v.relief)mesh.visible=a.overlay
   v.skin.traverse(obj=>{if((obj as T.Mesh).isMesh)obj.castShadow=obj.visible&&a.shadow&&!obj.userData.skinRelief})
   if(v.source!==a.skin)this.setSkin(v,a.skin)
   this.rotate(v,a.pose)
   this.setArmor(v,a)
   this.setElytra(v,a)
   const assetKey=JSON.stringify(a.attachments)
   if(v.assetKey!==assetKey){
    const request=Symbol()
    v.assetLoad=request
    for(const node of v.accessories){node.removeFromParent();dispose(node,true)}
    v.accessories=[]
    for(const asset of a.attachments.filter(asset=>asset.visible)){
     const bone=asset.bone==='handL'?'armL':asset.bone==='handR'?'armR':asset.bone
     const parent=v.joints[bone]
     if(!parent)continue
     const task=vanillaItem(asset.kind,asset.data).then(item=>{
      if(v.assetLoad!==request||this.avatars.get(a.id)!==v){dispose(item,true);return}
      item.position.set(...asset.position.map(n=>n*16) as Vec)
      if(asset.bone==='handL'||asset.bone==='handR'){
       item.position.x+=bone==='armR'?-.8:.8
       item.position.y-=8.45
      }else if(bone==='head'){item.position.y+=4;item.position.z+=4}
      else if(bone==='torso'){item.position.y+=4;item.position.z+=2.4}
      else if(bone.startsWith('arm')||bone.startsWith('leg'))item.position.y-=4
      item.rotation.x+=radians(asset.rotation[0]);item.rotation.y+=radians(asset.rotation[1]);item.rotation.z+=radians(asset.rotation[2])
      item.scale.setScalar(asset.scale)
      item.traverse(o=>{
       const mesh=o as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
       if(!mesh.isMesh)return
       o.userData={actor:a.id,bone};o.castShadow=a.shadow;o.receiveShadow=true
       itemAppearance(mesh,asset)
      })
      parent.add(item);v.accessories.push(item);this.shadowsDirty=true;this.frameChanged=true
     }).catch(error=>{if(v.assetLoad===request&&this.avatars.get(a.id)===v)this.onError?.(error)})
      .finally(()=>this.pendingAssets.delete(task))
     this.pendingAssets.add(task)
    }
    v.assetKey=assetKey
   }
  }
  this.shadowsDirty=true
  this.frameChanged=true
 }
 setSceneItems(items:SceneItem[]){
  const ids=new Set(items.map(item=>item.id))
  for(const [id,entry] of this.objects){
   if(ids.has(id))continue
   if(this.gizmo.object===entry.group)this.gizmo.detach()
   entry.group.removeFromParent();dispose(entry.group,true)
   this.objects.delete(id)
  }
  for(const item of items){
   let entry=this.objects.get(item.id)
   if(entry?.item===item)continue
   const reload=!entry||entry.item.kind!==item.kind||entry.item.data!==item.data
   if(!entry){entry={group:new T.Group(),item};this.objects.set(item.id,entry);this.scene.add(entry.group)}
   entry.item=item
   if(!this.editing||this.gizmo.object!==entry.group){
    entry.group.position.set(...item.position)
    entry.group.rotation.set(...item.rotation.map(radians) as Vec)
    entry.group.scale.set(...(item.stretch??[1,1,1]).map(n=>n*item.scale) as Vec)
   }
   entry.group.visible=item.visible
   const paint=(model:T.Group,style:SceneItem)=>model.traverse(node=>{
    const mesh=node as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    if(!mesh.isMesh)return
    mesh.userData={sceneItem:style.id}
    mesh.castShadow=mesh.receiveShadow=true
    itemAppearance(mesh,style)
   })
   if(entry.model&&!reload)paint(entry.model,item)
   if(reload){
    const record=entry,request=Symbol()
    if(record.model){record.model.removeFromParent();dispose(record.model,true);record.model=undefined}
    record.loading=request
    const task=vanillaItem(item.kind,item.data).then(model=>{
     if(this.objects.get(item.id)!==record||record.loading!==request){dispose(model,true);return}
     const holder=new T.Group()
     const center=new T.Box3().setFromObject(model).getCenter(new T.Vector3())
     model.position.sub(center)
     holder.scale.setScalar(1/16);holder.add(model)
     paint(holder,record.item)
     record.group.add(holder);record.model=holder;this.shadowsDirty=true;this.frameChanged=true
    }).catch(error=>{if(this.objects.get(item.id)===record&&record.loading===request)this.onError?.(error)})
     .finally(()=>this.pendingAssets.delete(task))
    this.pendingAssets.add(task)
   }
  }
  this.shadowsDirty=true;this.frameChanged=true
 }
 private setArmor(v:Avatar,a:Actor){
  const key=JSON.stringify([a.model,a.armor,a.enchantArmor,a.elytra])
  if(v.armorKey===key){
   for(const set of v.armor)set.glintIntensity.value=T.MathUtils.clamp((a.enchantStrength??defaultEnchantStrength)/100,0,1)
   return
  }
  v.armorKey=key
  const request=Symbol()
  v.armorLoad=request
  v.armor.forEach(disposeArmor);v.armor=[]
  for(const slot of armorSlots){
   const material=a.armor?.[slot]
   if(!material||slot==='chest'&&a.elytra)continue
   const task=makeVanillaArmor(v.skin,slot,material,a.enchantArmor,this.portraitTrim).then(set=>{
    if(v.armorLoad!==request||this.avatars.get(a.id)!==v){disposeArmor(set);return}
    set.glintIntensity.value=T.MathUtils.clamp((v.actor.enchantStrength??defaultEnchantStrength)/100,0,1)
    for(const {mesh,parent} of set.meshes){mesh.castShadow=a.shadow;this.addSkinLighting(mesh);parent?.add(mesh)}
    v.armor.push(set);this.shadowsDirty=true;this.frameChanged=true
   }).catch(error=>{if(v.armorLoad===request&&this.avatars.get(a.id)===v)this.onError?.(error)})
    .finally(()=>this.pendingAssets.delete(task))
   this.pendingAssets.add(task)
  }
 }
 private setElytra(v:Avatar,a:Actor){
  const mode=a.elytra
  if(v.elytraMode===mode)return
  v.elytraMode=mode
  const request=Symbol()
  v.elytraLoad=request
  if(v.elytra){v.elytra.removeFromParent();dispose(v.elytra,true);v.elytra=undefined}
  if(!mode)return
  const task=makeVanillaElytra(mode==='spread').then(wings=>{
   if(v.elytraLoad!==request||this.avatars.get(a.id)!==v){dispose(wings,true);return}
   wings.traverse(node=>{if((node as T.Mesh).isMesh){node.userData={actor:a.id,bone:'torso'};node.castShadow=a.shadow}})
   this.addSkinLighting(wings)
   v.joints.torso?.add(wings)
   v.elytra=wings;this.shadowsDirty=true;this.frameChanged=true
  }).catch(error=>{if(v.elytraLoad===request&&this.avatars.get(a.id)===v)this.onError?.(error)})
   .finally(()=>this.pendingAssets.delete(task))
  this.pendingAssets.add(task)
 }
 private rotate(v:Avatar,pose:Pose){
  for(const [name,joint] of Object.entries(v.joints)){
   if(this.editing&&this.gizmo.object===joint)continue
   const value=pose[name as Bone]??zero
   joint.rotation.set(...value.map(radians) as Vec)
  }
 }
 previewBone(id:string,bone:Bone,value:Vec){
  const joint=this.avatars.get(id)?.joints[bone]
  if(!joint)return
  joint.rotation.set(...value.map(radians) as Vec)
  this.shadowsDirty=true;this.frameChanged=true
 }
 setLights(lights:Light[]){
  if(lights===this.lights)return
  this.lights=lights
  for(const node of [...this.lightGroup.children]){if(node instanceof T.Light)node.dispose()}
  this.lightGroup.clear()
  this.keyLights=[]
  for(const l of lights){
   const object=l.kind==='hemisphere'?new T.HemisphereLight(l.color,0x473745,l.power)
    :l.kind==='ambient'?new T.AmbientLight(l.color,l.power)
    :l.kind==='point'?new T.PointLight(l.color,l.power)
    :l.kind==='spot'?new T.SpotLight(l.color,l.power)
    :new T.DirectionalLight(l.color,l.power)
   object.position.set(...l.position)
   this.lightGroup.add(object)
   if(object instanceof T.DirectionalLight&&l.shadow){
    object.castShadow=true
    object.shadow.mapSize.set(1024,1024)
    object.shadow.bias=-.00015
    object.shadow.intensity=this.rimLook.selfShadow/100
    object.shadow.autoUpdate=false
    this.lightGroup.add(object.target)
    this.keyLights.push({light:object,offset:object.position.clone()})
   }
  }
  this.shadowsDirty=true
  this.frameChanged=true
 }
 setGrid(visible:boolean){this.grid.visible=visible;this.frameChanged=true}
 async capture(width:number,height:number,look:Look,supersampling:1|2=2){
  await Promise.all([...this.pendingAssets,...Array.from(this.maps.values(),resource=>resource.map.catch(()=>null))])
  const source=canvasAt(width,height), ctx=source.getContext('2d')!
  const camera=this.makeCamera(this.cameraState,width/height)
  const grid=this.grid.visible, gizmo=this.gizmo.getHelper().visible
  this.grid.visible=false;this.gizmo.getHelper().visible=false
  this.exporting=true
  try{
   const max=Math.min(this.renderer.capabilities.maxTextureSize,this.renderer.getContext().getParameter(this.renderer.getContext().MAX_RENDERBUFFER_SIZE),2048)
   const padding=supersampling===2?3:0
   const tile=Math.max(1,Math.floor(max/supersampling)-2*padding)
   this.renderer.setPixelRatio(1)
   this.applyRim(look,height*supersampling)
   ctx.imageSmoothingEnabled=supersampling>1
   ctx.imageSmoothingQuality='low'
   for(let y=0;y<height;y+=tile)for(let x=0;x<width;x+=tile){
    const w=Math.min(tile,width-x),h=Math.min(tile,height-y)
    const left=Math.max(0,x-padding),top=Math.max(0,y-padding)
    const right=Math.min(width,x+w+padding),bottom=Math.min(height,y+h+padding)
    const tileWidth=right-left,tileHeight=bottom-top
    this.renderer.setSize(tileWidth*supersampling,tileHeight*supersampling,false)
    camera.setViewOffset(width,height,left,top,tileWidth,tileHeight)
    this.draw(camera,this.cameraState.roll)
    ctx.save()
    ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
    ctx.drawImage(this.canvas,left,top,tileWidth,tileHeight)
    ctx.restore()
   }
  }finally{
   this.exporting=false;this.grid.visible=grid;this.gizmo.getHelper().visible=gizmo;this.resize()
  }
  return composite(source,look)
 }
 dispose(){
  cancelAnimationFrame(this.animation);this.observer.disconnect()
  window.removeEventListener('keydown',this.flyKeyDown);window.removeEventListener('keydown',this.navKeyDown);window.removeEventListener('keyup',this.flyKeyUp);window.removeEventListener('blur',this.clearFlight)
  this.host.removeEventListener('pointerdown',this.middleModifier,{capture:true})
  this.canvas.removeEventListener('dblclick',this.doubleClick)
  this.controls.dispose();this.gizmo.dispose();this.scene.remove(this.gizmo.getHelper())
  for(const avatar of this.avatars.values()){
   this.release(avatar.source)
   avatar.armor.forEach(disposeArmor)
   if(avatar.elytra){avatar.elytra.removeFromParent();dispose(avatar.elytra,true)}
  }
  for(const node of this.lightGroup.children)if(node instanceof T.Light)node.dispose()
  for(const {group} of this.objects.values()){group.removeFromParent();dispose(group,true)}
  this.objects.clear()
  dispose(this.scene);this.fallback.dispose();this.avatars.clear();this.renderer.dispose()
  this.canvas.remove()
 }
}

function canvasAt(w:number,h:number){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 if(!canvas.getContext('2d'))throw new Error('Das Bild passt nicht in den verfügbaren Canvas-Speicher.')
 return canvas
}
export function composite(source:HTMLCanvasElement,look:Look){
 const w=source.width,h=source.height,scale=h/1080
 const output=canvasAt(w,h),ctx=output.getContext('2d')!
 if(look.background==='color'){ctx.fillStyle=look.a;ctx.fillRect(0,0,w,h)}
 if(look.background==='gradient'){
  const gradient=ctx.createLinearGradient(0,0,w,h)
  gradient.addColorStop(0,look.a);gradient.addColorStop(1,look.b);ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
 }
 const hasStroke=look.edgeMode==='stroke'&&look.outline>0
 const contour=hasStroke?canvasAt(w,h):undefined
 if(contour){
  const mask=contour.getContext('2d')!,radius=look.outline*scale
  mask.drawImage(source,0,0)
  const rings=Math.max(1,Math.ceil(radius/7))
  for(let ring=1;ring<=rings;ring++){
   const r=radius*ring/rings,n=Math.max(12,Math.ceil(2*Math.PI*r/2.5))
   for(let i=0;i<n;i++){const angle=i/n*Math.PI*2;mask.drawImage(source,Math.cos(angle)*r,Math.sin(angle)*r)}
  }
  mask.globalCompositeOperation='source-in';mask.fillStyle=look.outlineColor;mask.fillRect(0,0,w,h)
 }
 if(look.shadow>0){
  const silhouette=canvasAt(w,h),mask=silhouette.getContext('2d')!
  mask.drawImage(contour??source,0,0)
  mask.globalCompositeOperation='source-in'
  mask.fillStyle='rgba(12,8,19,'+(look.shadow/100)+')';mask.fillRect(0,0,w,h)
  ctx.save()
  ctx.filter='blur('+(8*scale)+'px)'
  ctx.drawImage(silhouette,8*scale,14*scale)
  ctx.restore()
 }
 if(contour)ctx.drawImage(contour,0,0)
 ctx.drawImage(source,0,0)
 const bloomAmt=look.postProcessing?(look.bloom??24):0
 if(bloomAmt>0){
  const gw=Math.max(1,Math.round(w/4)),gh=Math.max(1,Math.round(h/4))
  const glow=canvasAt(gw,gh),gctx=glow.getContext('2d')!
  gctx.filter=`blur(${Math.max(2,10*scale)}px) brightness(1.3) contrast(1.2)`
  gctx.drawImage(source,0,0,gw,gh)
  const threshold=Math.max(0,Math.min(100,look.bloomThreshold??0))
  if(threshold>0){
   const image=gctx.getImageData(0,0,gw,gh),data=image.data
   const cut=threshold*2.55
   for(let i=0;i<data.length;i+=4){
    const luminance=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722
    data[i+3]=luminance<=cut?0:Math.round(data[i+3]*Math.min(1,(luminance-cut)/80))
   }
   gctx.putImageData(image,0,0)
  }
  ctx.save()
  ctx.globalCompositeOperation='screen'
  ctx.globalAlpha=Math.min(.7,bloomAmt/100*.55)
  ctx.drawImage(glow,0,0,w,h)
  ctx.restore()
 }
 return new Promise<Blob>((resolve,reject)=>output.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG konnte nicht erstellt werden. Prüfe die verfügbare Bildgröße.')),'image/png'))
}
