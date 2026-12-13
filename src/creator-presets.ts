import {creatorDesign, creators} from './creator-layout'
import type {Design} from './thumbnail-editor'

type Preset={creator:string;name:string;create:()=>Design}

export const creatorPresets:Preset[]=[
 ...(['ring','quiz','compare'] as const).map(mode=>({
  creator:'BastiGHG',name:creators[mode],create:()=>creatorDesign(mode)
 }))
]
