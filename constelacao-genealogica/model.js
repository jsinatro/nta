(function(root){
"use strict";
const ref=v=>String(v||"").match(/^@([^@]+)@$/)?.[1]||null, uniq=a=>[...new Set(a)], year=v=>String(v||"").match(/\b\d{4}\b/)?.[0]||"";
function decode(buffer){const b=new Uint8Array(buffer);let enc="utf-8";if(b[0]===255&&b[1]===254)enc="utf-16le";else if(b[0]===254&&b[1]===255)enc="utf-16be";else if(b[1]===0&&b[3]===0)enc="utf-16le";else if(b[0]===0&&b[2]===0)enc="utf-16be";try{return new TextDecoder(enc,{fatal:true}).decode(b)}catch{throw Error("Codificação não suportada. Exporte o GEDCOM como UTF-8 ou UTF-16.")}}
function parse(text){
 const persons=new Map(),families=new Map(),recs=[];let cur=null,head=false,trail=false;
 for(const l of String(text).replace(/^\uFEFF/,"").split(/\r\n|\n|\r/)){const m=l.trim().match(/^(\d+)\s+(?:(@[^@\s]+@)\s+)?([A-Z0-9_]+)(?:\s+(.*))?$/i);if(!m)continue;const lv=Number(m[1]),id=ref(m[2]),tag=m[3].toUpperCase(),v=m[4]||"";
  if(lv===0){if(tag==="HEAD")head=true;if(tag==="TRLR")trail=true;cur={id,tag,lines:[]};recs.push(cur);}else if(cur)cur.lines.push({lv,tag,v});}
 if(!head||!trail)throw Error("GEDCOM inválido: faltam HEAD ou TRLR.");
 for(const r of recs){if(r.tag==="INDI"&&r.id){if(persons.has(r.id))throw Error("ID duplicado: "+r.id);let p={id:r.id,name:"Nome não registrado",names:[],sex:"U",birth:"",birthPlace:"",death:"",deathPlace:"",dead:false,childOf:new Map(),parents:new Set(),children:new Set(),spouses:new Set(),families:new Set()};let event="",fam=null;
  for(const x of r.lines){if(x.lv===1){event=x.tag;fam=null;if(x.tag==="NAME"){const n=x.v.replace(/\//g," ").replace(/\s+/g," ").trim();if(n)p.names.push(n)}if(x.tag==="SEX")p.sex=["M","F"].includes(x.v)?x.v:"U";if(x.tag==="DEAT"&&x.v.toUpperCase()==="Y"||x.tag==="BURI")p.dead=true;if(x.tag==="FAMC"){fam=ref(x.v);if(fam)p.childOf.set(fam,"");}}
   if(x.lv===2){if(event==="BIRT"&&x.tag==="DATE")p.birth||=x.v;if(event==="BIRT"&&x.tag==="PLAC")p.birthPlace||=x.v;if(event==="DEAT"&&x.tag==="DATE"){p.death||=x.v;if(x.v)p.dead=true;}if(event==="DEAT"&&x.tag==="PLAC"){p.deathPlace||=x.v;if(x.v)p.dead=true;}if(event==="FAMC"&&x.tag==="PEDI"&&fam)p.childOf.set(fam,x.v);}}
  p.name=p.names[0]||p.name;persons.set(p.id,p);
 }else if(r.tag==="FAM"&&r.id){if(families.has(r.id))throw Error("Família duplicada: "+r.id);let f={id:r.id,parents:[],children:new Set(),marriage:"",place:""};let event="";for(const x of r.lines){if(x.lv===1){event=x.tag;const id=ref(x.v);if(id&&(x.tag==="HUSB"||x.tag==="WIFE"))f.parents.push(id);if(id&&x.tag==="CHIL")f.children.add(id);}if(x.lv===2&&event==="MARR"&&x.tag==="DATE")f.marriage||=x.v;if(x.lv===2&&event==="MARR"&&x.tag==="PLAC")f.place||=x.v;}families.set(r.id,f);}}
 if(!persons.size)throw Error("O GEDCOM não contém pessoas.");
 for(const p of persons.values())for(const [id] of p.childOf)if(families.has(id))families.get(id).children.add(p.id);
 for(const f of families.values()){f.parents=uniq(f.parents).filter(x=>persons.has(x));f.children=new Set([...f.children].filter(x=>persons.has(x)&&!f.parents.includes(x)));for(const a of f.parents){const p=persons.get(a);p.families.add(f.id);for(const b of f.parents)if(b!==a)p.spouses.add(b);for(const c of f.children){p.children.add(c);persons.get(c).parents.add(a);}}for(const c of f.children){const p=persons.get(c);p.families.add(f.id);if(!p.childOf.has(f.id))p.childOf.set(f.id,"");}}
 return {persons,families};
}
function siblings(data,id){const p=data.persons.get(id),set=new Set();if(!p)return set;for(const parent of p.parents)for(const s of data.persons.get(parent).children)if(s!==id)set.add(s);for(const f of p.childOf.keys())for(const s of data.families.get(f)?.children||[])if(s!==id)set.add(s);return set;}
function neighbors(data,id,opts){const p=data.persons.get(id);if(!p)return [];const pairs=[];if(opts.parents){for(const n of p.parents)pairs.push([n,-1,"parent"]);for(const n of p.children)pairs.push([n,1,"parent"]);}if(opts.spouses)for(const n of p.spouses)pairs.push([n,0,"spouse"]);if(opts.siblings)for(const n of siblings(data,id))pairs.push([n,0,"sibling"]);return pairs;}
function explore(data,rootId,depth,opts,limit=120){const found=new Map([[rootId,{id:rootId,distance:0,generation:0}]]),q=[rootId];let truncated=false;for(let i=0;i<q.length;i++){const id=q[i],old=found.get(id);if(old.distance>=depth)continue;for(const [n,delta] of neighbors(data,id,opts)){if(found.has(n))continue;if(found.size>=limit){truncated=true;continue;}found.set(n,{id:n,distance:old.distance+1,generation:old.generation+delta});q.push(n);}}return {found,truncated};}
function relations(data,ids,opts,limit=1400){
 const set=new Set(ids),out=[],seen=new Set();let truncated=false;
 function add(a,b,type,detail){if(a===b||!set.has(a)||!set.has(b))return;const key=type+JSON.stringify(type==="parent"?[a,b]:[a,b].sort());if(seen.has(key))return;seen.add(key);if(out.length>=limit){truncated=true;return;}out.push({a,b,type,detail});}
 if(opts.parents||opts.spouses)for(const f of data.families.values()){const parents=f.parents.filter(x=>set.has(x));if(opts.parents)for(const c of f.children)if(set.has(c))for(const p of parents)add(p,c,"parent","Filiação registrada"+(data.persons.get(c).childOf.get(f.id)?" · "+data.persons.get(c).childOf.get(f.id):""));if(opts.spouses)for(let i=0;i<parents.length;i++)for(let j=i+1;j<parents.length;j++)add(parents[i],parents[j],"spouse","União registrada"+(f.marriage?" · "+f.marriage:""));}
 if(opts.siblings)for(const id of ids)for(const sib of siblings(data,id))add(id,sib,"sibling","Irmandade por família ou genitor em comum");
 return {edges:out,truncated};
}
function layout(found,mode){const pos=new Map();if(mode==="generation"){const groups=new Map();for(const n of found.values()){let g=n.generation??0;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(n.id);}for(const [g,ids] of groups){ids.forEach((id,i)=>pos.set(id,{x:(i-(ids.length-1)/2)*154,y:g*150}));}const root=found.values().next().value?.id;if(root&&pos.has(root)){const origin=pos.get(root);for(const p of pos.values()){p.x-=origin.x;p.y-=origin.y;}}}else{const groups=new Map();for(const n of found.values()){let d=n.distance??1;if(!groups.has(d))groups.set(d,[]);groups.get(d).push(n.id);}let prior=0;for(const [d,ids] of [...groups].sort((a,b)=>a[0]-b[0])){if(d===0){pos.set(ids[0],{x:0,y:0});continue;}const radius=Math.max(prior+155,d*180,ids.length*136/(Math.PI*2));prior=radius;ids.forEach((id,i)=>{const a=i*2*Math.PI/ids.length-Math.PI/2+(d%2?0:.14);pos.set(id,{x:Math.cos(a)*radius,y:Math.sin(a)*radius});});}}
 return pos;}
function span(p){return [year(p.birth)||"?",p.dead?(year(p.death)||"†"):"?"].join(" — ")}
const api={parse,decode,explore,relations,layout,siblings,span};if(typeof module!=="undefined")module.exports=api;else root.ConstModel=api;
})(globalThis);
