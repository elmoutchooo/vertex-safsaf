import { readFileSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { deploymentConfig, localConfig, persistPath, requireNode, root, wrangler } from './common.mjs';

export function importMedia(remote=false){
  const configPath=remote?deploymentConfig():localConfig;
  const config=JSON.parse(readFileSync(resolve(root,configPath),'utf8'));
  const bucket=config.r2_buckets.find(value=>value.binding==='BUCKET').bucket_name;
  const manifest=JSON.parse(readFileSync(resolve(root,'data/r2-index.json'),'utf8'));
  for(const file of manifest){
    const path=resolve(root,file.path), rel=relative(root,path);
    if(rel.startsWith('..') || isAbsolute(rel) || typeof file.key!=='string' || !file.key) throw new Error('Chemin du manifeste de médias invalide.');
    const bytes=readFileSync(path);
    if(bytes.length!==file.bytes || createHash('sha256').update(bytes).digest('hex')!==file.sha256) throw new Error(`Fichier incomplet ou modifié : ${file.path}`);
    console.log(`Copie du média : ${file.key}`);
    wrangler(['r2','object','put',`${bucket}/${file.key}`,'--file',path,'--content-type',file.contentType,'--config',configPath,...(remote?['--remote']:['--local','--persist-to',persistPath])],{env:{CI:'true'},capture:true});
  }
  console.log(`${manifest.length} médias copiés dans R2 ${remote?'de votre compte Cloudflare':'local'}.`);
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    requireNode();
    if(process.argv[2]!=='--remote') throw new Error('Pour les médias locaux : npm run setup:local. Pour votre bucket de déploiement : npm run media:cloudflare.');
    importMedia(true);
  }catch(error){console.error(error.message);process.exitCode=1;}
}
