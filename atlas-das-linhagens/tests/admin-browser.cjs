'use strict';
/* Tests use an isolated mock publisher and synthetic GEDCOMs; never a real remote. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 try{
 const url='http://127.0.0.1:8769/atlas-das-linhagens/';
 const session=await page.request.get('http://127.0.0.1:8769/api/session');assert.equal((await session.json()).token,'test-local-only','Execute somente o fixture fictício antes do teste. Nunca use o Publicador real.');
 await page.goto(url);await page.getByRole('button',{name:'Corrigir pessoa',exact:true}).waitFor();
 await page.getByRole('button',{name:'Corrigir pessoa',exact:true}).click();
 await page.getByRole('dialog',{name:'Abra o seu GEDCOM mestre'}).waitFor();
 await page.getByRole('button',{name:'Fechar',exact:true}).last().click();
 const head='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n',tail='0 TRLR\n';
 const base=head+'0 @I1@ INDI\n1 NAME José /Fictício/\n1 _FSFTID KZJS-B46\n1 SEX M\n1 BIRT\n2 DATE 1900\n1 DEAT Y\n'+tail;
 const comp=head+'0 @P1@ INDI\n1 NAME José /Fictício/\n1 _FSFTID KZJS-B46\n1 SEX M\n1 FAMC @F2@\n0 @P2@ INDI\n1 NAME João /Fictício/\n1 SEX M\n1 FAMS @F2@\n0 @F2@ FAM\n1 HUSB @P2@\n1 CHIL @P1@\n'+tail;
 await page.locator('#ged-file').setInputFiles({name:'Mestre-ficticio.ged',mimeType:'application/octet-stream',buffer:Buffer.from(base)});
 await page.getByRole('heading',{name:'José Fictício',exact:true}).waitFor();
 await page.getByRole('button',{name:'Relatórios / PDF',exact:true}).click();
 const report=page.getByRole('dialog',{name:'Relatórios e PDFs'});await report.getByLabel('Tipo de relatório').selectOption('profile');
 await report.getByRole('button',{name:'Gerar PDF A4'}).click();const download=report.getByRole('link',{name:'Baixar PDF'});await download.waitFor();
 const pending=page.waitForEvent('download');await download.click();const downloaded=await pending;const filePath=await downloaded.path();assert.equal(require('fs').readFileSync(filePath).subarray(0,8).toString(),'%PDF-1.7');
 await report.getByRole('button',{name:'Fechar'}).click();
 await page.getByRole('button',{name:'Corrigir pessoa',exact:true}).click();
 await page.getByRole('searchbox',{name:'Buscar pessoa'}).fill('KZJS-B46');
 await page.getByRole('dialog',{name:'Encontrar pessoa'}).getByRole('button',{name:/José Fictício/}).click();
 await page.getByRole('button',{name:'Editar Nascimento',exact:true}).click();
 const dateDialog=page.getByRole('dialog',{name:'Editar nascimento'});await dateDialog.getByLabel('Data',{exact:true}).fill('1901');await dateDialog.getByRole('button',{name:'Salvar alteração'}).click();await dateDialog.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Adicionar família',exact:true}).click();
 await page.getByRole('button',{name:'Importar GEDCOM de outra linhagem'}).click();
 let dialog=page.getByRole('dialog',{name:'Importar uma nova família'});
 // Disconnected record must be rejected.
 await dialog.getByLabel('GEDCOM complementar').setInputFiles({name:'Ramo-solto.ged',mimeType:'application/octet-stream',buffer:Buffer.from(comp.replace(tail,'0 @P3@ INDI\n1 NAME Pessoa /Solta/\n'+tail))});
 await dialog.getByRole('button',{name:'Encontrar conexão'}).click();
 await dialog.getByText(/pessoa\(s\) nova\(s\) sem vínculo ativo/).waitFor();
 assert.equal(await dialog.getByRole('button',{name:'Incorporar família',exact:true}).isEnabled(),false);
 await dialog.getByLabel('GEDCOM complementar').setInputFiles({name:'Ramo-ficticio.ged',mimeType:'application/octet-stream',buffer:Buffer.from(comp)});
 await dialog.getByRole('button',{name:'Encontrar conexão'}).click();
 await dialog.getByText('Todas as pessoas novas estão conectadas à pessoa selecionada.').waitFor();
 await dialog.getByLabel('Conferi todas as correspondências e os novos registros.').check();
 await dialog.getByRole('button',{name:'Incorporar família',exact:true}).click();
 await page.getByRole('dialog',{name:'Família incorporada'}).waitFor();
 await page.getByRole('button',{name:'Revisar e publicar árvore'}).click();
 dialog=page.getByRole('dialog',{name:'Publicar alterações da árvore'});
 await dialog.getByRole('button',{name:'Revisar alterações'}).click();
 await dialog.getByText('Nascimento: 1900 → 1901').waitFor();
 await dialog.getByLabel(/Conferi o conteúdo selecionado/).check();
 await dialog.getByRole('button',{name:'Confirmar e publicar'}).click();
 await dialog.getByText('Publicação fictícia concluída.').waitFor();
 assert.equal(errors.length,0,errors.join('\n'));
 for(const path of ['/crivo-genealogico/engine.js','/nta-nexo-transfer.js','/nexo-genealogico/','/nexo-genealogico/batch.js'])assert.equal((await page.request.get(new URL(path,url).href)).status(),200,path);
 assert.equal((await page.request.get(new URL('/atlas-das-linhagens/publicador/server.py',url).href)).status(),404);
 assert.equal((await page.request.get(new URL('/atlas-das-linhagens/data/catalogo-publico.json',url).href)).status(),404);
 console.log('Admin browser: busca por FS, correção de data, bloqueio de ramo solto, incorporação, prévia de antes/depois e publicação fictícia OK.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
