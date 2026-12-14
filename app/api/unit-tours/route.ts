import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { projects, units, unitTourTemplates } from "@/db/schema";
import { duplexTourKey, encodeCustomizedRooms } from "@/lib/unit-tour-types";
import { requireAdminApi } from "@/lib/authz";
import { cleanText, positiveId, validateTourRooms } from "@/lib/validation";
export async function POST(request:Request) {
 try {
  await requireAdminApi(); const b=await request.json(); const db=getDb(); const projectId=positiveId(b.projectId);
  if(!projectId) return Response.json({error:"Choose a project"},{status:400});
  const [project]=await db.select().from(projects).where(eq(projects.id,projectId));
  if(!project)return Response.json({error:"Project not found"},{status:404});
  if(b.action==="assign") {
   const templateId=positiveId(b.templateId);
   const [template]=await db.select().from(unitTourTemplates).where(and(eq(unitTourTemplates.id,templateId),eq(unitTourTemplates.projectId,projectId)));
   const ids=Array.isArray(b.unitIds)?b.unitIds.map(positiveId).filter(Boolean):[];
   if(!template||!ids.length||ids.length>1000)return Response.json({error:"Choose a template and units"},{status:400});
   const chosen=await db.select().from(units).where(and(eq(units.projectId,projectId),inArray(units.id,ids)));
   if(chosen.length!==new Set(ids).size)return Response.json({error:"Un bien sélectionné est introuvable dans ce projet."},{status:400});
   if(template.templateKey && chosen.some(u=>{const key=duplexTourKey(project.slug,u.unitNumber);return key && key!==template.templateKey;}))return Response.json({error:"Le type de cette visite ne correspond pas au plan d’un bien sélectionné."},{status:400});
   await db.update(units).set({tourTemplateId:templateId}).where(and(eq(units.projectId,projectId),inArray(units.id,ids)));
   return Response.json({ok:true});
  }
  const name=cleanText(b.name,120);
  if(!name||!Array.isArray(b.rooms)||b.rooms.length>30)return Response.json({error:"Name and up to 30 rooms required"},{status:400});
  let rooms;
  try { rooms=validateTourRooms(b.rooms); } catch(error) { return Response.json({error:error instanceof Error?error.message:"Invalid rooms"},{status:400}); }
  const values={name,rooms:encodeCustomizedRooms(rooms)};
  if(b.id){const [saved]=await db.update(unitTourTemplates).set(values).where(and(eq(unitTourTemplates.id,positiveId(b.id)),eq(unitTourTemplates.projectId,projectId))).returning();if(!saved)return Response.json({error:"Template not found"},{status:404});return Response.json({template:saved});}
  const [saved]=await db.insert(unitTourTemplates).values({...values,projectId}).returning();return Response.json({template:saved});
 } catch(error){if(error instanceof Response)return error;return Response.json({error:"Unable to save the tour"},{status:400});}
}
