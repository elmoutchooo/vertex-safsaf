import { randomBytes, createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { requireNode, root } from './common.mjs';

export function createSecrets(mode='local') {
  const production=mode==='production';
  const secretsPath=resolve(root, production?'.secrets.production.json':'.dev.vars');
  const passwordPath=resolve(root, production?'ADMIN-PRODUCTION.txt':'LOCAL-ADMIN.txt');
  if(existsSync(secretsPath)) return false;
  if(existsSync(passwordPath)) throw new Error(`${passwordPath} existe déjà sans son fichier de secrets. Conservez-le puis renommez-le avant de recommencer.`);
  const secret=randomBytes(48).toString('hex');
  const password=randomBytes(24).toString('base64url');
  const salt=randomBytes(16).toString('hex');
  const hash=`sha256_peppered$${salt}$${createHash('sha256').update(`${salt}:${password}:${secret}`).digest('hex')}`;
  const values={ALTARYS_ADMIN_SESSION_SECRET:secret, ALTARYS_ADMIN_PASSWORD_HASH:hash};
  const data=production?JSON.stringify(values,null,2)+'\n':Object.entries({...values,ALTARYS_SITE_ORIGIN:'http://localhost:5173'}).map(([key,value])=>`${key}=${JSON.stringify(value)}`).join('\n')+'\n';
  writeFileSync(secretsPath,data,{mode:0o600,flag:'wx'});
  writeFileSync(passwordPath,`ALTARYS — accès ${production?'PRODUCTION':'LOCAL'}\n\nPage : ${production?'votre domaine':'http://localhost:5173'}/admin\nChoisir : Accès principal / Main access\nMot de passe : ${password}\n\nCe mot de passe a été créé uniquement sur votre ordinateur.\nConservez ce fichier en privé. Ne le publiez pas et ne le partagez pas avec le code.\nLes comptes e-mail peuvent ensuite être créés dans Settings > Comptes administrateurs.\n`,{mode:0o600,flag:'wx'});
  return true;
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try {
    requireNode();
    if(process.argv[2]!=='production') throw new Error('Utilisation : npm run secrets:production');
    console.log(createSecrets('production')?'Secrets de production créés. Mot de passe dans ADMIN-PRODUCTION.txt.':'Secrets existants conservés.');
  } catch(error) { console.error(error.message);process.exitCode=1; }
}
