/* Run with: server rooted at NTA; NEXO_URL=http://127.0.0.1:8765/nexo-genealogico/ node tests/browser.test.js */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),N=require('../engine');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
try{const p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true}),errors=[],network=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>network.push(r.url()));p.on('dialog',d=>d.accept());const url=process.env.NEXO_URL||'http://127.0.0.1:8765/nexo-genealogico/';await p.goto(url);
await p.getByRole('button',{name:'Carregar exemplo fictício'}).click();
await p.locator('#next').click();
await p.getByRole('button',{name:/Helena Vale · @I1@/}).click();
await p.getByRole('button',{name:'Selecionar',exact:true}).first().click();
await p.getByPlaceholder('Justificativa documental obrigatória').fill('Conferência do exemplo fictício');
await p.getByRole('button',{name:'Confirmar identidade comum'}).click();
await p.locator('#next').click();
await p.getByPlaceholder('Justificativa da decisão').fill('Homônimo fictício distinto');
await p.getByRole('button',{name:'Manter separados',exact:true}).click();
await p.locator('#undo').click();
assert.equal(await p.getByRole('button',{name:'Manter separados',exact:true}).count(),1);
await p.locator('#redo').click();
await p.locator('#next').click(); // duplicates
await p.locator('#next').click(); // families
await p.locator('#next').click(); // conflicts
await p.locator('#next').click(); // simulation
assert.match(await p.locator('#work').innerText(),/Consolidado · ascendência/);
await p.locator('#next').click(); // validation
assert.match(await p.locator('#work').innerText(),/Estrutura aprovada/);
await p.locator('#work input[type=checkbox]').check();
await p.locator('#next').click();
const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Baixar GEDCOM consolidado'}).click();const file=await dl;const out=fs.readFileSync(await file.path(),'utf8');assert.equal(N.validate(N.parse(out)).length,0);assert.match(out,/@I0049@ INDI/);
const session=p.waitForEvent('download');await p.getByRole('button',{name:'Salvar sessão reversível JSON'}).click();const sd=await session;
await p.locator('#session-file').setInputFiles(await sd.path());await p.waitForTimeout(100);
assert.match(await p.locator('#status').innerText(),/Sessão retomada/);
await p.setViewportSize({width:390,height:844});await p.locator('#theme').click();assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
assert.equal(errors.length,0,errors.join('\n'));assert.ok(network.every(x=>x.startsWith(new URL(url).origin)||x.startsWith('blob:')),network.join('\n'));console.log('PASS: Chromium desktop/mobile, nine-stage workflow, explicit decision, undo/redo, download, session restore, dark mode, no external requests.');
if(process.env.NEXO_SCREENSHOT)await p.screenshot({path:process.env.NEXO_SCREENSHOT,fullPage:true});
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
