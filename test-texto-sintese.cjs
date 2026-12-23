const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{parseHTML}=require('linkedom');
const core=require('./data/audire-fragmentos-core');
test('validação preserva texto separado e vozes Supertonic em ambos os lados',()=>{
 for(const c of [core]){
  const config=c.validar({tipo:'sintese',voz:'st_M4',texto_sintese:'# Um\nVinte e três.'});
  assert.equal(config.texto_sintese,'# Um\nVinte e três.');assert.equal(config.voz,'st_M4');
  assert.equal(c.validar({...config,tipo:'padrao'}).texto_sintese,config.texto_sintese);
  assert.throws(()=>c.validar({texto_sintese:{}}));assert.throws(()=>c.validar({texto_sintese:'a'.repeat(500001)}));
 }
});
test('editor exibe campo abaixo do original, salva e recupera sem alterar o roteiro',async()=>{
 const {window}=parseHTML(fs.readFileSync(__dirname+'/admin-roteiro.html','utf8')),document=window.document,$=id=>document.getElementById(id);
 Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this._v??this.querySelector('option')?.value??'';},set(v){this._v=String(v);}});
 window.HTMLElement.prototype.pause=function(){};window.AudireFragmentos=core;window.AudireAudioEdicao={};
 vm.runInNewContext(fs.readFileSync(__dirname+'/data/audire-fragmentos-editor.js','utf8'),{window,document,URL,Blob,console});
 let saved;const original='23. Texto visível.';let r={id:'mock',atualizado_em:'v1',roteiro_texto:original,audio_url:'',reprodutor_config:{tipo:'sintese',voz:'faber'}};
 window.AudireFragmentosEditor.iniciar({api:async(_,opts)=>{saved=JSON.parse(opts.body);r={...r,reprodutor_config:saved.config};return {roteiro:r};},salvo(){}});
 window.AudireFragmentosEditor.carregar(r);assert.equal($('textoSinteseBox').hidden,false);assert.equal($('texto').nextElementSibling.id,'textoSinteseBox');
 $('textoSintese').value='# Capítulo\nVinte e três. Texto para voz.';$('textoSintese').dispatchEvent(new window.Event('input'));assert(window.AudireFragmentosEditor.temAlteracoes());
 await $('fpSalvar').onclick();assert.equal(saved.config.texto_sintese,$('textoSintese').value);assert.equal(r.roteiro_texto,original);
 window.AudireFragmentosEditor.carregar(r);assert.equal($('textoSintese').value,saved.config.texto_sintese);
 $('fpReprodutor').value='padrao';$('fpReprodutor').onchange();assert.equal($('textoSinteseBox').hidden,true);
});
test('preparação e troca Supertonic reutilizam modelo e respeitam etapas',async()=>{
 const {dividir}=await import('./teste-supertonic/core.mjs');let loads=0,styles=0;const steps=[],out=[];
 const c={console,Float32Array,dividir,loadTextToSpeech:async()=>{loads++;return {textToSpeech:{sampleRate:10,call:async(t,l,s,n)=>{steps.push(n);return {wav:[.1,.2],duration:[.2]};}}};},loadVoiceStyle:async()=>{styles++;return {};},writeWavFile:()=>new ArrayBuffer(48),self:{postMessage:m=>out.push(m)}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/data/audire-supertonic-worker.js','utf8').replace(/^import[^\n]*\n/gm,''),c);
 c.self.onmessage({data:{tipo:'preparar',voz:'st_F1'}});c.self.onmessage({data:{id:1,texto:'Texto.',voz:'st_F1',passos:3}});c.self.onmessage({data:{id:2,texto:'Outro texto.',voz:'st_M2',passos:5}});
 await new Promise(r=>setTimeout(r,20));assert.equal(loads,1);assert.equal(styles,2);assert.deepEqual(steps,[3,5]);assert.equal(out.length,2);assert(out.every(x=>!x.erro));
});
