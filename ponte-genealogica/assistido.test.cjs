const assert=require('node:assert/strict'),{inspect,validId}=require('./assistido.js');
const ged='0 HEAD\n1 SOUR RootsMagic\n2 VERS 12.0\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Pessoa /Ficticia/\n0 @F1@ FAM\n1 HUSB @I1@\n0 TRLR\n';
let n=0;const check=(v,t)=>{assert.ok(v,t);console.log('PASS',t);n++};
check(validId(' abcd-123 ')&&!validId('https://example.com')&&!validId(''),'validated ID, no URL injection');
let r=inspect(new Uint8Array(Buffer.from(ged)));check(r.people===1&&r.families===1&&r.version==='5.5.1','GEDCOM version not application version');
r=inspect(new Uint8Array(Buffer.concat([Buffer.from([255,254]),Buffer.from(ged,'utf16le')])));check(r.people===1&&r.families===1,'UTF-16 LE with BOM');
r=inspect(new Uint8Array(Buffer.from(ged.replace('@F1@ FAM','@I1@ FAM'))));check(r.warning&&r.duplicate===1,'duplicate id warning');
for(const [t,v] of [['empty',''],['not GEDCOM','<html>fake</html>'],['missing trailer',ged.replace('0 TRLR','')],['missing people',ged.replace('@I1@ INDI','@I1@ NOTE')]]){let failed=false;try{inspect(new Uint8Array(Buffer.from(v)))}catch{failed=true}check(failed,t+' rejected')}
check(inspect(new Uint8Array(Buffer.from(ged.replace('5.5.1','7.0').replace('1 CHAR UTF-8\n','')))).version==='7.0','GEDCOM 7 detected');
console.log('TOTAL',n)
