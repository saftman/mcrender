import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector2, Vector3 } from 'three'
import type { BodyPart, SkinObject } from 'skinview3d/libs/model.js'

type SurfaceMesh = Mesh<BufferGeometry, MeshStandardMaterial>
const uvEpsilon = 1 / 65536

function bodyParts(skin: SkinObject): BodyPart[] {
 return [skin.head, skin.body, skin.rightArm, skin.leftArm, skin.rightLeg, skin.leftLeg]
}

function insetFaces(uv: BufferAttribute) {
 const inset = uv.clone()
 // Each SkinObject cube has four independent UV vertices per face.
 for (let first = 0; first < uv.count; first += 4) {
  let u = 0, v = 0
  for (let i = first; i < first + 4; i++) {
   u += uv.getX(i) / 4
   v += uv.getY(i) / 4
  }
  for (let i = first; i < first + 4; i++) {
   const x = uv.getX(i), y = uv.getY(i)
   inset.setXY(i, x + Math.sign(u - x) * uvEpsilon, y + Math.sign(v - y) * uvEpsilon)
  }
 }
 return inset
}

export function fitSkinSurfaces(skin: SkinObject, refreshArmsOnly = false) {
 const parts = refreshArmsOnly ? [skin.rightArm, skin.leftArm] : bodyParts(skin)
 for (const part of parts) {
  const base = part.innerLayer as SurfaceMesh
  const overlay = part.outerLayer as SurfaceMesh
  const uv = base.geometry.getAttribute('uv') as BufferAttribute
  uv.copy(insetFaces(uv))
  uv.needsUpdate = true
  base.material.polygonOffset = false
  base.material.alphaTest = .025
  overlay.visible = false
 }
}

const atlasPixels = new WeakMap<HTMLCanvasElement, ImageData>()
const minAlpha = 8
type Point = [number, number]
type Quad = [Point, Point, Point, Point]

function coordinates(mesh: SurfaceMesh, face: number) {
 const position = mesh.geometry.getAttribute('position')
 const first = new Vector3().fromBufferAttribute(position, face).multiply(mesh.scale).add(mesh.position)
 const across = new Vector3().fromBufferAttribute(position, face + 1).multiply(mesh.scale).add(mesh.position).sub(first)
 const down = new Vector3().fromBufferAttribute(position, face + 2).multiply(mesh.scale).add(mesh.position).sub(first)
 return (x: number, y: number) => first.clone().addScaledVector(across, x).addScaledVector(down, y)
}

function reliefGeometry(base: SurfaceMesh, shell: SurfaceMesh, image: ImageData) {
 const textureUV = shell.geometry.getAttribute('uv')
 const vertices: number[] = [], uvs: number[] = []
 let translucent = false
 for (let face = 0; face < textureUV.count; face += 4) {
  const first = new Vector2(textureUV.getX(face), textureUV.getY(face))
  const across = new Vector2(textureUV.getX(face + 1), textureUV.getY(face + 1)).sub(first)
  const down = new Vector2(textureUV.getX(face + 2), textureUV.getY(face + 2)).sub(first)
  const resolution = image.width
  const w = Math.round(across.length() * resolution), h = Math.round(down.length() * resolution)
  if (!w || !h) continue
  const basePoint = coordinates(base, face), shellPoint = coordinates(shell, face)
  const uvAt = (x: number, y: number) => first.clone().addScaledVector(across, x / w).addScaledVector(down, y / h)
  const visible = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
   const u=first.x+across.x*(x+.5)/w+down.x*(y+.5)/h
   const v=first.y+across.y*(x+.5)/w+down.y*(y+.5)/h
   const alpha = image.data[(Math.floor((1 - v) * resolution) * resolution + Math.floor(u * resolution)) * 4 + 3]
   if (!(alpha >= minAlpha)) continue
   visible[y * w + x] = 1
   if (alpha < 255) translucent = true
  }
  const filled = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && visible[y * w + x] !== 0
  function quad(points: Quad, sample: Quad, levels: [number, number, number, number]) {
   const positions = points.map(([x, y], i) => basePoint(x / w, y / h).lerp(shellPoint(x / w, y / h), levels[i]))
   const tex = sample.map(([x, y]) => uvAt(x, y))
   for (const i of [0, 1, 3, 1, 2, 3]) {
    vertices.push(...positions[i].toArray())
    uvs.push(...tex[i].toArray())
   }
  }
  const height = .64
  const used = new Uint8Array(w * h)
  // Merge rectangles of occupied texels. Their original pixels still come from the atlas.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
   const free = (a: number, b: number) => filled(a, b) && !used[b * w + a]
   if (!free(x, y)) continue
   let right = x + 1, bottom = y + 1
   while (free(right, y)) right++
   while (bottom < h) {
    let col = x
    while (col < right && free(col, bottom)) col++
    if (col < right) break
    bottom++
   }
   for (let row = y; row < bottom; row++) used.fill(1, row * w + x, row * w + right)
   const points: Quad = [[x, y], [x, bottom], [right, bottom], [right, y]]
   const e = .001
   quad(points, [[x + e, y + e], [x + e, bottom - e], [right - e, bottom - e], [right - e, y + e]], [height, height, height, height])
  }
  // Close relief only along the visible texel boundaries.
  function wall(a: Point, b: Point, sa: Point, sb: Point) {
   quad([b, a, a, b], [sb, sa, sa, sb], [height, height, -.01, -.01])
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
   if (!filled(x, y)) continue
   const center: Point = [x + .5, y + .5]
   if (!filled(x - 1, y)) wall([x, y], [x, y + 1], center, center)
   if (!filled(x, y + 1)) wall([x, y + 1], [x + 1, y + 1], center, center)
   if (!filled(x + 1, y)) wall([x + 1, y + 1], [x + 1, y], center, center)
   if (!filled(x, y - 1)) wall([x + 1, y], [x, y], center, center)
  }
 }
 if (!vertices.length) return undefined
 const geometry = new BufferGeometry()
 geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
 geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
 geometry.computeVertexNormals()
 return { geometry, translucent }
}

export function makeSkinRelief(skin: SkinObject) {
 const map = skin.map
 const canvas = map?.image
 if (!map || !(canvas instanceof HTMLCanvasElement)) return []
 let pixels = atlasPixels.get(canvas)
 if (!pixels) {
  const context = canvas.getContext('2d')
  if (!context) return []
  pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  atlasPixels.set(canvas, pixels)
 }
 const meshes: SurfaceMesh[] = []
 for (const part of bodyParts(skin)) {
  const base = part.innerLayer as SurfaceMesh, shell = part.outerLayer as SurfaceMesh
  const layer = reliefGeometry(base, shell, pixels)
  if (!layer) continue
  const material = new MeshStandardMaterial({ map, roughness: .8, alphaTest: minAlpha / 255, transparent: layer.translucent })
  const mesh = new Mesh(layer.geometry, material)
  mesh.receiveShadow = true
  mesh.userData = { ...base.userData, skinRelief: true }
  base.parent?.add(mesh)
  meshes.push(mesh)
 }
 return meshes
}
