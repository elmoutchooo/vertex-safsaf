export type KnowledgeSource={id:number;title:string;category:string;content:string;published?:boolean};
const STOP=new Set('avec avoir cette dans des est les pour quel quelle quels quelles sur une sont aux que qui comment quoi nous vous votre notre information informations about are can for from have the this what which with tell please ach bghit chi dyal fih hiya kayn kifach wach'.split(' '));
export const searchWords=(s:string)=>new Set(s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1&&!STOP.has(w)));
function chunks(text:string){const result:string[]=[];let start=0;while(start<text.length){let end=Math.min(start+1000,text.length);if(end<text.length){const stop=Math.max(text.lastIndexOf('\n',end),text.lastIndexOf('. ',end));if(stop>start+450)end=stop+1;}result.push(text.slice(start,end).trim());if(end===text.length)break;start=Math.max(start+1,end-120);}return result;}
/** Rank passages, not just the opening of a document. No unpublished source is eligible. */
export function findKnowledge(question:string,entries:KnowledgeSource[],projectNames:string[]=[]){
 const query=searchWords(question);const projectWords=searchWords(projectNames.join(' '));
 const specific=new Set([...query].filter(w=>!projectWords.has(w)));
 if(!specific.size)return [];
 return entries.filter(e=>e.published!==false).map(entry=>{
  const title=searchWords(entry.title);let best={text:'',score:0,matches:0};
  for(const text of chunks(entry.content)){const words=searchWords(text);let matches=0,score=0;for(const w of specific){if(words.has(w)){matches++;score+=3;}if(title.has(w))score+=1;}for(const w of query){if(projectWords.has(w)&&(words.has(w)||title.has(w)))score+=.5;}
   if(matches>0&&(score>best.score))best={text,score,matches};
  }return {entry,...best};
 }).filter(r=>r.matches>0).sort((a,b)=>b.score-a.score).slice(0,2);
}
