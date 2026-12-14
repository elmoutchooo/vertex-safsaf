import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const localConfig = 'wrangler.local.json';
export const persistPath = '.wrangler/state';
export function requireNode() {
  if (Number(process.versions.node.split('.')[0]) !== 24) {
    throw new Error('Utilisez Node.js 24 LTS (node -v), puis npm ci. Cette archive est validée avec Node 24.');
  }
}
export function runNode(relativeFile, args = [], options = {}) {
  const executable = resolve(root, relativeFile);
  if (!existsSync(executable)) throw new Error(`Dépendance absente : ${relativeFile}. Exécutez npm ci dans ${root}.`);
  const result = spawnSync(process.execPath, [executable, ...args], {
    cwd: root,
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_WRITE_LOGS: 'false', WRANGLER_LOG_PATH: resolve(root,'.wrangler/logs'), MINIFLARE_REGISTRY_PATH: resolve(root,'.wrangler/registry'), ...options.env },
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (options.capture) process.stderr.write(result.stderr || '');
    throw new Error(`${relativeFile} a échoué (code ${result.status ?? result.signal}).${options.capture && result.stdout ? '\n'+result.stdout : ''}`);
  }
  return result.stdout || '';
}
export function wrangler(args, options) { return runNode('node_modules/wrangler/bin/wrangler.js', args, options); }
export function localSQL(sql) {
  const text = wrangler(['d1', 'execute', 'DB', '--local', '--config', localConfig, '--persist-to', persistPath, '--command', sql, '--json'], { capture: true });
  return JSON.parse(text).flatMap(result => result.results || []);
}
export function deploymentConfig() {
  const path=resolve(root,'wrangler.deploy.json');
  if(!existsSync(path)) throw new Error('Créez wrangler.deploy.json à partir de wrangler.deploy.example.json et renseignez VOTRE compte Cloudflare. Voir DEPLOY-CLOUDFLARE-FR.md.');
  const config=JSON.parse(readFileSync(path,'utf8'));
  const db=config.d1_databases?.find(value=>value.binding==='DB');
  const bucket=config.r2_buckets?.find(value=>value.binding==='BUCKET');
  if (!db || !/^[a-f0-9-]{36}$/i.test(db.database_id) || db.database_id==='00000000-0000-4000-8000-000000000000' || !bucket || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket.bucket_name)) throw new Error('Les identifiants D1 et R2 de wrangler.deploy.json doivent appartenir à votre compte Cloudflare.');
  const origin=new URL(config.vars?.ALTARYS_SITE_ORIGIN || 'http://invalid');
  if(origin.protocol!=='https:' || /replace|localhost|invalid/i.test(origin.hostname) || origin.pathname!=='/' || origin.search || origin.hash) throw new Error('Renseignez une origine HTTPS valide dans vars.ALTARYS_SITE_ORIGIN.');
  return path;
}
