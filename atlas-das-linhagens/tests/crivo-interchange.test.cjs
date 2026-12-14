'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const Crivo=require('../../crivo-genealogico/engine.js');
if(!global.crypto)Object.defineProperty(global,"crypto",{value:webcrypto});
const context=vm.createContext({assert,console,crypto:webcrypto,TextEncoder,TextDecoder});
for(const file of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','crivo-model.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context,{filename:file});
const fixture='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Ana /Teste/\n1 _ATLASID ATLAS-12345678901234567890123456789012\n1 NOTE FamilySearch ID: ABCD-123\n1 REFN 1.A\n1 BIRT\n2 DATE 1900\n1 FAMS @F1@\n0 @I2@ INDI\n1 NAME Bruno /Teste/\n1 _FSID AAAA-BBB\n1 FAMS @F1@\n0 @I3@ INDI\n1 NAME Ana /Teste/\n1 EXID CCCC-DDD\n2 TYPE FamilySearch\n0 @F1@ FAM\n1 HUSB @I2@\n1 WIFE @I1@\n0 TRLR\n';
const sample=(key,ids,extra={})=>({key,module:'Pessoas',kind:'Identidade a conferir',description:'Dois registros merecem pesquisa',ids,...extra});
(async()=>{
 const doc=Crivo.parse(fixture),original=Crivo.serialize(doc),model=Crivo.model(doc),cases=[
 sample('single',['@I1@']),sample('multiple',['@I1@','@I3@']),sample('family',['@F1@'],{module:'Famílias',kind:'Família incompleta'}),
 sample('source',['@S1@'],{module:'Fontes',kind:'Fonte ausente'}),sample('info',['@I2@'],{severity:'informativa'}),
 sample('resolved',['@I2@']),sample('ignored',['@I3@']),sample('later',['@I2@'],{module:'Eventos'}),sample('exid',['@I3@']),sample('long',['@I1@'],{description:'a'.repeat(5000)})];
 const decisions={resolved:{status:'done'},ignored:{status:'ignored'},later:{status:'later',reason:'Confrontar original',at:'2026-12-13T00:00:00Z'}};
 const pending=Crivo.atlasPending(cases,decisions);assert.deepEqual(pending.map(x=>x.key),['single','multiple','family','source','later','exid','long']);assert.equal(Crivo.atlasPending(cases,decisions,{module:'Famílias'}).length,1);assert.equal(Crivo.atlasPending(cases,decisions,{includeInfo:true}).length,8);
 const report=await Crivo.atlasReport(model,pending,decisions);
 assert.equal(report.version,1);assert.equal(report.findings.length,7);assert.equal(report.findings[0].person.id,'I1');assert.equal(report.findings[0].person.fs,'ABCD-123');assert.equal(report.findings[0].person.book,'1.A');
 assert.equal(report.findings[1].person.id,undefined);assert.equal(report.findings[1].related.length,2);assert.equal(report.findings[2].related.length,2);assert.equal(report.findings[3].related.length,0);assert.equal(report.findings[4].status,'deferred');assert.equal(report.findings[4].reason,'Confrontar original');assert.equal(report.findings[5].person.fs,'CCCC-DDD');
 assert(report.findings[6].description.length<=3400);assert(report.findings[6].description.includes('relatório completo'));
 assert.equal((await Crivo.atlasReport(model,[cases[0]],decisions)).findings[0].id,report.findings[0].id);
 await assert.rejects(Crivo.atlasReport(model,[cases[5]],decisions),/resolvida/);await assert.rejects(Crivo.atlasReport(model,Array(501).fill(cases[0]),{}),/lote/);assert.equal(Crivo.serialize(doc),original);
 // Real audit result, not a handwritten compatibility report.
 const audited=Crivo.audit(doc),real=await Crivo.atlasReport(audited.model,Crivo.atlasPending(audited.cases,{}),{});assert(real.findings.length);
 context.fixture=fixture;context.report=JSON.stringify(report);context.real=JSON.stringify(real);
 await vm.runInContext(`(async()=>{
 const C=AtlasCrivo,d=AtlasEdit.parse(fixture),rows=C.normalize(JSON.parse(report)).rows,index=C.identities(d);
 assert(C.normalize(JSON.parse(real)).rows.length>0);
 assert.equal(C.suggest(rows[0].target,index).id,'I1');assert.equal(C.suggest(rows[0].target,index).strong,true);
 assert.equal(C.suggest(rows[1].target,index).id,'');assert.equal(C.suggest(rows[2].target,index).id,'');assert.equal(C.suggest(rows[3].target,index).id,'');
 assert.equal(C.suggest(rows[4].target,index).id,'I2');assert.equal(C.suggest(rows[5].target,index).id,'I3');
 const choices=[];for(const i of [0,4,5])choices.push({row:rows[i],personId:C.suggest(rows[i].target,index).id,key:await C.origin(rows[i])});
 const before=AtlasEdit.serialize(d);assert.equal(C.importSelected(d,choices).count,3);assert.equal(C.importSelected(d,choices).skipped,3);
 const after=AtlasEdit.serialize(d);assert.deepEqual([...C.identities(d)].map(([id,p])=>[id,p.comparable]),[...C.identities(AtlasEdit.parse(before))].map(([id,p])=>[id,p.comparable]));
 const tasks=AtlasStudioModel.index(d,parseAtlasGedcom(after).individuals).tasks;assert.equal(tasks.length,3);assert(tasks.some(t=>t.detail.includes('Confrontar original')&&t.status==='Aberta'));
 const conflict=AtlasEdit.parse(fixture.replace('1 EXID CCCC-DDD','1 _FSFTID ABCD-123\\n1 EXID CCCC-DDD'));assert.equal(C.suggest(rows[0].target,C.identities(conflict)).id,'');
 assert.equal(C.suggest({...rows[0].target,ambiguous:true},index).id,'');
 })()`,context);
 console.log('PASS: Crivo → Atlas real format; safe matching, multi-person/manual review, exclusions, bounded batches, repeat import, full GEDCOM preservation.');
})().catch(e=>{console.error(e);process.exit(1)});
