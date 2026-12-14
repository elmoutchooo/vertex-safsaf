export function mediaRange(value:string,size:number): {offset:number;length:number} | "unsatisfiable" | null {
 const match=/^bytes=(\d*)-(\d*)$/.exec(value.trim());
 // Ignore malformed or unsupported multi-range headers and send a full 200.
 if(!match||(!match[1]&&!match[2]))return null;
 if(!size)return "unsatisfiable";
 if(!match[1]){const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix))return null;if(suffix===0)return "unsatisfiable";const length=Math.min(size,suffix);return {offset:size-length,length};}
 const start=Number(match[1]),end=match[2]?Number(match[2]):size-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<start)return null;
 if(start>=size)return "unsatisfiable";
 return {offset:start,length:Math.min(end,size-1)-start+1};
}
