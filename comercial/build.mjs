import {mkdir,rm,copyFile,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=dirname(fileURLToPath(import.meta.url)),root=resolve(base,'..'),out=join(base,'dist');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
async function copy(src,dest){await mkdir(dirname(dest),{recursive:true});await copyFile(src,dest)}
async function patch(file,changes){let s=await readFile(file,'utf8');for(const [from,to] of changes){if(!s.includes(from))throw Error('Revise o isolamento de conta em '+file);s=s.replace(from,to)}await writeFile(file,s)}
for(const n of ['portal.html','portal.js','portal.css','account-init.js'])await copy(join(base,n),join(out,n));
for(const n of ['logo.svg','nta-header.css','nta-header.js','nta-theme.js','nta-nexo-transfer.js','nta-support.css','nta-return.css'])await copy(join(root,n),join(out,n));
await patch(join(out,'nta-nexo-transfer.js'),[["indexedDB.open('nta-nexo-transfer-v1',1)","indexedDB.open('nta-nexo-transfer-v1-'+window.NTAAccountScope(),1)"]]);
for(const tool of ['atlas-das-linhagens','crivo-genealogico','nexo-genealogico','ponte-genealogica']){
 for(const e of await readdir(join(root,tool),{withFileTypes:true})){
  if(!e.isFile()||!/\.(html|js|css|svg)$/.test(e.name)||e.name==='sw.js')continue;
  const dest=join(out,tool,e.name),src=join(root,tool,e.name);await copy(src,dest);
  if(e.name==='index.html'){let s=await readFile(dest,'utf8');s=s.replace(/^if\('serviceWorker' in navigator[^\n]*navigator\.serviceWorker\.register[^\n]*$/gm,'');if(tool==='atlas-das-linhagens'&&s.includes('navigator.serviceWorker.register'))throw Error('Registro offline comercial não desativado.');s=s.replace(/href="(?:\.\.\/|https:\/\/jsinatro\.github\.io\/nta\/)"(?=[^>]*aria-label="NTA)/g,'href="/"');if(tool==='crivo-genealogico')s=s.replace('href="https://jsinatro.github.io/nta/atlas-das-linhagens/"','href="/atlas-das-linhagens/"');await writeFile(dest,s)}
  if(tool==='atlas-das-linhagens'&&e.name==='workspace.js')await patch(dest,[["indexedDB.open('nta-atlas-workspaces',1)","indexedDB.open('nta-atlas-workspaces-'+window.NTAAccountScope(),1)"],["lastKey='nta-atlas-last-workspace-v1'","lastKey='nta-atlas-last-workspace-v1-'+window.NTAAccountScope()"]]);
  if(tool==='atlas-das-linhagens'&&e.name==='preserve.js')await patch(dest,[["indexedDB.open('nta-atlas-checkpoints',1)","indexedDB.open('nta-atlas-checkpoints-'+window.NTAAccountScope(),1)"]]);
  if(tool==='crivo-genealogico'&&e.name==='app.js')await patch(dest,[["indexedDB.open('crivo-local-v1',1)","indexedDB.open('crivo-local-v1-'+window.NTAAccountScope(),1)"]]);
 }
}
// The retired Ponte landing remains readable for historic grants; its external
// guide and Linhara live in the independent public catalogue, not this pilot.
await copy(join(root,'fstogedcom','style.css'),join(out,'ponte-genealogica','archive.css'));
await patch(join(out,'ponte-genealogica','index.html'),[
 ['../fstogedcom/style.css','./archive.css'],
 ['href="../fstogedcom/"','href="https://www.endogamiabarbalhense.com.br/nta/gedcom/"'],
 ['href="../linhara/"','href="https://www.endogamiabarbalhense.com.br/nta/linhara/"']
]);
await copy(join(root,'atlas-das-linhagens','data','exemplo.ged'),join(out,'atlas-das-linhagens','data','exemplo.ged'));
console.log('Build comercial pronto: Atlas, Crivo, Nexo e Ponte; armazenamento segregado por conta, sem GEDCOM real.');
