import { requireAdminApi } from "@/lib/authz";
import { connection, database, GMAIL_SENDER, hash, json, sameOrigin, unseal, type GmailConfig } from "@/lib/gmail-connection";
import { appointmentCalendar } from "@/lib/appointment-calendar";
import { appointmentEmail } from "@/lib/appointment-email";
import type { AppointmentDetails } from "@/lib/appointment-document";

const emailValid=(s:string)=>s.length<=254&&/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(s);
export async function GET(request:Request){
  try{await requireAdminApi();const id=Number(new URL(request.url).searchParams.get('leadId'));if(!Number.isInteger(id)||id<1)return json({error:'Demande invalide.'},400);
    const result=await database().prepare('SELECT id, recipient, details, status, sent_at, created_at FROM appointment_deliveries WHERE lead_id = ? ORDER BY created_at DESC LIMIT 5').bind(id).all();
    return json({deliveries:result.results});
  }catch(e){return e instanceof Response?e:json({error:'Historique indisponible.'},503);}
}
export async function POST(request:Request){
  let deliveryId='',claimed=false,sending=false;
  try{
    await requireAdminApi();sameOrigin(request);
    let body;try{const raw=await request.text();if(raw.length>8000)return json({error:'Demande trop volumineuse.'},400);body=JSON.parse(raw);}catch{return json({error:'Demande invalide.'},400);}
    const leadId=Number(body.leadId);let recipient=typeof body.recipient==='string'?body.recipient.trim():'';
    if(!Number.isInteger(leadId)||leadId<1||body.confirmed!==true||(!body.onSite&&!emailValid(recipient)))return json({error:'Vérifiez l’adresse e-mail et confirmez le créneau convenu avec le client.'},400);
    const row=await database().prepare('SELECT l.name, l.email, l.phone, l.message, p.location, p.name AS project, u.unit_number, u.type, u.surface, u.floor FROM leads l LEFT JOIN projects p ON p.id=l.project_id LEFT JOIN units u ON u.id=l.unit_id AND u.project_id=l.project_id WHERE l.id=?').bind(leadId).first<{name:string;email:string|null;phone:string|null;location:string|null;message:string;project:string|null;unit_number:string|null;type:string|null;surface:number|null;floor:string|null}>();
    if(!row||!(body.onSite?row.message.startsWith('[VISITE SUR PLACE'):row.message.startsWith('[VISITE VIDÉO')))return json({error:'Demande de visite introuvable.'},404);
    let booking:{date:string;time:string;status:string}|null=null;
    if(body.onSite){booking=await database().prepare('SELECT date,time,status FROM site_visits WHERE lead_id=?').bind(leadId).first();if(!booking||!['PENDING','CONFIRMED'].includes(booking.status))return json({error:'Cette demande de visite est indisponible ou refusée.'},409);recipient=row.email||'';if(!emailValid(recipient))return json({error:'Adresse e-mail du client invalide.'},400);}
    const d:AppointmentDetails={leadId,name:row.name.slice(0,120),recipient,project:(row.project||'ALTARYS GROUP').slice(0,160),unit:row.unit_number?`${row.unit_number} · ${row.type||'Bien'} · ${row.surface||''} m² · Étage ${row.floor||'à préciser'}`:'',date:typeof body.date==='string'?body.date:'',time:typeof body.time==='string'?body.time:'',duration:Number(body.duration),phone:typeof body.phone==='string'?body.phone.replace(/[\s().-]/g,''):'',reminder:body.reminder===true};
    if(booking){d.date=booking.date;d.time=booking.time;d.duration=30;d.phone='+212649226888';d.reminder=true;d.visitType='ON_SITE';d.location=row.location||row.project||'Projet ALTARYS';}
    d.clientPhone=row.phone?.trim()||'';
    try{appointmentCalendar(d);}catch(e){return json({error:e instanceof Error?e.message:'Créneau invalide.'},400);}
    const conn=await connection();if(!conn?.refresh_token||conn.email!==GMAIL_SENDER)return json({error:'Connectez Google Workspace dans Settings avant l’envoi.'},409);
    if(booking){const accepted=await database().prepare("UPDATE site_visits SET status='CONFIRMED' WHERE lead_id=? AND status IN ('PENDING','CONFIRMED') RETURNING id").bind(leadId).first();if(!accepted)return json({error:'La demande a été refusée entre-temps. Rechargez la page.'},409);}
    // Preserve existing delivery identities so this presentation fix cannot resend confirmations.
    const {clientPhone: _clientPhone, ...deliveryIdentity}=d;
    deliveryId=await hash(JSON.stringify(deliveryIdentity));
    const details=JSON.stringify(d),now=new Date().toISOString();
    const acquired=await database().prepare("INSERT INTO appointment_deliveries (id,lead_id,recipient,details,status,created_at) VALUES (?,?,?,?,'PREPARING',?) ON CONFLICT(id) DO UPDATE SET status='PREPARING',created_at=excluded.created_at WHERE appointment_deliveries.status='FAILED' RETURNING id").bind(deliveryId,leadId,recipient,details,now).first();
    if(!acquired){const existing=await database().prepare('SELECT status, sent_at FROM appointment_deliveries WHERE id=?').bind(deliveryId).first<{status:string;sent_at:string|null}>();if(existing?.status==='SENT')return json({ok:true,alreadySent:true,sentAt:existing.sent_at});return json({error:'Envoi en cours ou résultat incertain. Vérifiez les messages envoyés dans Gmail avant toute nouvelle tentative.'},409);}
    claimed=true;
    const raw=await appointmentEmail(d,deliveryId);
    const config:GmailConfig=JSON.parse(await unseal(conn.config));
    const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,refresh_token:await unseal(conn.refresh_token),grant_type:'refresh_token'}),signal:AbortSignal.timeout(15000)});
    if(!tokenResponse.ok){await database().prepare("UPDATE appointment_deliveries SET status='FAILED' WHERE id=?").bind(deliveryId).run();return json({error:'Google n’a pas autorisé l’envoi. Reconnectez le compte dans Settings, puis réessayez.'},502);}
    const token=await tokenResponse.json() as {access_token?:string};if(!token.access_token)throw new Error('TOKEN_MISSING');
    await database().prepare("UPDATE appointment_deliveries SET status='SENDING' WHERE id=?").bind(deliveryId).run();sending=true;
    const sent=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{method:'POST',headers:{Authorization:`Bearer ${token.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({raw}),signal:AbortSignal.timeout(20000)});
    if(!sent.ok){const definite=[400,401,403,404,413,429].includes(sent.status);await database().prepare('UPDATE appointment_deliveries SET status=? WHERE id=?').bind(definite?'FAILED':'UNCERTAIN',deliveryId).run();return json({error:definite?'Google a refusé l’envoi. Vérifiez la connexion du compte et ses limites d’envoi avant de réessayer.':'Résultat incertain. Vérifiez le dossier Envoyés dans Gmail avant toute nouvelle tentative.'},502);}
    const result=await sent.json() as {id?:string};if(!result.id)throw new Error('SEND_UNCERTAIN');
    const sentAt=new Date().toISOString();await database().prepare("UPDATE appointment_deliveries SET status='SENT',message_id=?,sent_at=? WHERE id=?").bind(result.id,sentAt,deliveryId).run();
    return json({ok:true,sentAt});
  }catch(e){
    if(e instanceof Response)return e;
    if(claimed)try{await database().prepare('UPDATE appointment_deliveries SET status=? WHERE id=?').bind(sending?'UNCERTAIN':'FAILED',deliveryId).run();}catch{}
    return json({error:sending?'Résultat incertain. Vérifiez le dossier Envoyés dans Gmail avant toute nouvelle tentative.':'L’e-mail n’a pas pu être préparé. Réessayez dans un instant.'},503);
  }
}
