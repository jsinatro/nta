'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const c=vm.createContext({assert,console,crypto:require('node:crypto').webcrypto,TextEncoder,Uint8Array,localStorage:{getItem:()=>null,setItem(){}}});
for(const file of ['gedcom.js','editor-model.js','sources-model.js','studio-model.js','crivo-model.js','preserve.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),c,{filename:file});
c.fixture=`0 HEAD
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Ana /Teste/
1 _FSFTID ABCD-123
1 BIRT
2 DATE 1900
1 NOTE Fonte original
0 @I2@ INDI
1 NAME Bruno /Teste/
0 @I3@ INDI
1 NAME Ana /Diferente/
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I1@
0 TRLR
`;
(async()=>{
 await vm.runInContext(`(async()=>{
 const d=AtlasEdit.parse(fixture),C=AtlasCrivo;
 const report={format:C.FORMAT,version:1,findings:[
 {id:'A-1',person:{id:'I1',name:'Ana Teste',fs:'ABCD-123'},title:'Data conflitante',type:'Contradição',status:'deferred',description:'Dois documentos divergentes',reason:'Buscar livro de batismo',where:'Arquivo',priority:'Alta'},
 {id:'A-2',person:{id:'I3',name:'Pessoa diferente'},title:'Documento ausente',status:'pending',description:'Verificar documento'},
 {id:'A-3',person:{id:'I2',name:'Bruno Teste'},title:'Vínculo',status:'investigated',reason:'Revisado sem conclusão'}
 ]};
 const parsed=C.normalize(report),ident=C.identities(d);assert.equal(C.suggest(parsed.rows[0].target,ident).id,'I1');assert.equal(C.suggest(parsed.rows[1].target,ident).id,'');assert.equal(C.suggest(parsed.rows[2].target,ident).id,'I2');
 assert.equal(C.suggest({id:'I1',name:'Ana Teste',fs:'WRONG-1'},ident).id,'');
 const row=parsed.rows[0],key=await C.origin(row);assert.equal(key.length,64);
 const result=C.importSelected(d,[{row,personId:'I1',key}]);assert.equal(result.count,1);
 assert.equal(C.importSelected(d,[{row,personId:'I1',key}]).skipped,1);
 const s=AtlasEdit.serialize(d);assert(s.includes('2 DATE 1900'));assert(s.includes('1 NOTE Fonte original'));assert(s.includes('1 HUSB @I2@'));assert(!s.includes('Documento ausente'));
 const idx=AtlasStudioModel.index(d,parseAtlasGedcom(s).individuals),t=idx.tasks[0];assert.equal(t.origin,key);assert.equal(t.status,'Aberta');assert(t.detail.includes('Buscar livro de batismo'));AtlasStudioModel.saveTask(d,'I1',t.id,{...t,status:'Resolvida'});assert(C.existing(d).has('I1:'+key));
 const legacy=C.normalize({format:'NTA-REVIEW-2',working:fixture,decisions:[['I1|birth|missing',{status:'deferred',reason:'Pesquisar',id:'@I1@',type:'Nascimento',desc:'Divergência'}],['F1|family|x',{status:'investigated',reason:'Sem prova',id:'F1',type:'Família',desc:'Vínculo'}]],history:[],redo:[]});
 assert.equal(legacy.source,'Prisma');assert.equal(C.suggest(legacy.rows[0].target,ident,legacy.rows[0]).id,'I1');assert.equal(C.suggest(legacy.rows[1].target,ident,legacy.rows[1]).id,'');assert.equal(C.task(legacy.rows[1]).status,'Em andamento');assert(C.legacyDuplicate([{person:'I1',title:legacy.rows[0].legacyTitle,detail:legacy.rows[0].legacyDetail}],'I1',legacy.rows[0]));
 assert.throws(()=>C.normalize({format:C.FORMAT,version:2,findings:[]}),/Formato/);assert.throws(()=>C.normalize({...report,findings:[report.findings[0],report.findings[0]]}),/duplicado/);
 const P=AtlasPreserve,p={enabled:true,every:5,keep:3},now=1000000000,item={id:'tree',revision:6,bytes:new Uint8Array(10),original:new Uint8Array(10),media:[{bytes:new Uint8Array(40)}]};
 assert.equal(P.plan([],item,p,now).size,60);assert.equal(P.plan([{id:'tree:5',revision:5,at:now,size:10}],item,p,now).add,false);
 assert.equal(P.plan([{id:'tree:1',revision:1,at:now,size:10}],item,p,now).add,true);
 assert.equal(P.plan([{id:'tree:5',revision:5,at:now-86400001,size:10}],item,p,now).add,true);
 const rotate=P.plan([{id:'v5',revision:5,at:now,size:10},{id:'v4',revision:4,at:now,size:10},{id:'v3',revision:3,at:now,size:10}],item,p,now,true);assert.equal(rotate.remove[0],'v3');
 assert.equal(P.plan([],item,{...p,enabled:false},now).add,false);assert.equal(P.plan([{id:'v6',revision:6,at:now,size:10}],item,p,now,true).add,false);
 })()`,c);
 console.log('Crivo/Prisma: validação, identidade, deduplicação, preservação; checkpoints: frequência, limites e rotação aprovados.');
})().catch(e=>{console.error(e);process.exit(1)});
