'use strict';
const {parseHTML}=require('linkedom'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
(async()=>{
 const {window}=parseHTML('<html><body><div id="previaDetalhes"></div></body></html>'),document=window.document,$=id=>document.getElementById(id);
 const inputProto=Object.getPrototypeOf(document.createElement('input'));inputProto.reportValidity=()=>true;
 const selectProto=Object.getPrototypeOf(document.createElement('select'));Object.defineProperty(selectProto,'value',{configurable:true,get(){return this.querySelector('option[selected]')?.value||'';},set(v){for(const o of this.querySelectorAll('option')){if(o.value===String(v))o.setAttribute('selected','');else o.removeAttribute('selected');}}});
 const calls=[],people=[];let renewed=0;
 const p={id:'link',ativo:true,expira_em:new Date(Date.now()+86400000).toISOString()},base='/audire/admin/roteiros/roteiro/previas';
 const api=async(path,opt)=>{calls.push({path,opt});if(opt?.method==='POST'){const email=JSON.parse(opt.body).email,existente=people.find(a=>a.email===email);if(existente){existente.ativo=true;existente.expira_em=p.expira_em;}else people.push({id:'person',email,ativo:true,expira_em:p.expira_em,convidado_por:'Administração do Audire'});}if(opt?.method==='DELETE')people[0].ativo=false;return{acessos:people.map(a=>({...a}))};};
 const c={window:{},document,Date};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-acessos-admin.js','utf8'),c);const helper=c.window.AudireAcessosAdmin;
 await helper.carregar(p,api,base,async()=>renewed++);assert.match($('previaAcessoStatus').textContent,/Nenhum e-mail/);$('previaAcessoEmail').value='pessoa@example.test';await $('previaAutorizarEmail').onclick();assert.match($('previaPessoas').textContent,/pessoa@example.test/);assert.equal(calls.find(c=>c.opt?.method==='POST').path,base+'/link/acessos');
 const renovar=()=>Array.from($('previaPessoas').querySelectorAll('button')).find(b=>b.textContent==='Renovar acesso de pessoa@example.test');
 assert.ok(renovar());$('previaAcessoEmail').value='';$('previaAcessoDias').value='14';const before=calls.length;await renovar().onclick();const renewal=calls.slice(before).find(c=>c.opt?.method==='POST');assert.deepEqual(JSON.parse(renewal.opt.body),{email:'pessoa@example.test',validade_dias:14});assert.equal(renewal.path,base+'/link/acessos');assert.equal(people.length,1);assert.match($('previaAcessoStatus').textContent,/renovado/);assert.ok(!calls.some(c=>c.path.endsWith('/email')));
 await Array.from($('previaPessoas').querySelectorAll('button')).find(b=>b.textContent==='Revogar acesso de pessoa@example.test').onclick();assert.match($('previaPessoas').textContent,/revogado/);assert.match($('previaAcessoStatus').textContent,/salvamentos bloqueados/);
 const reautorizar=Array.from($('previaPessoas').querySelectorAll('button')).find(b=>b.textContent==='Autorizar novamente pessoa@example.test');assert.ok(reautorizar);await reautorizar.onclick();assert.equal(people[0].ativo,true);assert.equal(people.length,1);assert.match($('previaAcessoStatus').textContent,/autorizado novamente/);
 people[0].expira_em=new Date(Date.now()-1000).toISOString();await helper.carregar(p,api,base,async()=>renewed++);assert.match($('previaPessoas').textContent,/expirado/);assert.equal(renovar().disabled,false);await renovar().onclick();assert.equal(people[0].expira_em,p.expira_em);
 p.expira_em=new Date(Date.now()-1000).toISOString();await helper.carregar(p,api,base,async()=>renewed++);assert.equal(renovar().disabled,true);const expiredCalls=calls.length;await renovar().onclick();assert.equal(calls.length,expiredCalls);p.expira_em=new Date(Date.now()+86400000).toISOString();await helper.carregar(p,api,base,async()=>renewed++);
 await $('previaRenovarLink').onclick();assert.equal(renewed,1);assert.equal(calls.find(c=>c.opt?.method==='PATCH').path,base+'/link');

 // O campo aceita endereços existentes, inclusive expirados, e e-mails novos.
 people.push({id:'expired',email:'expirada@example.test',ativo:true,expira_em:new Date(Date.now()-1000).toISOString(),convidado_por:'Admin'});
 people.push({id:'revoked',email:'revogada@example.test',ativo:false,expira_em:p.expira_em,convidado_por:'Admin'});
 people.push({id:'duplicate',email:'PESSOA@example.test',ativo:true,expira_em:p.expira_em,convidado_por:'Admin'});
 await helper.carregar(p,api,base,async()=>{});
 const field=$('previaAcessoEmail'),options=$('previaEmailsOpcoes');
 const key=k=>{const e=new window.Event('keydown',{cancelable:true});Object.defineProperty(e,'key',{value:k});field.dispatchEvent(e);return e;};
 const beforeSelection=calls.filter(c=>c.opt?.method==='POST').length;
 field.value='';key('ArrowDown');assert.equal(field.getAttribute('aria-expanded'),'true');assert.equal(options.children.length,3);assert.ok(field.getAttribute('aria-activedescendant'));key('Enter');assert.equal(field.value,'expirada@example.test');assert.equal(field.getAttribute('aria-expanded'),'false');assert.equal(calls.filter(c=>c.opt?.method==='POST').length,beforeSelection);
 field.value='revog';field.dispatchEvent(new window.Event('input'));assert.equal(options.children.length,1);options.firstElementChild.click();assert.equal(field.value,'revogada@example.test');
 field.value='nova@example.test';field.dispatchEvent(new window.Event('input'));assert.equal(field.getAttribute('aria-expanded'),'false');assert.equal(field.value,'nova@example.test');
 key('ArrowUp');assert.equal(field.getAttribute('aria-expanded'),'true');key('Escape');assert.equal(field.getAttribute('aria-expanded'),'false');assert.equal(field.value,'nova@example.test');
 $('previaEmailsMostrar').click();assert.equal(options.children.length,3);key('Tab');assert.equal(field.getAttribute('aria-expanded'),'false');
 await helper.carregar({...p,id:'outro'},async()=>({acessos:[]}),base,async()=>{});assert.equal(field.value,'');assert.equal(options.children.length,0);assert.equal($('previaEmailsMostrar').disabled,true);
 await helper.carregar(p,api,base,async()=>{});
 console.log('Combobox: setas, Enter, Escape, Tab, seleção por clique, e-mail novo, expirados/revogados, deduplicação, sem envio automático e isolamento por link: OK.');

 p.ativo=false;await helper.carregar(p,api,base,async()=>{});assert.equal($('previaAutorizarEmail').disabled,true);assert.equal($('previaRenovarLink').disabled,true);assert.equal(renovar().disabled,true);
 console.log('Administração: renovação por pessoa com prazo selecionado, sem redigitar e sem convite, reautorização explícita, acesso expirado e bloqueio em links expirados/revogados: OK.');
})().catch(e=>{console.error(e);process.exitCode=1;});
