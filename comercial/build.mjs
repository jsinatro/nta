import {mkdir,rm,copyFile,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=dirname(fileURLToPath(import.meta.url)),root=resolve(base,'..'),out=join(base,'dist');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
async function copy(src,dest){await mkdir(dirname(dest),{recursive:true});await copyFile(src,dest)}
for(const n of ['portal.html','portal.js','portal.css'])await copy(join(base,n),join(out,n));
for(const n of ['logo.svg','nta-header.css','nta-header.js','nta-theme.js'])await copy(join(root,n),join(out,n));
for(const tool of ['atlas-das-linhagens','prisma-genealogico','ponte-genealogica','constelacao-genealogica']){
 for(const e of await readdir(join(root,tool),{withFileTypes:true})){
  if(!e.isFile()||!/\.(html|js|css|svg)$/.test(e.name)||e.name==='sw.js')continue;
  const dest=join(out,tool,e.name),src=join(root,tool,e.name);await copy(src,dest);
  if(e.name==='index.html'){let s=await readFile(dest,'utf8');s=s.replace(/if\('serviceWorker' in navigator\)window\.addEventListener\('load',\(\)=>navigator\.serviceWorker\.register\([^;]*\);/g,'');s=s.replace(/href="(?:\.\.\/|https:\/\/jsinatro\.github\.io\/nta\/)"(?=[^>]*aria-label="NTA)/g,'href="/"');await writeFile(dest,s)}
  if(tool==='atlas-das-linhagens'&&e.name==='workspace.js'){let s=await readFile(dest,'utf8');if(!s.includes("indexedDB.open('nta-atlas-workspaces',1)")||!s.includes("lastKey='nta-atlas-last-workspace-v1'"))throw Error('Revise isolamento do Atlas antes de publicar.');s=s.replace("indexedDB.open('nta-atlas-workspaces',1)","indexedDB.open('nta-atlas-workspaces-'+window.NTA_ACCOUNT_ID,1)").replace("lastKey='nta-atlas-last-workspace-v1'","lastKey='nta-atlas-last-workspace-v1-'+window.NTA_ACCOUNT_ID");await writeFile(dest,s)}
 }
}
await copy(join(root,'atlas-das-linhagens','data','exemplo.ged'),join(out,'atlas-das-linhagens','data','exemplo.ged'));
console.log('Build comercial pronto. Somente arquivos allowlistados; nenhum GEDCOM real.');
