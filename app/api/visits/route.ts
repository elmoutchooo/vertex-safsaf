import { availableVisitTimes, visitProject } from '@/lib/site-visits';
import { validVideoAppointment,VIDEO_VISIT_TIMES } from '@/lib/video-visit';
export async function GET(request:Request){try{
 const p=new URL(request.url).searchParams,date=p.get('date')||'';
 if(!validVideoAppointment(date,VIDEO_VISIT_TIMES[0]))return Response.json({error:'Date invalide.'},{status:400});
 const project=await visitProject(p.get('projectId'),p.get('unitId'));if(!project)return Response.json({error:'Projet indisponible.'},{status:404});
 return Response.json({times:await availableVisitTimes(project.id,date)},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'Disponibilités indisponibles.'},{status:503});}}
