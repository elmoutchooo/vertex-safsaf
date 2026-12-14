import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const encode=s=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s)).toString('base64');
const i18n=encode(readFileSync('lib/i18n.ts','utf8'));
const originUrl=encode(readFileSync('lib/site-origin.ts','utf8').replace('import { env } from "cloudflare:workers";', 'const env = {ALTARYS_SITE_ORIGIN: "http://localhost:5173"};'));
const seoUrl=encode(readFileSync('lib/seo.ts','utf8').replace('"./i18n"',JSON.stringify(i18n)).replace('"./site-origin"',JSON.stringify(originUrl)));
const seo=await import(seoUrl);
test('canonical language URLs discard arbitrary query state and keep FR/EN alternates',()=>{
 const fr=seo.publicMetadata('/projects/targa','fr','Résidence Targa','Découvrez Targa.');
 assert.equal(fr.alternates.canonical,seo.SITE_ORIGIN+'/projects/targa?lang=fr');
 assert.equal(fr.alternates.languages.en,seo.SITE_ORIGIN+'/projects/targa?lang=en');
 assert.equal(fr.alternates.languages['x-default'],fr.alternates.languages.en);
 assert.equal(fr.openGraph.locale,'fr_FR');assert.deepEqual(fr.openGraph.images,['/og.png']);
});
test('homepage metadata changes with the selected language',async()=>{
 const source=readFileSync('app/page.tsx','utf8');
 const fn=source.slice(source.indexOf('export async function generateMetadata'),source.indexOf('const copy ='));
 const {generateMetadata}=await import(encode(`import {getLang} from ${JSON.stringify(i18n)};import {publicMetadata} from ${JSON.stringify(seoUrl)};\n${fn}`));
 const fr=await generateMetadata({searchParams:Promise.resolve({lang:'fr'})}),en=await generateMetadata({searchParams:Promise.resolve({})});
 assert.match(fr.title,/Résidences/);assert.match(en.title,/Exceptional/);assert.notEqual(fr.description,en.description);
 assert.ok(fr.alternates.canonical.endsWith('?lang=fr'));
});
test('sitemap lists published pages in both languages and robots excludes private routes',async()=>{
 const sitemapSource=readFileSync('app/sitemap.ts','utf8').replace('import { listPublishedProjects } from "@/lib/data";','const listPublishedProjects=async()=>[{slug:"targa"},{slug:"miraya"}];').replace('"@/lib/seo"',JSON.stringify(seoUrl)).replace('"@/lib/i18n"',JSON.stringify(i18n));
 const {default:sitemap}=await import(encode(sitemapSource));const entries=await sitemap();
 assert.equal(entries.length,10);assert.ok(entries.every(e=>!e.url.includes('/admin')&&!e.url.includes('/api/')));assert.equal(new Set(entries.map(e=>e.url)).size,10);
 const {default:robots}=await import(encode(readFileSync('app/robots.ts','utf8').replace('"@/lib/seo"',JSON.stringify(seoUrl))));
 assert.deepEqual(robots().rules.disallow,['/admin','/api/']);assert.equal(robots().sitemap,seo.SITE_ORIGIN+'/sitemap.xml');
});
