'use strict';
const assert=require('node:assert/strict'), C=require('../engine');
const raw='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Ana /Vale/\n1 FAMC @F1@\n1 BIRT\n2 DATE 1900\n2 SOUR @S1@\n3 PAGE 5\n0 @I2@ INDI\n1 NAME Pedro /Vale/\n1 FAMS @F1@\n0 @F1@ FAM\n1 HUSB @I2@\n1 CHIL @I1@\n0 @S1@ SOUR\n1 TITL Livro fictício\n0 TRLR\n';
const d=C.parse(raw), edit=(op)=>C.editorial(d,op,'Documento fictício conferido');
const n=edit({kind:'name',id:'@I1@',path:[0],name:'Ana Maria /Vale/',type:'BIRTH',nick:'Aninha'});
assert.equal(C.nameProfile(C.index(n).get('@I1@'))[0].nick[0],'Aninha');
const p=edit({kind:'pedigree',id:'@I1@',family:'@F1@',pedigree:'ADOPTED',status:'PROVEN'});
assert.equal(C.model(p).bio.get('@I1@').length,0);
const a=edit({kind:'association',id:'@I1@',person:'@I2@',role:'Testemunha',sourcePath:[2,1]});
assert.equal(C.refs(C.index(a).get('@I1@'),'ASSO')[0],'@I2@');
const t=edit({kind:'citation',id:'@I1@',path:[2,1],target:'@I2@',destination:[],move:true});
assert.equal(C.sourceInfo(C.model(t),C.index(t).get('@I1@')).length,0);
assert.equal(C.sourceInfo(C.model(t),C.index(t).get('@I2@'))[0].page,'5');
for(const x of [n,p,a,t]){assert.equal(C.validate(C.parse(C.serialize(x))).length,0);assert.equal(C.serialize(C.applyPatch(x,C.recordPatch(d,x),false)),raw);}
assert.throws(()=>edit({kind:'association',id:'@I1@',person:'@I1@',role:'Padrinho'}));
assert.equal(C.serialize(d),raw);
console.log('PASS: editorial transactions and undo');
