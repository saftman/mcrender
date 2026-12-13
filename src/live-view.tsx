import {Matrix4,Vector3} from 'three'
import type {Camera,Vec} from './model'
import type {Language} from './preferences'
import './live-view.css'

const views=[
 {id:'front',axis:[0,0,1] as Vec},
 {id:'side',axis:[1,0,0] as Vec},
 // A slight southern offset keeps the horizontal axis stable at the pole.
 {id:'top',axis:[0,1,.0001] as Vec},
] as const
type View=typeof views[number]['id']
const labels:Record<Language,Record<View|'group',string>>={
 de:{group:'Ansichtsorientierung',front:'Frontal',side:'Seite',top:'Oben'},
 en:{group:'View orientation',front:'Front',side:'Side',top:'Top'},
}

const axes=[
 {label:'X',color:'#ff9caa',axis:[1,0,0] as Vec},
 {label:'Y',color:'#9cddab',axis:[0,1,0] as Vec},
 {label:'Z',color:'#8bcaff',axis:[0,0,1] as Vec},
]

export function cameraForView(camera:Camera,view:View):Camera{
 const target=new Vector3(...camera.target)
 const distance=new Vector3(...camera.position).distanceTo(target)
 const axis=new Vector3(...views.find(entry=>entry.id===view)!.axis).normalize()
 const position=axis.multiplyScalar(Number.isFinite(distance)&&distance>.001?distance:5).add(target)
 return {...camera,position:position.toArray(),target:[...camera.target],roll:0}
}

function axisOrientation(camera:Camera){
 const basis=new Matrix4().lookAt(new Vector3(...camera.position),new Vector3(...camera.target),new Vector3(0,1,0))
 basis.multiply(new Matrix4().makeRotationZ(camera.roll*Math.PI/180)).invert()
 return axes.map(axis=>({...axis,direction:new Vector3(...axis.axis).transformDirection(basis)}))
  .sort((a,b)=>a.direction.z-b.direction.z)
}

export function LiveViewOrientation({camera,onSelect,disabled=false,language='de'}:{
 camera:Camera
 onSelect:(camera:Camera,name:string)=>void
 disabled?:boolean
 language?:Language
}){
 const eye=new Vector3(...camera.position).sub(new Vector3(...camera.target)).normalize()
 const copy=labels[language]
 return <div className="live-view-orientation" role="group" aria-label={copy.group}
  onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
  <svg aria-hidden="true" focusable="false" width="52" height="52" viewBox="0 0 56 56">
   <circle cx="28" cy="28" r="2" fill="#dbe4fa"/>
   {axisOrientation(camera).map(({label,color,direction:{x,y,z}})=>{
    const cx=28+x*19,cy=28-y*19
    return <g key={label} opacity={z<-.15?.61:1}>
     <line x1="28" y1="28" x2={cx} y2={cy} stroke={color} strokeWidth="1.5" strokeDasharray={z<-.15?'2 2':undefined}/>
     <circle cx={cx} cy={cy} r="6.6" fill="#171c26" stroke={color} strokeWidth="1.15"/>
     <text x={cx} y={cy} fill={color} textAnchor="middle" dominantBaseline="central">{label}</text>
    </g>
   })}
  </svg>
  <div className="live-view-views">
   {views.map(({id,axis})=>{
    const selected=Math.abs(camera.roll)<.5&&eye.dot(new Vector3(...axis).normalize())>.999
    return <button key={id} type="button" aria-pressed={selected} disabled={disabled}
     onClick={()=>onSelect(cameraForView(camera,id),copy[id])}>{copy[id]}</button>
   })}
  </div>
 </div>
}
