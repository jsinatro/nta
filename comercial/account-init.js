'use strict';
// Account scope comes from the authenticated HTML response, not localStorage or URL.
(()=>{
 const id=document.querySelector('meta[name="nta-account"]')?.content||'';
 const valid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
 window.NTAAccountScope=()=>{if(!valid)throw Error('Conta NTA não identificada. Reabra o aplicativo pelo portal.');return id};
 if(valid)window.NTA_ACCOUNT_ID=id;
})();
