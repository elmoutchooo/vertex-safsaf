import { env } from "cloudflare:workers";
import { requireAdminApi } from "@/lib/authz";
import { mediaRange } from "@/lib/media-range";
type BucketMetadata={httpEtag:string;size:number;uploaded?:Date;writeHttpMetadata:(headers:Headers)=>void};
type BucketObject=BucketMetadata&{body:ReadableStream};
type Bucket={head:(key:string)=>Promise<BucketMetadata|null>;get:(key:string,options?:{range:{offset:number;length:number}})=>Promise<BucketObject|null>;delete:(key:string)=>Promise<void>};
function bucket(){return (env as unknown as {BUCKET:Bucket}).BUCKET;}
export async function GET(request:Request,{params}:{params:Promise<{key:string[]}>}) {
 try {
 const {key}=await params,name=key.join("/"),store=bucket(),requested=request.headers.get("range");
 let range:{offset:number;length:number}|undefined;
 if(requested){
  const meta=await store.head(name);if(!meta)return new Response("Not found",{status:404});
  const ifRange=request.headers.get("if-range");
  const matches=!ifRange||ifRange===meta.httpEtag||Boolean(meta.uploaded&&Number.isFinite(Date.parse(ifRange))&&Math.floor(meta.uploaded.getTime()/1000)<=Math.floor(Date.parse(ifRange)/1000));
  const parsed=matches?mediaRange(requested,meta.size):null;
  if(parsed==="unsatisfiable")return new Response(null,{status:416,headers:{"Content-Range":`bytes */${meta.size}`,"Accept-Ranges":"bytes"}});
  if(parsed)range=parsed;
 }
 const object=await store.get(name,range?{range}:undefined);if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);headers.set("etag",object.httpEtag);headers.set("accept-ranges","bytes");headers.set("cache-control","public, max-age=31536000, immutable");
 if(range){headers.set("content-range",`bytes ${range.offset}-${range.offset+range.length-1}/${object.size}`);headers.set("content-length",String(range.length));return new Response(object.body,{status:206,headers});}
 headers.set("content-length",String(object.size));return new Response(object.body,{headers});
 }catch{return new Response("Media temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store"}});}
}
export async function DELETE(_:Request,{params}:{params:Promise<{key:string[]}>}){try{await requireAdminApi();const {key}=await params;await bucket().delete(key.join("/"));return Response.json({ok:true});}catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to delete file"},{status:400});}}
