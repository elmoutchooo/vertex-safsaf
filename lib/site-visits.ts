import { env } from 'cloudflare:workers';
import { validVideoAppointment, VIDEO_VISIT_TIMES } from './video-visit';
import { cleanText } from './validation';
export const visitDb=()=>env.DB;
export async function visitProject(projectId:unknown,unitId:unknown){
 const p=Number(projectId),u=Number(unitId);
 if(u){return visitDb().prepare("SELECT p.id,p.name,p.location FROM projects p JOIN units u ON u.project_id=p.id WHERE u.id=? AND u.status!='SOLD' AND p.published=1 AND (?=0 OR p.id=?)").bind(u,p||0,p||0).first<{id:number;name:string;location:string}>();}
 return visitDb().prepare('SELECT id,name,location FROM projects WHERE id=? AND published=1').bind(p||0).first<{id:number;name:string;location:string}>();
}
export async function availableVisitTimes(projectId:number,date:string){
 const taken=await visitDb().prepare("SELECT time FROM site_visits WHERE project_id=? AND date=? AND status IN ('PENDING','CONFIRMED')").bind(projectId,date).all<{time:string}>();
 return VIDEO_VISIT_TIMES.filter(t=>!taken.results.some(r=>r.time===t));
}
export async function requestSiteVisit(body:Record<string,unknown>){
 const name=cleanText(body.name,100),phone=cleanText(body.phone,40),email=cleanText(body.email,200),date=cleanText(body.appointmentDate,10),time=cleanText(body.appointmentTime,5);
 if(name.length<2||phone.replace(/\D/g,'').length<7||! /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(email))return Response.json({code:'CONTACT_INVALID'},{status:400});
 if(!validVideoAppointment(date,time))return Response.json({code:'APPOINTMENT_INVALID'},{status:400});
 const project=await visitProject(body.projectId,body.unitId);if(!project)return Response.json({code:'PROJECT_INVALID'},{status:400});
 const id=crypto.randomUUID(),message=`[VISITE SUR PLACE / ON-SITE VISIT]\nDate souhaitée / Requested: ${date} · ${time} (heure du Maroc)\nEN ATTENTE DE VALIDATION\n${cleanText(body.message,2000)}`;
 try{
 const result=await visitDb().batch([
 visitDb().prepare("INSERT INTO site_visits (id,project_id,date,time,status,created_at) VALUES (?,?,?,?,'PENDING',?)").bind(id,project.id,date,time,new Date().toISOString()),
 visitDb().prepare('INSERT INTO leads (name,phone,email,message,project_id,unit_id) VALUES (?,?,?,?,?,?) RETURNING id').bind(name,phone,email,message,project.id,Number(body.unitId)||null),
 visitDb().prepare('UPDATE site_visits SET lead_id=last_insert_rowid() WHERE id=?').bind(id),
 ]);
 return Response.json({lead:{id:(result[1].results[0] as {id:number}).id},visitId:id},{status:201});
 }catch(error){
 if(String(error).includes('UNIQUE constraint failed: site_visits.project_id'))return Response.json({code:'SLOT_TAKEN',availableTimes:await availableVisitTimes(project.id,date)},{status:409});
 throw error;
 }
}
