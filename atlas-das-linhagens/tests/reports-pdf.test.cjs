'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const PDF=require('../reports-pdf.js'),brand=require('../reports-brand.js');
const person={id:'1',name:'Álvaro Fictício',birth:[{date:'1900',place:'Barbalha'}],death:[{date:'1980',place:''}],burial:[],dead:true};
const data={type:'gift',root:person,persons:[person],include:true,depth:3,ancestry:[{level:0,columns:[[{p:person,slot:0}],[],[]]}],descendants:[],families:[],alerts:[],warnings:[],reviewed:false,hidden:0};
test('PDF portrait with official image, fonts, page tree and 18 form widgets',()=>{
 const pdf=Buffer.from(PDF.create(data,brand,{generated:'15/12/2026'})).toString('latin1');
 assert.ok(pdf.startsWith('%PDF-1.7'));
 assert.match(pdf,/\/MediaBox \[0 0 595.28 841.89\]/);
 assert.match(pdf,/\/Subtype \/Image/);assert.match(pdf,/\/FontFile2/);
 assert.match(pdf,/\/AcroForm/);assert.equal([...pdf.matchAll(/\/Subtype \/Widget/g)].length,18);
 assert.match(pdf,/\/NeedAppearances false/);
 const start=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(start,start+4),'xref');
 assert.match(pdf,/ENDOGAMIA BARBALHENSE/);assert.match(pdf,/endogamiabarbalhense.com.br/);
});
test('optional forms can be excluded and Unicode is not silently corrupted',()=>{
 const pdf=Buffer.from(PDF.create({...data,form:false},brand)).toString('latin1');
 assert.doesNotMatch(pdf,/\/Subtype \/Widget/);
 assert.throws(()=>PDF.create({...data,root:{...person,name:'名前'}},brand),/caracteres/);
});
test('only people selected by the report model appear in PDF (no hidden individual IDs)',()=>{
 const pdf=Buffer.from(PDF.create(data,brand)).toString('latin1');
 assert.match(pdf,/R001/);assert.doesNotMatch(pdf,/@I1@/);
});
const Model=require('../reports-model.js');
test('ascendência sobe; descendência desce nas coordenadas reais do PDF',()=>{
 const root={...person,id:'root',name:'Pessoa Raiz'},parent={...person,id:'parent',name:'Pessoa Pai'},grand={...person,id:'grand',name:'Pessoa Avo'};
 const common={...data,root,persons:[root,parent,grand],form:false,families:[],ancestry:[]};
 const y=(pdf,name)=>{const re=new RegExp('BT /F2 10[.]4 Tf [^\\n]+? 1 0 0 1 [0-9.]+ ([0-9.]+) Tm \\('+name+'\\) Tj ET');const m=pdf.match(re);assert.ok(m,name);return Number(m[1])};
 const asc=Buffer.from(PDF.create({...common,type:'ancestors',ancestry:[{level:0,columns:[[{p:root,slot:0}],[{p:parent,slot:0}],[{p:grand,slot:0}]]}]},brand)).toString('latin1');
 assert.ok(y(asc,'Pessoa Raiz')<y(asc,'Pessoa Pai')&&y(asc,'Pessoa Pai')<y(asc,'Pessoa Avo'));
 const descendants=[{p:root,level:0,children:[{p:parent}]},{p:parent,level:1,children:[{p:grand}]}];
 const down=Buffer.from(PDF.create({...common,type:'descendants',descendants,descendantLayout:Model.descendantPanels(descendants)},brand)).toString('latin1');
 assert.ok(y(down,'Pessoa Raiz')>y(down,'Pessoa Pai')&&y(down,'Pessoa Pai')>y(down,'Pessoa Avo'));
 const ascHtml=Model.render({...common,type:'ancestors',ancestry:[{level:0,columns:[[{p:root,slot:0}],[{p:parent,slot:0}],[{p:grand,slot:0}]]}]});
 assert.ok(ascHtml.indexOf('<strong>Pessoa Avo</strong>')<ascHtml.indexOf('<strong>Pessoa Pai</strong>')&&ascHtml.indexOf('<strong>Pessoa Pai</strong>')<ascHtml.indexOf('<strong>Pessoa Raiz</strong>'));
 const descHtml=Model.render({...common,type:'descendants',descendants});
 assert.ok(descHtml.indexOf('<strong>Pessoa Raiz</strong>')<descHtml.indexOf('<strong>Pessoa Pai</strong>')&&descHtml.indexOf('<strong>Pessoa Pai</strong>')<descHtml.indexOf('<strong>Pessoa Avo</strong>'));
});
test('descendência extensa preserva todos os filhos/netos e continua em novos painéis',()=>{
 const p=id=>({...person,id,name:'Pessoa '+id}),root=p('r'),cs=Array.from({length:6},(_,i)=>p('c'+i)),gs=Array.from({length:7},(_,i)=>p('g'+i)),gg=p('bisneto');
 const rows=[{p:root,level:0,children:cs.map(p=>({p}))},{p:cs[0],level:1,children:gs.map(p=>({p}))},{p:gs[0],level:2,children:[{p:gg}]}];
 const panels=Model.descendantPanels(rows);
 assert.ok(panels.length>2&&panels.every(x=>x.slots<=4&&x.layers.length<=3));
 const ids=new Set(panels.flatMap(x=>x.layers.flatMap(a=>a.map(z=>z.p.id))));
 for(const p of [root,...cs,...gs,gg])assert.ok(ids.has(p.id),p.id);
 for(const panel of panels)for(let j=1;j<panel.layers.length;j++)for(const z of panel.layers[j])assert.ok(panel.layers[j-1][z.parent],z.p.id);
 assert.ok(panels.some(x=>x.layers[0][0].p.id===gs[0].id&&x.layers[1][0].p.id===gg.id));
});
test('ficha de pesquisa independente do GEDCOM, três páginas em retrato e campos de colaboração',()=>{
 const pdf=Buffer.from(PDF.createIntake('Pessoa Fictícia',brand)).toString('latin1');
 assert.match(pdf,/\/Count 3 /);
 assert.equal([...pdf.matchAll(/\/Subtype \/Widget/g)].length,26);
 assert.match(pdf,/\/T \(avo_paterno_nome\)/);assert.match(pdf,/\/T \(proprio_nome\)/);
 assert.match(pdf,/\/T \(outros_parentes\)/);assert.match(pdf,/\/T \(fontes\)/);
 assert.match(pdf,/USO FAMILIAR PRIVADO/);assert.doesNotMatch(pdf,/R001|@I1@/);
 const y=name=>Number(pdf.match(new RegExp('\\/T \\('+name+'\\).*?\\/Rect \\[\\d+(?:\\.\\d+)? (\\d+(?:\\.\\d+)?)'))[1]);
 assert.ok(y('avo_paterno_nome')>y('pai_nome')&&y('pai_nome')>y('proprio_nome'));
 const generic=Buffer.from(PDF.createIntake('',brand)).toString('latin1');
 assert.match(generic,/Em busca das suas ra/);
});
test('diagramas preservam datas completas, locais, datas parciais e distinção entre óbito e sepultamento',()=>{
 const root={...person,name:'Pessoa Raiz',birth:[{date:'30 de outubro de 1918',place:'Cidade Natal, Ceará, Brasil'}],death:[{date:'2000',place:''}]};
 const parent={...person,id:'parent',name:'Pessoa Pai',birth:[{date:'aproximadamente 1880',place:''}],death:[],burial:[{date:'1 MAI 1977',place:'Cidade Sepultura'}]};
 const tree={...data,root,persons:[root,parent],ancestry:[{columns:[[{p:root,slot:0}],[{p:parent,slot:0}],[]]}],form:false};
 const pdf=Buffer.from(PDF.create(tree,brand)).toString('latin1');
 assert.match(pdf,/30\/10\/1918/);assert.match(pdf,/Cidade Natal/);assert.match(pdf,/2000/);assert.match(pdf,/aproximadamente 1880/);assert.match(pdf,/01\/05\/1977/);assert.match(pdf,/Cidade Sepultura/);assert.match(pdf,/Local n\\343o informado/);
 const html=Model.render(tree);assert.match(html,/30 de outubro de 1918/);assert.match(html,/Cidade Natal/);assert.match(html,/Cidade Sepultura/);
});
test('modelo genérico é reproduzível sem destinatário nem GEDCOM',()=>{
 const a=PDF.createIntake('',brand,{generated:'15/12/2026'}),b=PDF.createIntake(undefined,brand,{generated:'15/12/2026'});
 assert.deepEqual(a,b);assert.doesNotMatch(Buffer.from(a).toString('latin1'),/Aline Saraiva|Vicente Daniel/);
});
