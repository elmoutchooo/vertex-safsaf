import { env } from "cloudflare:workers";
import { cookies } from "next/headers";

const COOKIE_NAME = "altarys_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const encoder = new TextEncoder();

type RuntimeSecrets = { ALTARYS_ADMIN_PASSWORD_HASH?: string; ALTARYS_ADMIN_SESSION_SECRET?: string };
export type AdminIdentity = { id?: number; sessionVersion?: number; name: string; email: string; role: "SUPER_ADMIN" | "ADMIN" | "EDITOR" };
const ADMIN: AdminIdentity = { name: "ALTARYS Administrator", email: "admin@altarysgroup.com", role: "SUPER_ADMIN" };

function secrets() { return env as unknown as RuntimeSecrets; }
function fromHex(value: string) {
  if (!/^[a-f0-9]+$/i.test(value) || value.length % 2 !== 0) return null;
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}
function toHex(bytes: ArrayBuffer) { return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join(""); }
function equalBytes(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}
async function hmac(value: string) {
  const secret = secrets().ALTARYS_ADMIN_SESSION_SECRET;
  if (!secret) return null;
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

export async function verifyAdminPassword(password: string) {
  const stored = secrets().ALTARYS_ADMIN_PASSWORD_HASH;
  if (!stored || password.length > 256) return false;
  const [algorithm, saltHex, expectedHex] = stored.split("$");
  const expected = fromHex(expectedHex || ""), pepper = secrets().ALTARYS_ADMIN_SESSION_SECRET;
  if (algorithm !== "sha256_peppered" || !fromHex(saltHex || "") || !expected || !pepper) return false;
  const derived = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(`${saltHex}:${password}:${pepper}`)));
  return equalBytes(derived, expected);
}

export function isSecureRequest(request: Request) {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  return forwarded === "https" || new URL(request.url).protocol === "https:";
}
function secureAttribute(secure: boolean) { return secure ? "; Secure" : ""; }
export async function createAdminSessionCookie(secure = true, identity?: AdminIdentity) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = identity?.id ? `account-${identity.id}-${identity.sessionVersion}.${expires}` : `admin.${expires}`;
  const signature = await hmac(payload);
  if (!signature) throw new Error("Admin session secret is unavailable");
  return `${COOKIE_NAME}=${payload}.${signature}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; HttpOnly${secureAttribute(secure)}; SameSite=Strict`;
}
export function clearAdminSessionCookie(secure = true) { return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly${secureAttribute(secure)}; SameSite=Strict`; }
export async function getAdminSession(): Promise<AdminIdentity | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return null;
  const parts=value.split(".");
  if(parts.length!==3)return null;
  const [subject, expiresRaw, receivedSignature] = parts, expires = Number(expiresRaw);
  if (!Number.isInteger(expires) || expires <= Math.floor(Date.now() / 1000) || !receivedSignature) return null;
  const expectedSignature = await hmac(`${subject}.${expires}`), received = fromHex(receivedSignature), expected = expectedSignature ? fromHex(expectedSignature) : null;
  if(!received || !expected || !equalBytes(received, expected))return null;
  if(subject==="admin")return ADMIN;
  const match=/^account-(\d+)-(\d+)$/.exec(subject);
  if(!match)return null;
  const row=await env.DB.prepare("SELECT id,name,email,role,session_version FROM admin_accounts WHERE id=? AND active=1 AND session_version=?").bind(Number(match[1]),Number(match[2])).first<AccountRow>();
  return row ? accountIdentity(row) : null;
}

type AccountRow={id:number;name:string;email:string;role:"SUPER_ADMIN"|"ADMIN";password_hash?:string;session_version:number};
function accountIdentity(row:AccountRow):AdminIdentity{return {id:row.id,name:row.name,email:row.email,role:row.role,sessionVersion:row.session_version};}
export const normalizeAdminEmail=(email:string)=>email.trim().toLowerCase();
export function validAccountPassword(password:unknown):password is string{return typeof password==="string"&&password.length>=12&&password.length<=128;}
async function derivePassword(password:string,salt:string) {
  const pepper=secrets().ALTARYS_ADMIN_SESSION_SECRET;
  if(!pepper)throw new Error("Admin session secret is unavailable");
  const key=await crypto.subtle.importKey("raw",encoder.encode(`${password}:${pepper}`),"PBKDF2",false,["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:encoder.encode(salt),iterations:100000},key,256));
}
export async function hashAccountPassword(password:string) {
  if(!validAccountPassword(password))throw new Error("Le mot de passe doit contenir entre 12 et 128 caractères.");
  const salt=toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  return `pbkdf2_sha256$${salt}$${await derivePassword(password,salt)}`;
}
export async function verifyAccountPassword(password:string,hash:string) {
  if(!validAccountPassword(password))return false;
  const [algorithm,salt,expected]=hash.split("$");
  if(algorithm!=="pbkdf2_sha256"||!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{64}$/.test(expected))return false;
  return equalBytes(fromHex(await derivePassword(password,salt))!,fromHex(expected)!);
}
export async function authenticateAdmin(email:string,password:string):Promise<AdminIdentity|null> {
  if(!email)return await verifyAdminPassword(password)?ADMIN:null;
  const row=await env.DB.prepare("SELECT id,name,email,role,password_hash,session_version FROM admin_accounts WHERE email=? AND active=1").bind(normalizeAdminEmail(email)).first<AccountRow>();
  // Use the same password work for unknown accounts to avoid a cheap timing signal.
  const valid=await verifyAccountPassword(password,row?.password_hash||`pbkdf2_sha256$${"0".repeat(32)}$${"0".repeat(64)}`);
  return row&&valid?accountIdentity(row):null;
}
