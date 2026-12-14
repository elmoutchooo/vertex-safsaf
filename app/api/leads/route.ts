import { reserveLeadRequest } from "@/lib/public-request-limit";
import { readBoundedJson } from "@/lib/bounded-json";
import { requestSiteVisit } from "@/lib/site-visits";
import { validVideoAppointment } from "@/lib/video-visit";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { leads, units, projects } from "@/db/schema";
import { requireAdminApi } from "@/lib/authz";
import { cleanText, isValidEmail, safeNumber } from "@/lib/validation";

export async function GET(){try{await requireAdminApi();const db=getDb();const rows=await db.select().from(leads).orderBy(desc(leads.createdAt)).limit(500);return Response.json({leads:rows});}catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to load leads"},{status:500});}}
export async function POST(request:Request){try{if(!await reserveLeadRequest(request))return Response.json({code:"RATE_LIMIT",error:"Too many requests. Please wait one minute."},{status:429,headers:{"Retry-After":"60"}});const body=await readBoundedJson(request,32000) as Record<string,unknown>;if(cleanText(body.contactWebsiteCheck,200))return Response.json({error:"Please reload the form and try again.",code:"FORM_CHECK"},{status:400});if(body.visitType==="ON_SITE")return await requestSiteVisit(body);const name=cleanText(body.name,100),phone=cleanText(body.phone,40),email=cleanText(body.email,200),message=cleanText(body.message,2000);if(name.length<2||phone.replace(/\D/g,"").length<7||!isValidEmail(email))return Response.json({code:"CONTACT_INVALID",error:"Enter a valid name, phone number and email."},{status:400});const db=getDb();let projectId=body.projectId?safeNumber(body.projectId):null;const unitId=body.unitId?safeNumber(body.unitId):null;let unitNumber="";let projectName="ALTARYS";
if(unitId){const [unit]=await db.select().from(units).where(eq(units.id,unitId)).limit(1);if(!unit||unit.status==="SOLD"||(projectId&&projectId!==unit.projectId))return Response.json({code:"UNIT_UNAVAILABLE",error:"This property is unavailable. Please select another."},{status:400});projectId=unit.projectId;unitNumber=unit.unitNumber;}
if(projectId){const [project]=await db.select().from(projects).where(eq(projects.id,projectId)).limit(1);if(!project)return Response.json({code:"PROJECT_INVALID",error:"Invalid project"},{status:400});projectName=project.name;}
let savedMessage=message;
if(body.visitType==="VIDEO") {
 if(!projectId || !validVideoAppointment(body.appointmentDate,body.appointmentTime))return Response.json({code:"APPOINTMENT_INVALID",error:"Choose a date from tomorrow within six months and a valid Morocco time."},{status:400});
 savedMessage=["[VISITE VIDÉO / VIDEO VISIT · WhatsApp]",`Date souhaitée / Requested: ${body.appointmentDate} · ${body.appointmentTime} (Africa/Casablanca — heure du Maroc)`,"EN ATTENTE DE CONFIRMATION / AWAITING CONFIRMATION",message].filter(Boolean).join("\n");
}
const [lead]=await db.insert(leads).values({name,phone,email:email||null,message:savedMessage,projectId,unitId}).returning();
const fr=body.lang==="fr";const text=[fr?"Bonjour ALTARYS, voici ma demande enregistrée.":"Hello ALTARYS, here is my saved enquiry.",`${fr?"Référence":"Reference"}: #${lead.id}`,`${fr?"Projet":"Project"}: ${projectName}`,unitNumber?`${fr?"Bien":"Unit"}: ${unitNumber}`:"",`${fr?"Nom":"Name"}: ${name}`,`${fr?"Téléphone":"Phone"}: ${phone}`,email?`Email: ${email}`:"",savedMessage].filter(Boolean).join("\n");
return Response.json({lead,whatsappUrl:`https://wa.me/212649226888?text=${encodeURIComponent(text)}`},{status:201});}catch(error){if(error instanceof Response)return error;console.error("Lead submission could not be saved");return Response.json({code:"SAVE_FAILED",error:"Unable to save request"},{status:500});}}
export async function PATCH(request:Request){try{await requireAdminApi();const body=await request.json() as Record<string,unknown>;const status=cleanText(body.status,20) as "NEW"|"CONTACTED"|"QUALIFIED"|"CLOSED";if(!["NEW","CONTACTED","QUALIFIED","CLOSED"].includes(status))return Response.json({error:"Invalid status"},{status:400});const db=getDb();const [lead]=await db.update(leads).set({status,updatedAt:new Date().toISOString()}).where(eq(leads.id,safeNumber(body.id))).returning();return Response.json({lead});}catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to update lead"},{status:400});}}
