import type {Lang} from './i18n';
const spaces=[
 {key:'facade-v2',fr:'La façade',en:'The facade'},
 {key:'allee',fr:'Les allées paysagères',en:'Garden paths'},
 {key:'jeux',fr:'L’espace enfants',en:'Children’s playground'},
 {key:'pavillon',fr:'Autour du pavillon',en:'Around the pavilion'},
 {key:'piscine',fr:'La piscine',en:'The pool'},
 {key:'promenade',fr:'La promenade',en:'Poolside walk'},
 {key:'terrasse',fr:'La terrasse piscine',en:'Pool terrace'},
];
export function mirayaExterior(lang:Lang){
 const fr=lang==='fr';
 return {project:{name:'Altarys Palm Resort',slug:'miraya'},tour:{name:fr?'Promenade extérieure':'Outdoor tour'},scenes:spaces.map((s,index)=>({
  id:index+1,name:fr?s.fr:s.en,panoramaUrl:`/miraya/exterior/${s.key}.webp`,initialYaw:0,initialPitch:0,initialFov:100,
  hotspots:[...(index>0?[{id:index*2,targetSceneId:index,label:fr?spaces[index-1].fr:spaces[index-1].en,yaw:335,pitch:-14,kind:'NAVIGATION'}]:[]),...(index<spaces.length-1?[{id:index*2+1,targetSceneId:index+2,label:fr?spaces[index+1].fr:spaces[index+1].en,yaw:25,pitch:-14,kind:'NAVIGATION'}]:[])]
 }))};
}
