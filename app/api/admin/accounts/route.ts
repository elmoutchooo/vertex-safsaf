import {env} from "cloudflare:workers";
import {getAdminSession,hashAccountPassword,normalizeAdminEmail,validAccountPassword} from "@/lib/admin-auth";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
async function authorize(request:Request,write=false){
 const admin=await getAdminSession();
 if(!admin)throw json({error:"Connexion requise."},401);
 if(admin.role!=="SUPER_ADMIN")throw json({error:"Seul un super administrateur peut gérer les comptes."},403);
 if(write&&request.headers.get("origin")!==new URL(request.url).origin)throw json({error:"Origine de la requête refusée."},403);
 return admin;
}
function failure(error:unknown){return error instanceof Response?error:json({error:"Impossible d’enregistrer cette modification. Réessayez."},500);}
export async function GET(request:Request){try{
 await authorize(request);
 const rows=await env.DB.prepare("SELECT id,name,email,role,active,created_at FROM admin_accounts ORDER BY id DESC").all();
 return json({accounts:rows.results});
}catch(error){return failure(error);}}
export async function POST(request:Request){try{
 await authorize(request,true);
 const body=await request.json();
 const name=typeof body.name==="string"?body.name.trim():"",email=typeof body.email==="string"?normalizeAdminEmail(body.email):"";
 if(!name||name.length>100||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||!validAccountPassword(body.password)||!["ADMIN","SUPER_ADMIN"].includes(body.role))return json({error:"Vérifiez le nom, l’e-mail, le rôle et le mot de passe (12 à 128 caractères)."},400);
 const hash=await hashAccountPassword(body.password);
 const result=await env.DB.prepare("INSERT INTO admin_accounts (name,email,password_hash,role) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING").bind(name,email,hash,body.role).run();
 if(!result.meta.changes)return json({error:"Un compte utilise déjà cet e-mail."},409);
 return json({ok:true},201);
}catch(error){return failure(error);}}
export async function PATCH(request:Request){try{
 const admin=await authorize(request,true),body=await request.json();
 if(!Number.isSafeInteger(body.id)||body.id<1||!["enable","disable","password"].includes(body.action))return json({error:"Modification invalide."},400);
 if(body.id===admin.id)return json({error:"Utilisez un autre super administrateur pour modifier votre propre accès."},400);
 if(body.action==="password"&&!validAccountPassword(body.password))return json({error:"Le mot de passe doit contenir entre 12 et 128 caractères."},400);
 const result=body.action==="password"
 ?await env.DB.prepare("UPDATE admin_accounts SET password_hash=?,session_version=session_version+1,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(await hashAccountPassword(body.password),body.id).run()
 :await env.DB.prepare("UPDATE admin_accounts SET active=?,session_version=session_version+1,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(body.action==="enable"?1:0,body.id).run();
 return result.meta.changes?json({ok:true}):json({error:"Compte introuvable."},404);
}catch(error){return failure(error);}}
