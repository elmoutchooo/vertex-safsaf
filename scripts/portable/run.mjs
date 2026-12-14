import { existsSync, readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { deploymentConfig, requireNode, root, runNode, wrangler } from './common.mjs';
import { setupLocal } from './setup-local.mjs';

try {
  requireNode();
  process.chdir(root);
  const task=process.argv[2];
  const args=process.argv.slice(3);
  if(task==='dev'||task==='preview'){
    if(!existsSync(resolve(root,'.local/setup.json')) || !existsSync(resolve(root,'.dev.vars'))) setupLocal();
    if(task==='preview'&&!existsSync(resolve(root,'dist/server/index.js'))) throw new Error('Exécutez npm run build avant npm run start.');
    runNode('node_modules/vite/bin/vite.js',task==='dev'?args:['preview',...args]);
  } else if(task==='build'||task==='build-cloudflare'){
    const env=task==='build-cloudflare'?{ALTARYS_WRANGLER_CONFIG:deploymentConfig()}:{};
    rmSync(resolve(root,'dist'),{recursive:true,force:true});
    runNode('node_modules/vinext/dist/cli.js',['build',...args],{env});
  } else if(task==='deploy-cloudflare'){
    const config=deploymentConfig();
    rmSync(resolve(root,'dist'),{recursive:true,force:true});
    runNode('node_modules/vinext/dist/cli.js',['build'],{env:{ALTARYS_WRANGLER_CONFIG:config}});
    wrangler(['deploy','--config','dist/server/wrangler.json',...args]);
  } else if(task==='test'){
    const files=readdirSync(resolve(root,'tests')).filter(name=>name.endsWith('.test.mjs')&&name!=='rendered-html.test.mjs').sort().map(name=>`tests/${name}`);
    const {spawnSync}=await import('node:child_process');
    const child=spawnSync(process.execPath,['--test','--test-concurrency=2',...args,...files],{cwd:root,stdio:'inherit'});
    if(child.error) throw child.error;
    process.exitCode=child.status??1;
  } else throw new Error(`Commande inconnue : ${task}`);
} catch(error) { console.error(error.message);process.exitCode=1; }
