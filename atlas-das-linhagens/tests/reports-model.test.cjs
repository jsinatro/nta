'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../reports-model.js'),C=require('../../crivo-genealogico/engine.js');
const head='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n',tail='0 TRLR\n';
const g=head+`0 @A@ INDI
1 NAME Pessoa /Alvo/
1 BIRT
2 DATE 20 MAY 1900
1 DEAT Y
1 FAMC @F1@
1 FAMS @F2@
0 @B@ INDI
1 NAME Genitor /Falecido/
1 DEAT
2 DATE 1940
1 FAMS @F1@
1 FAMC @F3@
0 @C@ INDI
1 NAME Genitora /Sem Óbito/
1 FAMS @F1@
0 @D@ INDI
1 NAME Descendente /Sem Óbito/
1 FAMC @F2@
0 @E@ INDI
1 NAME Ancestral /Falecido/
1 DEAT Y
1 FAMS @F3@
1 FAMC @F4@
0 @G@ INDI
1 NAME Ancestral /Distante/
1 DEAT Y
1 FAMS @F4@
0 @Z@ INDI
1 NAME Pessoa /Restrita/
1 DEAT Y
1 RESN privacy
1 FAMS @F2@
0 @F1@ FAM
1 HUSB @B@
1 WIFE @C@
1 CHIL @A@
0 @F2@ FAM
1 HUSB @A@
1 WIFE @Z@
1 CHIL @D@
0 @F3@ FAM
1 HUSB @E@
1 CHIL @B@
0 @F4@ FAM
1 HUSB @G@
1 CHIL @E@
`+tail;
test('default deceased-only never contains living, protected names or hidden marriage details',()=>{
 const m=M.make(C,g,'A',{type:'gift',depth:7}),html=M.render(m);
 assert.match(html,/Genitor Falecido/);
 assert.doesNotMatch(html,/Genitora Sem Óbito|Descendente Sem Óbito|Pessoa Restrita/);
 assert.equal(m.hidden,3);assert.ok(m.ancestry.length>1);
});
test('private mode includes unknown-death relatives but not RESN',()=>{
 const m=M.make(C,g,'A',{type:'gift',include:true,depth:5}),html=M.render(m);
 assert.match(html,/Genitora Sem Óbito/);assert.match(html,/Descendente Sem Óbito/);assert.doesNotMatch(html,/Pessoa Restrita/);
 assert.match(html,/Uso privado/);assert.match(html,/20 mai 1900/);
});
test('living root requires explicit private mode',()=>{
 assert.throws(()=>M.make(C,g,'D'),/privacidade/);assert.equal(M.make(C,g,'D',{include:true}).root.name,'Descendente Sem Óbito');
 assert.throws(()=>M.make(C,g,'Z',{include:true}),/privacidade/);
});
test('depth and descendant topology, even when root deceased',()=>{
 const m=M.make(C,g,'A',{type:'ancestors',depth:2});assert.equal(m.persons.length,2);
 const d=M.make(C,g,'A',{type:'descendants',include:true});assert.equal(d.descendants[0].children[0].p.id,'D');
});
test('disproven and multiple origin records are not converted into facts',()=>{
 const h=g.replace('1 FAMC @F1@','1 FAMC @F1@\n2 STAT disproven');
 assert.equal(M.make(C,h,'A',{type:'ancestors',include:true}).persons.length,1);
 const h2=g.replace('1 FAMC @F1@','1 FAMC @F1@\n1 FAMC @F5@').replace('1 FAMS @F4@','1 FAMS @F4@\n1 FAMS @F5@').replace(tail,'0 @F5@ FAM\n1 HUSB @G@\n1 CHIL @A@\n'+tail);
 const m=M.make(C,h2,'A',{type:'ancestors',include:true});assert.equal(m.persons.length,1);assert.match(m.warnings.join(' '),/concorrentes/);
});
test('non-reciprocal origin and cycles do not expand without limit',()=>{
 const bad=g.replace('1 FAMS @F1@\n1 FAMC @F3@','1 FAMC @F3@');
 assert.equal(M.make(C,bad,'A',{type:'ancestors'}).persons.length,1);
 const cyc=g.replace('1 FAMS @F4@','1 FAMS @F4@\n1 FAMC @F5@').replace('1 FAMS @F2@','1 FAMS @F2@\n1 FAMS @F5@').replace(tail,'0 @F5@ FAM\n1 HUSB @A@\n1 CHIL @G@\n'+tail);
 const m=M.make(C,cyc,'A',{type:'ancestors',depth:10});assert.match(m.warnings.join(' '),/Ciclo/);assert.ok(m.ancestry.length<6);
});
test('private living markers and contradictory death not published in default report',()=>{
 for(const mark of ['1 DEAT N','1 _LIVING Y','1 _NEXO_PRIVACY Y','1 _NEXO_ALT DEAT N','1 RESN privacy']){
   const change=g.replace('1 NAME Genitor /Falecido/','1 NAME Genitor /Falecido/\n'+mark);
   assert.doesNotMatch(M.render(M.make(C,change,'A',{type:'ancestors'})),/Genitor Falecido/);
 }
});
test('audit redacts protected relatives and untrusted descriptions; HTML escapes names',()=>{
 const audit={byPerson:new Map([['A',[{type:'Data divergente',level:'Alta',desc:'Genitora Sem Óbito',peopleIds:['A','C']},{type:'Nascimento',level:'Atenção',desc:'<script>bad</script>',peopleIds:['A']}]]])};
 const pub=M.render(M.make(C,g,'A',{type:'audit'},audit));assert.doesNotMatch(pub,/Genitora Sem Óbito|<script>|Data divergente/);assert.match(pub,/Nascimento/);
 const priv=M.render(M.make(C,g.replace('Pessoa /Alvo/','<img onerror=alert(1)> /Alvo/'),'A',{type:'audit',include:true},audit));assert.match(priv,/&lt;img/);assert.doesNotMatch(priv,/<img onerror|<script>/);
});
