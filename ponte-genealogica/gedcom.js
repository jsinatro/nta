/* Pure conversion of FamilySearch ancestry (GEDCOM X) to GEDCOM 5.5.1. */
(function(root){
"use strict";
const list=x=>Array.isArray(x)?x:[], clean=x=>String(x??"").replace(/[\r\n\x00-\x1f]+/g," ").trim().replace(/@/g,"@@"), type=x=>String(x??"").split("/").pop();
const months="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
function date(d){
 const raw=String(d?.formal||d?.original||d||"").trim();
 const m=raw.match(/^\+?(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
 if(m&&(!m[2]||(+m[2]>=1&&+m[2]<=12))&&(!m[3]||(+m[3]>=1&&+m[3]<=31)))return [m[3]?+m[3]:"",m[2]?months[+m[2]-1]:"",m[1]].filter(Boolean).join(" ");
 const original=clean(d?.original||raw);
 if(!original||original==="[object Object]")return "";
 if(/^(?:(?:ABT|CAL|EST|BEF|AFT) )?(?:\d{1,2} )?(?:(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC) )?\d{4}$/i.test(original))return original.toUpperCase();
 return "("+original.replace(/[()]/g,"")+")";
}
function name(n){
 const form=list(n?.nameForms)[0]||{},parts=list(form.parts);
 const given=parts.filter(p=>type(p.type)==="Given").map(p=>clean(p.value)).join(" ");
 const surname=parts.filter(p=>type(p.type)==="Surname").map(p=>clean(p.value)).join(" ");
 const full=clean(form.fullText||n?.fullText||"").replace(/\//g," ");
 if(surname){return (given?given+" ":"")+"/"+surname.replace(/\//g," ")+"/";}
 return full;
}
function parse(data,{includeLiving=false,rootId="",demo=false}={}){
 const persons=new Map(),slots=new Map(),warnings=[];
 for(const p of list(data?.persons)){
  const id=String(p?.id||"").trim();if(!id)continue;
  if(!persons.has(id))persons.set(id,p);
  else{const old=persons.get(id);if(list(p.facts).length>list(old.facts).length)persons.set(id,p);}
  for(const pos of String(p.display?.ascendancyNumber||"").match(/\d+/g)||[]){const n=Number(pos);if(Number.isSafeInteger(n)&&n>0&&n<=1023){if(slots.has(n)&&slots.get(n)!==id){warnings.push("Posição de ascendência ambígua: "+n);continue;}slots.set(n,id);}}
 }
 if(rootId&&!slots.has(1)&&persons.has(rootId))slots.set(1,rootId);
 if(!slots.has(1))throw Error("A resposta não contém a pessoa central da árvore.");
 if(!persons.size)throw Error("Nenhuma pessoa encontrada.");
 // Only persons situated in the returned pedigree, not unrelated API records.
 const ordered=[...new Set([...slots].sort((a,b)=>a[0]-b[0]).map(x=>x[1]))];
 const ids=new Map(ordered.map((id,i)=>[id,"@I"+(i+1)+"@"]));
 const groups=new Map(),familyRefs=new Map(ordered.map(id=>[id,{asChild:[],asParent:[]}]));
 for(const [pos,child] of [...slots].sort((a,b)=>a[0]-b[0])){
  let father=slots.get(pos*2),mother=slots.get(pos*2+1);
  if(father===child||mother===child||father&&father===mother){warnings.push("Vínculo circular ou ambíguo ignorado na posição "+pos);continue;}
  if(!father&&!mother)continue;
  const key=father&&mother?JSON.stringify([father,mother]):JSON.stringify([father||null,mother||null,child]);
  if(!groups.has(key))groups.set(key,{father,mother,children:new Set()});groups.get(key).children.add(child);
 }
 const families=[...groups.values()].map((f,i)=>({...f,id:"@F"+(i+1)+"@"}));
 for(const f of families){for(const id of [f.father,f.mother].filter(Boolean))familyRefs.get(id).asParent.push(f.id);for(const id of f.children)familyRefs.get(id).asChild.push(f.id);}
 const lines=["0 HEAD","1 SOUR NTA-PONTE","2 NAME Ponte Genealogica","2 VERS 1.0","1 GEDC","2 VERS 5.5.1","2 FORM LINEAGE-LINKED","1 CHAR UTF-8","1 LANG Portuguese","1 SUBM @SUB1@","0 @SUB1@ SUBM","1 NAME Exportacao local NTA"];
 const preview=[];let hidden=0;
 function event(tag,f,when,where){
  const d=date(f?.date||when),p=clean(f?.place?.original||f?.place?.normalized?.[0]?.value||where);
  lines.push("1 "+tag+(tag==="DEAT"&&!d&&!p?" Y":""));if(d)lines.push("2 DATE "+d);if(p)lines.push("2 PLAC "+p);
 }
 for(const id of ordered){
  const p=persons.get(id),facts=list(p.facts),deceased=p.living===false||facts.some(f=>type(f.type)==="Death"||type(f.type)==="Burial"),redacted=!includeLiving&&!deceased;
  lines.push("0 "+ids.get(id)+" INDI");
  const names=list(p.names).map(name).filter(Boolean), display=clean(p.display?.name||"");
  const primary=redacted?"Pessoa privada / /":names[0]||display||"Nome desconhecido";
  lines.push("1 NAME "+primary);if(redacted){hidden++;}else{
   for(const alt of [...new Set(names.slice(1))])if(alt!==primary)lines.push("1 NAME "+alt);
   const sex=type(p.gender?.type||p.display?.gender);if(sex==="Male"||sex==="M")lines.push("1 SEX M");else if(sex==="Female"||sex==="F")lines.push("1 SEX F");
   const eventTags={Birth:"BIRT",Death:"DEAT",Christening:"CHR",Baptism:"BAPM",Burial:"BURI",Residence:"RESI",Occupation:"OCCU",Immigration:"IMMI",Emigration:"EMIG"};
   const seen=new Set();for(const f of facts){let k=type(f.type),tag=eventTags[k];if(!tag)continue;seen.add(k);if(tag==="OCCU"){if(f.value){lines.push("1 OCCU "+clean(f.value));const d=date(f.date);if(d)lines.push("2 DATE "+d);const place=clean(f.place?.original);if(place)lines.push("2 PLAC "+place);}continue;}event(tag,f);}
   for(const [k,tag,d,pn] of [["Birth","BIRT","birthDate","birthPlace"],["Death","DEAT","deathDate","deathPlace"]])if(!seen.has(k)&&(p.display?.[d]||p.display?.[pn]||k==="Death"&&deceased))event(tag,null,p.display?.[d],p.display?.[pn]);
   lines.push("1 REFN "+clean(id),"2 TYPE "+(demo?"NTA demonstracao":"FamilySearch"),"1 _FSFTID "+clean(id));if(!demo){lines.push("1 SOUR @S1@","2 PAGE https://www.familysearch.org/tree/person/details/"+encodeURIComponent(id));}
  }
  const refs=familyRefs.get(id);for(const f of refs.asChild)lines.push("1 FAMC "+f);for(const f of refs.asParent)lines.push("1 FAMS "+f);
  preview.push({name:redacted?"Pessoa privada":display||primary.replace(/\//g,"").trim(),id:redacted?"":id});
 }
 for(const f of families){lines.push("0 "+f.id+" FAM");if(f.father)lines.push("1 HUSB "+ids.get(f.father));if(f.mother)lines.push("1 WIFE "+ids.get(f.mother));for(const c of f.children)lines.push("1 CHIL "+ids.get(c));}
 if(!demo)lines.push("0 @S1@ SOUR","1 TITL FamilySearch Family Tree","1 PUBL Recorte da API oficial, consultado em "+new Date().toISOString().slice(0,10));
 lines.push("0 TRLR");
 return {gedcom:lines.join("\r\n")+"\r\n",persons:ordered.length,families:families.length,hidden,preview,warnings};
}
function example(generations=4){
 const people=[[1,"D1","Caio /Vale das Estrelas/","Male","1971","","Vila Imaginária, País Fictício"],[2,"D2","Dário /Vale das Estrelas/","Male","1944","","Vila Imaginária, País Fictício"],[3,"D3","Célia /Vale das Estrelas/","Female","1942","","Vila Imaginária, País Fictício"],[4,"D4","Flávio /Vale das Estrelas/","Male","1915","1985","Vila Imaginária, País Fictício"],[5,"D5","Elisa /Lago de Vidro/","Female","1916","1986","Vila Imaginária, País Fictício"],[6,"D6","Hélio /Lago de Vidro/","Male","1914","1984","Vila Imaginária, País Fictício"],[7,"D7","Gaia /Lago de Vidro/","Female","1915","1985","Vila Imaginária, País Fictício"],[8,"D8","Júlio /Lago de Vidro/","Male","1888","1958","Vila Imaginária, País Fictício"],[9,"D9","Iara /Monte da Lua/","Female","1886","1956","Vila Imaginária, País Fictício"],[10,"D10","Nilo /Monte da Lua/","Male","1887","1957","Vila Imaginária, País Fictício"],[11,"D11","Lívia /Monte da Lua/","Female","1888","1958","Vila Imaginária, País Fictício"],[12,"D12","Rui /Monte da Lua/","Male","1886","1956","Vila Imaginária, País Fictício"],[13,"D13","Nara /Bosque Celeste/","Female","1887","1957","Vila Imaginária, País Fictício"],[14,"D14","Tadeu /Bosque Celeste/","Male","1888","1958","Vila Imaginária, País Fictício"],[15,"D15","Rosa /Bosque Celeste/","Female","1886","1956","Vila Imaginária, País Fictício"],[16,"D16","Xavier /Bosque Celeste/","Male","1859","1929","Vila Imaginária, País Fictício"],[17,"D17","Aurora /Jardim Lunar/","Female","1860","1930","Vila Imaginária, País Fictício"],[18,"D18","Dário /Jardim Lunar/","Male","1858","1928","Vila Imaginária, País Fictício"],[19,"D19","Célia /Jardim Lunar/","Female","1859","1929","Vila Imaginária, País Fictício"],[20,"D20","Flávio /Jardim Lunar/","Male","1860","1930","Vila Imaginária, País Fictício"],[21,"D21","Elisa /Rio de Prata/","Female","1858","1928","Vila Imaginária, País Fictício"],[22,"D22","Hélio /Rio de Prata/","Male","1859","1929","Vila Imaginária, País Fictício"],[23,"D23","Gaia /Rio de Prata/","Female","1860","1930","Vila Imaginária, País Fictício"],[24,"D24","Júlio /Rio de Prata/","Male","1858","1928","Vila Imaginária, País Fictício"],[25,"D25","Iara /Vila das Nuvens/","Female","1859","1929","Vila Imaginária, País Fictício"],[26,"D26","Nilo /Vila das Nuvens/","Male","1860","1930","Vila Imaginária, País Fictício"],[27,"D27","Lívia /Vila das Nuvens/","Female","1858","1928","Vila Imaginária, País Fictício"],[28,"D28","Rui /Vila das Nuvens/","Male","1859","1929","Vila Imaginária, País Fictício"],[29,"D29","Nara /Ponte de Cristal/","Female","1860","1930","Vila Imaginária, País Fictício"],[30,"D30","Tadeu /Ponte de Cristal/","Male","1858","1928","Vila Imaginária, País Fictício"],[31,"D31","Rosa /Ponte de Cristal/","Female","1859","1929","Vila Imaginária, País Fictício"],[32,"D32","Xavier /Ponte de Cristal/","Male","1832","1902","Vila Imaginária, País Fictício"],[33,"D33","Aurora /Vale das Estrelas/","Female","1830","1900","Vila Imaginária, País Fictício"],[34,"D34","Dário /Vale das Estrelas/","Male","1831","1901","Vila Imaginária, País Fictício"],[35,"D35","Célia /Vale das Estrelas/","Female","1832","1902","Vila Imaginária, País Fictício"],[36,"D36","Flávio /Vale das Estrelas/","Male","1830","1900","Vila Imaginária, País Fictício"],[37,"D37","Elisa /Lago de Vidro/","Female","1831","1901","Vila Imaginária, País Fictício"],[38,"D38","Hélio /Lago de Vidro/","Male","1832","1902","Vila Imaginária, País Fictício"],[39,"D39","Gaia /Lago de Vidro/","Female","1830","1900","Vila Imaginária, País Fictício"],[40,"D40","Júlio /Lago de Vidro/","Male","1831","1901","Vila Imaginária, País Fictício"],[41,"D41","Iara /Monte da Lua/","Female","1832","1902","Vila Imaginária, País Fictício"],[42,"D42","Nilo /Monte da Lua/","Male","1830","1900","Vila Imaginária, País Fictício"],[43,"D43","Lívia /Monte da Lua/","Female","1831","1901","Vila Imaginária, País Fictício"],[44,"D44","Rui /Monte da Lua/","Male","1832","1902","Vila Imaginária, País Fictício"],[45,"D45","Nara /Bosque Celeste/","Female","1830","1900","Vila Imaginária, País Fictício"],[46,"D46","Tadeu /Bosque Celeste/","Male","1831","1901","Vila Imaginária, País Fictício"],[47,"D47","Rosa /Bosque Celeste/","Female","1832","1902","Vila Imaginária, País Fictício"],[48,"D48","Xavier /Bosque Celeste/","Male","1830","1900","Vila Imaginária, País Fictício"],[49,"D49","Aurora /Jardim Lunar/","Female","1831","1901","Vila Imaginária, País Fictício"],[50,"D50","Dário /Jardim Lunar/","Male","1832","1902","Vila Imaginária, País Fictício"],[51,"D51","Célia /Jardim Lunar/","Female","1830","1900","Vila Imaginária, País Fictício"],[52,"D52","Flávio /Jardim Lunar/","Male","1831","1901","Vila Imaginária, País Fictício"],[53,"D53","Elisa /Rio de Prata/","Female","1832","1902","Vila Imaginária, País Fictício"],[54,"D54","Hélio /Rio de Prata/","Male","1830","1900","Vila Imaginária, País Fictício"],[55,"D55","Gaia /Rio de Prata/","Female","1831","1901","Vila Imaginária, País Fictício"],[56,"D56","Júlio /Rio de Prata/","Male","1832","1902","Vila Imaginária, País Fictício"],[57,"D57","Iara /Vila das Nuvens/","Female","1830","1900","Vila Imaginária, País Fictício"],[58,"D58","Nilo /Vila das Nuvens/","Male","1831","1901","Vila Imaginária, País Fictício"],[59,"D59","Lívia /Vila das Nuvens/","Female","1832","1902","Vila Imaginária, País Fictício"],[60,"D60","Rui /Vila das Nuvens/","Male","1830","1900","Vila Imaginária, País Fictício"],[61,"D61","Nara /Ponte de Cristal/","Female","1831","1901","Vila Imaginária, País Fictício"],[62,"D62","Tadeu /Ponte de Cristal/","Male","1832","1902","Vila Imaginária, País Fictício"],[63,"D63","Rosa /Ponte de Cristal/","Female","1830","1900","Vila Imaginária, País Fictício"]];
 return {persons:people.filter(([pos])=>pos<2**(Number(generations)+1)).map(([pos,id,n,sex,b,d,place])=>({id,living:!d,gender:{type:"http://gedcomx.org/"+sex},names:[{nameForms:[{fullText:n.replace(/\//g,""),parts:[{type:"http://gedcomx.org/Given",value:n.split("/")[0].trim()},{type:"http://gedcomx.org/Surname",value:n.split("/")[1]||""}]}]}],facts:[...(b?[{type:"http://gedcomx.org/Birth",date:{formal:"+"+b},place:{original:place}}]:[]),...(d?[{type:"http://gedcomx.org/Death",date:{formal:"+"+d}}]:[])],display:{name:n.replace(/\//g,""),ascendancyNumber:String(pos)}}))};
}
const api={parse,date,example};if(typeof module!=="undefined")module.exports=api;else root.PonteGEDCOM=api;
})(globalThis);
