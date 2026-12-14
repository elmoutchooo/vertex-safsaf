// Bound bytes while reading, before decoding or parsing untrusted JSON.
export async function readBoundedJson(request: Request, maxBytes: number): Promise<unknown> {
 const tooLarge=()=>Response.json({error:"Request too large."},{status:413});
 if(Number(request.headers.get("content-length"))>maxBytes)throw tooLarge();
 if(!request.body)throw Response.json({error:"Invalid JSON."},{status:400});
 const reader=request.body.getReader(),chunks:Uint8Array[]=[];let length=0;
 try {
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>maxBytes){await reader.cancel().catch(()=>{});throw tooLarge();}chunks.push(value);}
 } finally {reader.releaseLock();}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{throw Response.json({error:"Invalid JSON."},{status:400});}
}
