import type {World} from './world-backdrop'
import type {Vec,ArmorMaterial} from './model'

type Scene=[name:string,pose:string,world:World|undefined,light:string,rim:string,camera:Vec,placement:[number,number,number],item:string,armor?:ArmorMaterial,title?:string,prop?:string,sceneColors?:[string,string]]
export const newCreators:Record<string,{key:string;colors:[string,string];scenes:Scene[]}>={
 Wemmbu:{key:'wemmbu',colors:['#532f82','#151229'],scenes:[
  ['Schlossallee','Sword Defense','Eisberge','#fff1d2','#81a6ff',[.7,1.42,3.8],[960,620,139],'Schild','diamond'],
  ['Lavafächer','Standing','Nether','#ffae43','#ff6042',[0,1.6,6],[960,852,69],'Netheritschwert'],
  ['Ausbruch','Sprinting','Diamantmine','#ffc381','#8baaff',[1.74,1.12,3.62],[1000,620,132],'Enderperle']
 ]},
 sharkilz:{key:'sharkilz',colors:['#9f261c','#1d0a19'],scenes:[
  ['Herzen aus Feuer','Power Stance','Nether','#ff8b57','#20eaff',[.21,1.3,3.6],[960,615,133],'Schwert','diamond'],
  ['Effektkarte','Holding Diamond','Diamantmine','#dff7ff','#08d8ff',[.8,1.73,3.22],[550,622,135],'Amethystscherbe','diamond','STÄRKE'],
  ['Gestrandet','Looking Into Distance','Skyblock','#ffefae','#7bfaff',[1.2,2.1,5.25],[744,642,108],'Angel']
 ]},
 Justerrorz:{key:'justerrorz',colors:['#6d28a3','#190d33'],scenes:[
  ['Schwerkraft-Glitch','Holding Diamond',undefined,'#e1fcff','#ff34e1',[.06,1.34,2.9],[960,645,147],'Enderperle','netherite',undefined,'Amethystblock',['#ffffff','#d9f3ff']],
  ['Im Visier','Sword Defense','Diamantmine','#69f6ff','#b34bff',[.73,1.02,3.6],[999,624,134],'Schild','netherite',undefined,'Obsidian'],
  ['Auf der Flucht','Running','End','#ffc2ef','#4ef6ef',[1.73,1.18,3.66],[881,630,129],'Totem',undefined,undefined,'Amethystscherbe']
 ]},
 flamefrags:{key:'flamefrags',colors:['#a52025','#25091e'],scenes:[
  ['Pfeilhagel','Sword Attack','Nether','#ff7b99','#a950ff',[.2,1.4,3.72],[960,612,139],'Netheritschwert','netherite'],
  ['Gegen die Armee','Sword Defense','Wald','#fbefb8','#d552ff',[-.7,1.1,5.6],[854,700,109],'Schild','diamond'],
  ['Konter','Jumping','Nether','#ffbe72','#ff2761',[1.28,.97,3.57],[985,616,134],'Totem','netherite']
 ]},
 creditmc:{key:'creditmc',colors:['#952c46','#160e20'],scenes:[
  ['Steckbriefe','Sword Attack','Diamantmine','#cbb0ff','#fb161c',[.58,1.02,3.84],[960,668,147],'Netheritschwert','netherite'],
  ['Kopfgeldjäger','Sword Overhead','Nether','#ffe3e8','#ff202c',[.13,1.27,3.8],[960,645,133],'Netheritschwert','netherite'],
  ['Der Jäger','Crossbow Aiming','End','#ffa779','#9553f8',[-1.42,1.3,3.6],[1040,599,134],'Armbrust']
 ]},
 Mugm_:{key:'mugm',colors:['#307a65','#11122a'],scenes:[
  ['Bliss im Gegenlicht','Sword Overhead','Nether','#9b5891','#ffad38',[.52,1.35,2.95],[927,712,123],'Netheritschwert','netherite'],
  ['Violette Festung','Final Boss','End','#d7baff','#fa204b',[.23,1.42,3.58],[960,620,139],'Netheritschwert','netherite',undefined,'Enderperle'],
  ['Rüstungsduell','Sword Defense','Diamantmine','#e8c8ff','#da387b',[-.7,1.18,3.89],[552,621,133],'Schwert','netherite']
 ]}
}
export const newShotId=(key:string,index:number)=>key+'-'+(index+1)
