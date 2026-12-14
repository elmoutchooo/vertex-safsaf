import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { localConfig, localSQL, persistPath, requireNode, root, wrangler } from './common.mjs';
import { createSecrets } from './create-secrets.mjs';
import { importMedia } from './import-media.mjs';

export function setupLocal() {
  requireNode();
  process.chdir(root);
  const snapshot=resolve(root,'data/public-content.sql');
  if(!existsSync(snapshot)) throw new Error('Archive incomplète : data/public-content.sql manque. Ne démarrez pas une ancienne base de démonstration.');
  const snapshotText=readFileSync(snapshot,'utf8');
  const digest=createHash('sha256').update(snapshotText).digest('hex');
  mkdirSync(resolve(root,'.local'),{recursive:true});
  console.log('Initialisation de la base LOCALE uniquement. Aucun compte Cloudflare requis.');
  wrangler(['d1','migrations','apply','DB','--local','--config',localConfig,'--persist-to',persistPath],{env:{CI:'true'},capture:true});
  console.log('Migrations locales vérifiées.');
  localSQL('CREATE TABLE IF NOT EXISTS _altarys_export_state (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);');
  const applied=localSQL("SELECT value FROM _altarys_export_state WHERE key='public-content-v235'");
  if(applied.length===0){
    const importPath=resolve(root,'.local/import-content.sql');
    writeFileSync(importPath,snapshotText+`\nINSERT INTO _altarys_export_state(key,value) VALUES ('public-content-v235','${digest}');\n`);
    try {
      wrangler(['d1','execute','DB','--local','--config',localConfig,'--persist-to',persistPath,'--file',importPath],{env:{CI:'true'},capture:true});
      console.log('Catalogue V235 importé.');
    }
    finally { rmSync(importPath,{force:true}); }
  } else if(applied[0].value!==digest){
    throw new Error('Cette base contient déjà un autre export. Aucune donnée n’a été remplacée. Décompressez la nouvelle archive dans un NOUVEAU dossier pour la tester.');
  } else {
    console.log('Données existantes conservées : le catalogue n’est pas réimporté.');
  }
  const palmPrices=resolve(root,'data/palm-resort-prices.sql');
  if(existsSync(palmPrices)){
    wrangler(['d1','execute','DB','--local','--config',localConfig,'--persist-to',persistPath,'--file',palmPrices],{env:{CI:'true'},capture:true});
    console.log('Prix Altarys Palm Resort appliqués.');
  }
  const quai57=resolve(root,'data/le-quai-57.sql');
  if(existsSync(quai57)){
    wrangler(['d1','execute','DB','--local','--config',localConfig,'--persist-to',persistPath,'--file',quai57],{env:{CI:'true'},capture:true});
    console.log('Résidence Le Quai 57 ajoutée.');
  }
  const mediaDone=localSQL("SELECT value FROM _altarys_export_state WHERE key='media-v235'");
  if(mediaDone.length===0){
    importMedia(false);
    localSQL("INSERT INTO _altarys_export_state(key,value) VALUES ('media-v235','done')");
  }
  createSecrets();
  const variables=readFileSync(resolve(root,'.dev.vars'),'utf8');
  if(!/^ALTARYS_ADMIN_SESSION_SECRET=.+/m.test(variables)||!/^ALTARYS_ADMIN_PASSWORD_HASH=.+/m.test(variables)){
    throw new Error('Le fichier .dev.vars existant est incomplet. Il doit contenir les deux secrets administrateur. Conservez-le puis renommez-le et relancez setup:local pour générer un nouvel accès.');
  }
  const totals=localSQL("SELECT p.slug, p.name, COUNT(u.id) AS units FROM projects p LEFT JOIN units u ON u.project_id=p.id GROUP BY p.id ORDER BY p.id");
  console.table(totals);
  writeFileSync(resolve(root,'.local/setup.json'),JSON.stringify({version:235,snapshotSha256:digest},null,2)+'\n');
  console.log('\nPrêt : npm run dev\nSite : http://localhost:5173\nAdministration : http://localhost:5173/admin\nMot de passe : fichier LOCAL-ADMIN.txt (Accès principal).');
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try { setupLocal(); } catch(error) { console.error(`\nInitialisation interrompue : ${error.message}`);process.exitCode=1; }
}
