'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{parseHTML}=require('linkedom'),vm=require('node:vm'),fs=require('node:fs');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('Páginas seguem as quebras dos roteiros; contato encerra somente Sobre o Audire',async()=>{
 for(const id of ['9b40c82f-9fde-4d5c-8a45-216ad6e1dbfd','outra-pagina']){
  const c=ctx('pagina.html'),$=name=>c.document.getElementById(name);
  Object.assign(c,{URL,URLSearchParams,location:{search:'?id='+id},fetch:async path=>({ok:true,json:async()=>path.endsWith('/config')?{config:{}}:{pagina:{id,titulo:'Página',corpo:' Primeiro.\r\nSegundo.\n\n  Terceiro.\rQuarto. ',links_adicionais:[]}}})});
  vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-pagina-publica.js','utf8'),c);await tick();
  const pars=[...$('corpo').querySelectorAll('p')];assert.deepEqual(pars.slice(0,4).map(p=>p.textContent),['Primeiro.','Segundo.','Terceiro.','Quarto.']);
  if(id==='outra-pagina'){assert.equal(pars.length,4);assert.equal($('corpo').querySelector('a'),null);}
  else{assert.equal(pars.length,5);assert.equal(pars[4].firstElementChild.textContent,'Fale Conosco');assert.equal(pars[4].firstElementChild.getAttribute('href'),'mailto:contato@audire.pro');}
 }
});
function ctx(file){const {window}=parseHTML(fs.readFileSync(__dirname+'/'+file,'utf8'));return {window,document:window.document};}
function selects(document){const proto=Object.getPrototypeOf(document.createElement('select'));Object.defineProperty(proto,'value',{configurable:true,get(){return this.querySelector('option[selected]')?.value||this.querySelector('option')?.value||'';},set(v){for(const o of this.querySelectorAll('option'))o.toggleAttribute('selected',o.value===String(v));}});}
test('Editor: editar, salvar e reabrir links ocultos; falha preserva campos; nome e endereço',async()=>{
 const c=ctx('admin-paginas.html'),$=id=>c.document.getElementById(id);selects(c.document);$('paginaForm').reset=()=>{};$('paginaForm').reportValidity=()=>true;
 let pages=[],calls=[],fail=false;const session=new Map([['audire_testes_admin_session_v1',JSON.stringify({token:'teste'})]]);
 Object.assign(c,{sessionStorage:{getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)}});c.window.confirm=()=>true;
 c.fetch=async(path,opt)=>{calls.push({path,opt});if(fail)throw new Error('Falha');let data;if(opt.method==='POST'||opt.method==='PUT'){const p={...JSON.parse(opt.body),id:'p1',atualizado_em:'versao'};pages=[p];data={pagina:p};}else data={paginas:pages};return {ok:true,json:async()=>data};};vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-paginas-admin.js','utf8'),c);await tick();assert.equal($('conteudo').hidden,false);
 $('novaPagina').onclick();$('titulo').value='Sobre o Audire';$('corpo').value='Um.\n\nDois.';$('adicionarLink').onclick();const box=$('links').firstElementChild;box.querySelector('[data-campo="nome"]').value='Contato';box.querySelector('[data-campo="url"]').value='https://example.org';box.querySelector('[data-campo="visivel"]').checked=false;
 await $('paginaForm').onsubmit({preventDefault(){}});let req=JSON.parse(calls.find(x=>x.opt.method==='POST').opt.body);assert.equal(req.links_adicionais[0].visivel,false);assert.equal(req.corpo,'Um.\n\nDois.');assert.match($('editorStatus').textContent,/Página salva/);
 $('lista').querySelector('button').onclick();assert.equal($('links').firstElementChild.querySelector('[data-campo="visivel"]').checked,false);assert.equal($('links').firstElementChild.querySelector('[data-campo="nome"]').value,'Contato');
 fail=true;$('corpo').value='Texto que precisa ser preservado';await $('paginaForm').onsubmit({preventDefault(){}});assert.equal($('corpo').value,'Texto que precisa ser preservado');assert.match($('editorStatus').textContent,/Não foi possível salvar/);assert.equal($('formCampos').disabled,false);
});
test('Página pública: texto seguro e parágrafos; links sem título administrativo; erros e navegação inicial',async()=>{
 let c=ctx('pagina.html'),$=id=>c.document.getElementById(id);Object.assign(c,{URL,URLSearchParams,location:{search:'?id=p1'},fetch:async path=>({ok:true,json:async()=>path.endsWith('/config')?{config:{lema:'Audire'}}:{pagina:{titulo:'Sobre o Audire',corpo:'<script>alert(1)</script>\n\nSegundo parágrafo.',links_adicionais:[{nome:'Site externo',url:'https://example.org'},{nome:'Inseguro',url:'javascript:alert(1)'}]}}})});vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-pagina-publica.js','utf8'),c);await tick();assert.equal($('conteudo').hidden,false);assert.equal($('corpo').querySelectorAll('p').length,2);assert.equal($('corpo').querySelector('script'),null);assert.equal($('links').querySelectorAll('a').length,1);assert.equal($('links').querySelector('a').textContent,'Site externo');assert.ok(!c.document.body.textContent.includes('Links adicionais'));
 c=ctx('pagina.html');Object.assign(c,{URL,URLSearchParams,location:{search:'?id=p1'},fetch:async()=>({ok:false,status:404,json:async()=>({})})});vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-pagina-publica.js','utf8'),c);await tick();assert.equal(c.document.getElementById('conteudo').hidden,true);assert.match(c.document.getElementById('status').textContent,/não está disponível/);
 c=ctx('repositorios.html');c.fetch=async()=>({ok:true,json:async()=>({paginas:[{id:'p1',titulo:'Sobre o Audire'}]})});c.encodeURIComponent=encodeURIComponent;vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-paginas-inicio.js','utf8'),c);await tick();const nav=c.document.getElementById('paginasInicio');assert.equal(nav.hidden,false);assert.equal(nav.querySelector('a').getAttribute('href'),'pagina.html?id=p1');assert.equal(nav.textContent,'Sobre o Audire');assert.ok(c.document.querySelector('script[src="data/audire-paginas-inicio.js?v=1"]'));
});
