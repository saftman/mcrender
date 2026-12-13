import {makeActor,type Actor} from './model'
import type {CachedSkin} from './store'

export type Roster=Partial<Record<number,CachedSkin>>

export function validRoster(roster:unknown):roster is Roster {
 return Boolean(roster&&typeof roster==='object'&&!Array.isArray(roster)&&Object.entries(roster).every(([slot,skin])=>
  /^[0-4]$/.test(slot)&&skin&&typeof skin.name==='string'&&/^[a-zA-Z0-9_]{3,16}$/.test(skin.name)&&
  ['classic','slim'].includes(skin.model)&&typeof skin.data==='string'&&skin.data.startsWith('data:image/png;base64,')
 ))
}

export function withThumbnailPlayers(actors:Actor[],roster:Roster){
 const result=[...actors]
 for(const [key,skin] of Object.entries(roster)){
  if(!skin)continue
  const i=Number(key)
  while(result.length<=i)result.push(makeActor('Figur '+(result.length+1),[(result.length-i/2)*1.25,0,0]))
  result[i]={...result[i],name:skin.name,model:skin.model,skin:skin.data}
 }
 return result
}
