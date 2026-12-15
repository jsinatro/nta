'use strict';
/* Acesso somente após o servidor local validar a sessão do Publicador. */
const AtlasReports=(()=>{
 let enabled=false;
 const W=()=>AtlasWorkspace,el=(...args)=>W().el(...args);
 function activate(){enabled=location.origin==='http://127.0.0.1:8769'}
 function open(id){
  if(!enabled)return;
  const item=W().getActive();if(!item||item.demo||!item.bytes){feedback('Abra o GEDCOM mestre privado antes de gerar um PDF.',true);return}
  if(!people[id])return;
  W().dialog('Relatórios e PDFs',(box,error,d)=>{
   box.append(el('h3',people[id].name),el('p','Escolha o material para enviar à família ou revisar sua pesquisa. Nenhuma alteração será publicada.','edit-muted'));
   const form=el('form'),typeLabel=el('label','Tipo de relatório','edit-field'),type=el('select');typeLabel.append(type);type.setAttribute('aria-label','Tipo de relatório');
   for(const [value,label] of Object.entries(AtlasReportsModel.labels))type.add(new Option(label+(value==='gift'?' · presente para a família':''),value));
   const depthLabel=el('label','Gerações (incluindo a pessoa selecionada)','edit-field'),depth=el('select');depthLabel.append(depth);for(let i=2;i<=10;i++)depth.add(new Option(String(i),String(i)));depth.value='5';
   const include=el('input');include.type='checkbox';const privacy=el('label',' Incluir pessoas vivas ou sem óbito registrado (somente para uso privado).','admin-check');privacy.prepend(include);
   const review=el('input');review.type='checkbox';const reviewLabel=el('label',' Acrescentar pendências da pessoa ao álbum.','admin-check');reviewLabel.prepend(review);
   const note=el('p','O PDF comum contém apenas pessoas com óbito/sepultamento registrado. Não envia dados ao site.','edit-muted');
   const go=el('button','Gerar prévia do PDF','tool-btn edit-primary');go.type='submit';
   const sync=()=>{depthLabel.hidden=!['gift','ancestors','descendants'].includes(type.value);reviewLabel.hidden=type.value!=='gift';note.textContent=include.checked?'A prévia conterá informações privadas. Confira os dados e obtenha autorização antes de compartilhar.':'O relatório exclui vivos, pessoas sem registro de óbito e registros protegidos. Nada será publicado.'};type.onchange=sync;include.onchange=sync;sync();
   form.append(typeLabel,depthLabel,privacy,reviewLabel,note,go);box.append(form,error);
   form.onsubmit=e=>{
    e.preventDefault();error.textContent='';
    if(W().getActive()!==item||W().isBusy()){error.textContent='O acervo mudou ou está ocupado. Reabra o relatório.';return}
    try{
     const text=decodeAtlasGedcom(item.bytes),options={type:type.value,depth:Number(depth.value),include:include.checked,review:review.checked};
     const audit=options.type==='audit'||options.type==='gift'&&options.review?AtlasAudit.inspect(text,people):null;
     const model=AtlasReportsModel.make(Crivo,text,id,options,audit),html=AtlasReportsModel.render(model);
     const preview=window.open('','_blank');if(!preview)throw Error('O navegador bloqueou a prévia. Permita janelas pop-up para o Atlas e tente novamente.');
     try{
      preview.opener=null;preview.document.open();preview.document.write(html);preview.document.close();
      const print=preview.document.getElementById('print');if(print)print.onclick=()=>preview.print();
     }catch(err){preview.close();throw err}
     d.close();
    }catch(err){error.textContent=err.message}
   };
  });
 }
 function decorate(id){
  if(!enabled)return;const area=P.querySelector('.person-header .edit-actions');if(!area||area.querySelector('[data-atlas-report]'))return;
  const b=el('button','Relatórios / PDF','tool-btn');b.type='button';b.dataset.atlasReport='1';b.onclick=()=>open(id);area.append(b);
 }
 return {activate,open,decorate};
})();
