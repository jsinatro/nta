/* Assisted export: external certified application, local file inspection only. */
(function(root){
"use strict";
const validId=value=>/^[A-Z0-9]{1,16}-[A-Z0-9]{1,16}$/.test(String(value||"").trim().toUpperCase());
function inspect(bytes){
 if(!(bytes instanceof Uint8Array))throw Error("Arquivo inválido.");
 if(!bytes.length)throw Error("O arquivo está vazio.");
 let encoding="UTF-8/ASCII";
 if(bytes[0]===255&&bytes[1]===254)encoding="UTF-16LE";
 else if(bytes[0]===254&&bytes[1]===255)encoding="UTF-16BE";
 else if(bytes[0]===0&&bytes[1]===48)encoding="UTF-16BE";
 else if(bytes[0]===48&&bytes[1]===0)encoding="UTF-16LE";
 const text=new TextDecoder(encoding.startsWith("UTF-16")?encoding.toLowerCase():"utf-8").decode(bytes).replace(/^\uFEFF/,"");
 const lines=text.split(/\r\n|\r|\n/);
 let head=false,tail=false,people=0,families=0,version="",charset="",record="",headTag="",first="",last="",headCount=0,tailCount=0;
 const ids=new Set();let duplicate=0;
 for(const raw of lines){
  if(!raw.trim())continue;const line=raw.trimEnd();first||=line;last=line;
  const m=line.match(/^0\s+(?:(@[^@\s]+@)\s+)?([A-Za-z0-9_]+)(?:\s|$)/);
  if(m){record=m[2].toUpperCase();if(record==="HEAD"){head=true;headCount++;}else if(record==="TRLR"){tail=true;tailCount++;}else if(record==="INDI"&&m[1])people++;else if(record==="FAM"&&m[1])families++;if(m[1]){if(ids.has(m[1]))duplicate++;ids.add(m[1]);}}
  if(record==="HEAD"){const h=line.match(/^1\s+([A-Za-z0-9_]+)/);if(h)headTag=h[1].toUpperCase();const v=line.match(/^2\s+VERS\s+([0-9][^\s]*)/i);if(v&&!version&&headTag==="GEDC")version=v[1];const c=line.match(/^1\s+CHAR\s+([^\s]+)/i);if(c)charset=c[1];}
 }
 if(!head||!tail||!/^0\s+HEAD(?:\s|$)/i.test(first)||!/^0\s+TRLR(?:\s|$)/i.test(last))throw Error("Não encontrei um cabeçalho HEAD e final TRLR válidos. Verifique se o arquivo é um GEDCOM completo.");
 if(!people)throw Error("Não encontrei registros de pessoas INDI. Confira a exportação.");
 return {people,families,version:version||"não informada",charset:charset||encoding,duplicate,headCount,tailCount,warning:duplicate>0||headCount!==1||tailCount!==1};
}
const helper={inspect,validId};
if(typeof module!=="undefined"&&module.exports){module.exports=helper;return;}
const $=id=>document.getElementById(id),idField=$("assist-id"),copy=$("assist-copy"),profile=$("assist-profile"),fileField=$("assist-file"),download=$("assist-download"),clear=$("assist-clear");
let file=null,generation=0;const id=()=>idField.value.trim().toUpperCase();
function idState(){const ok=validId(id());copy.disabled=!ok;profile.disabled=!ok;$("assist-id-status").textContent=id()&&!ok?"Confira o formato do ID — exemplo: ABCD-123.":ok?"ID pronto para copiar. Não foi consultado nem verificado no FamilySearch.":""}
idField.addEventListener("input",idState);idField.addEventListener("change",()=>{idField.value=id();idState()});idState();
copy.onclick=async()=>{if(!validId(id()))return;try{await navigator.clipboard.writeText(id());$("assist-id-status").textContent="ID copiado. Cole na opção de ID do aplicativo parceiro.";}catch{idField.focus();idField.select();$("assist-id-status").textContent="ID selecionado. Use Ctrl+C para copiá-lo."}};
profile.onclick=()=>{if(validId(id()))window.open("https://www.familysearch.org/tree/person/details/"+encodeURIComponent(id()),"_blank","noopener,noreferrer");};
$("toggle-direct").onclick=()=>{const layout=$("direct-layout");layout.hidden=!layout.hidden;$("toggle-direct").setAttribute("aria-expanded",String(!layout.hidden));$("toggle-direct").textContent=layout.hidden?"Mostrar modo direto e demonstração":"Ocultar modo direto";if(!layout.hidden&&validId(id())&&!$("pid").disabled&&!$("pid").value){$("pid").value=id();$("pid").dispatchEvent(new Event("input",{bubbles:true}));}};
function reset(msg){generation++;file=null;fileField.value="";download.disabled=true;clear.disabled=true;$("assist-file-status").textContent=msg||"Nenhum arquivo selecionado.";}
fileField.addEventListener("change",async()=>{
 const selected=fileField.files?.[0];file=null;download.disabled=true;clear.disabled=!selected;const request=++generation;
 if(!selected){reset();return;}
 if(selected.size>100*1024*1024){$("assist-file-status").textContent="Arquivo acima de 100 MB. Abra diretamente no seu programa genealógico se ele suportar esse tamanho.";return;}
 $("assist-file-status").textContent="Verificando arquivo localmente…";
 try{const info=inspect(new Uint8Array(await selected.arrayBuffer()));if(request!==generation)return;file=selected;download.disabled=false;$("assist-file-status").textContent=selected.name+" · "+info.people.toLocaleString("pt-BR")+" pessoas · "+info.families.toLocaleString("pt-BR")+" famílias · GEDCOM "+info.version+" · "+info.charset+". "+(info.warning?"Aviso: há sinais de IDs repetidos ou mais de um cabeçalho/final; audite o arquivo no Crivo antes de usar.":"Cabeçalho e final reconhecidos. Nenhuma alteração feita.");}catch(e){if(request===generation)$("assist-file-status").textContent=e.message;}
});
clear.onclick=()=>reset();
download.onclick=()=>{if(!file)return;const url=URL.createObjectURL(file);const a=document.createElement("a");a.href=url;a.download="copia-"+file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);};
window.addEventListener("pagehide",()=>reset());
})(globalThis);
