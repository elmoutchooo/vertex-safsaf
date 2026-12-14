// Import worker binding types without replacing browser DOM Request/Response.
type D1Database = import("@cloudflare/workers-types").D1Database;
type R2Bucket = import("@cloudflare/workers-types").R2Bucket;
type Fetcher = { fetch(request: Request | URL | string, init?: RequestInit): Promise<Response> };
declare module "cloudflare:workers" {
  export const env: {
    DB: D1Database;
    BUCKET: R2Bucket;
    ASSETS: Fetcher;
    ALTARYS_ADMIN_PASSWORD_HASH?: string;
    ALTARYS_ADMIN_SESSION_SECRET?: string;
  };
}
