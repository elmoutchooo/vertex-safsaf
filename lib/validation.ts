export function cleanText(value: unknown, max = 5000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}

export function safeNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function positiveId(value: unknown) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : 0;
}

export function clampNumber(value: unknown, min: number, max: number, fallback = min) {
  return Math.min(max, Math.max(min, safeNumber(value, fallback)));
}

export function isOneOf<T extends string>(value: string, allowed: readonly T[]): value is T {
  return (allowed as readonly string[]).includes(value);
}

export function isSafeAssetUrl(value: string) {
  if (!value) return false;
  if (value.startsWith("/")) {
    try {
      const path=decodeURIComponent(value.split(/[?#]/,1)[0]);
      if (/[\\\x00-\x1f]/.test(path) || path.split("/").some(part=>part==="."||part==="..")) return false;
      return /^\/(?:api\/media\/uploads\/|altarys-|panoramas\/|plans\/|miraya\/|models\/)/.test(path);
    } catch { return false; }
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidEmail(value: string) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Validate room metadata before storing it; never silently discard view angles. */
export function validateTourRooms(value:unknown) {
  if(!Array.isArray(value)||value.length>30)throw new Error("Name and up to 30 rooms required");
  return value.map(item=>{
    if(!item||typeof item!=="object")throw new Error("Invalid room");
    const name=cleanText(item.name,100),url=cleanText(item.url,1000);
    if(!name||(url&&!isSafeAssetUrl(url)))throw new Error("Check room names and panorama URLs");
    const room:{name:string;url:string;yaw?:number;pitch?:number;fov?:number}={name,url};
    for(const [key,min,max] of [["yaw",-360,360],["pitch",-85,85],["fov",30,110]] as const){
      if(item[key]===undefined)continue;
      if(typeof item[key]!=="number"||!Number.isFinite(item[key]))throw new Error("Invalid viewing angle");
      room[key]=Math.min(max,Math.max(min,item[key]));
    }
    return room;
  });
}
