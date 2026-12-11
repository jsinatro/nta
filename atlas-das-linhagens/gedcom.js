'use strict';
function parseAtlasGedcom(text){
 const lines=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/),records=[];let current=null,header=false,trailer=false;
 for(const line of lines){const m=line.trim().match(/^(\d+)\s+(?:(@[^@\s]+@)\s+)?([A-Z0-9_]+)(?:\s+(.*))?$/i);if(!m)continue;
 const level=Number(m[1]),tag=m[3].toUpperCase(),value=(m[4]||'').trim();
 if(level===0){if(tag==='HEAD')header=true;if(tag==='TRLR')trailer=true;current={id:m[2]?.slice(1,-1),tag,lines:[]};records.push(current);}
 else if(current)current.lines.push({level,tag,value});}
 if(!header||!trailer)throw Error('Arquivo inválido: HEAD ou TRLR não encontrado.');
 const people=Object.create(null),families=[];
 const getYear=value=>{const matches=value.match(/(?:^|\D)(\d{4})(?!\d)/g);return matches?.length===1?Number(matches[0].match(/\d{4}/)[0]):null};
 for(const r of records){
  if(r.tag==='FAM'){families.push(r);continue;}if(r.tag!=='INDI'||!r.id)continue;
  if(people[r.id])throw Error('Identificador duplicado no GEDCOM: '+r.id);
  let p={id:r.id,name:'Nome não informado',sex:'U',birthYear:null,deathYear:null,birthDate:'',deathDate:'',birthPlace:'',deathPlace:'',place:'',fatherId:null,motherId:null,spouseIds:[],childrenIds:[],names:[],unions:[],parentFamilies:[]},event='',named=false;
  for(const {level,tag,value} of r.lines){
   if(level===1){event=tag;if(tag==='NAME'&&!named){p.name=value.replace(/\//g,' ').replace(/\s+/g,' ').trim()||p.name;named=true;}if(tag==='SEX')p.sex=value.toUpperCase();if(tag==='DEAT'&&value.toUpperCase()==='Y')p.deathRecorded=true;}
   if(level===2&&(event==='BIRT'||event==='DEAT')){
    const kind=event==='BIRT'?'birth':'death';
    if(tag==='DATE'&&!p[kind+'Date']){p[kind+'Date']=value;p[kind+'Year']=getYear(value);if(event==='DEAT'&&value)p.deathRecorded=true;}
    if(tag==='PLAC'&&!p[kind+'Place'])p[kind+'Place']=value;
   }
  }
  p.names=[...new Set(r.lines.filter(x=>x.level===1&&x.tag==='NAME').map(x=>x.value.replace(/\//g,' ').replace(/\s+/g,' ').trim()).filter(Boolean))];
  p.place=p.birthPlace||p.deathPlace;people[r.id]=p;
 }
 if(!Object.keys(people).length)throw Error('O GEDCOM não contém registros INDI.');
 const ref=v=>v.match(/^@([^@]+)@$/)?.[1],add=(p,key,id)=>{if(id&&people[id]&&!p[key].includes(id))p[key].push(id)};
 for(const fam of families){const husband=ref(fam.lines.find(x=>x.level===1&&x.tag==='HUSB')?.value||''),wife=ref(fam.lines.find(x=>x.level===1&&x.tag==='WIFE')?.value||'');const children=fam.lines.filter(x=>x.level===1&&x.tag==='CHIL').map(x=>ref(x.value)).filter(id=>people[id]);
  const family={id:fam.id||'',parents:[husband,wife].filter(id=>id&&people[id]),children,marriageDate:'',marriagePlace:''};
  let inMarriage=false;for(const x of fam.lines){if(x.level===1)inMarriage=x.tag==='MARR';else if(inMarriage&&x.level===2){if(x.tag==='DATE')family.marriageDate=x.value;if(x.tag==='PLAC')family.marriagePlace=x.value;}}
  for(const id of new Set(family.parents))people[id].unions.push(family);
  for(const id of new Set(children))people[id].parentFamilies.push(family);
  if(people[husband]&&people[wife]){add(people[husband],'spouseIds',wife);add(people[wife],'spouseIds',husband);}
  for(const child of children){if(people[husband]&&husband!==child){people[child].fatherId??=husband;add(people[husband],'childrenIds',child);}if(people[wife]&&wife!==child){people[child].motherId??=wife;add(people[wife],'childrenIds',child);}}
 }
 return {individuals:people,meta:{totalIndividuals:Object.keys(people).length,totalFamilies:families.length}};
}
function decodeAtlasGedcom(buffer){
 const bytes=new Uint8Array(buffer);let encoding='utf-8';
 if(bytes[0]===0xff&&bytes[1]===0xfe)encoding='utf-16le';else if(bytes[0]===0xfe&&bytes[1]===0xff)encoding='utf-16be';
 else if(bytes[1]===0&&bytes[3]===0)encoding='utf-16le';else if(bytes[0]===0&&bytes[2]===0)encoding='utf-16be';
 try{return new TextDecoder(encoding,{fatal:true}).decode(bytes)}catch{throw Error('Codificação não suportada. Exporte seu GEDCOM como UTF-8 ou UTF-16 e tente novamente.');}
}
