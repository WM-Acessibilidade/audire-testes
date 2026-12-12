'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{parseHTML}=require('linkedom');
const html=fs.readFileSync(__dirname+'/roteiro.html','utf8'),script=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].at(-1)[1];
async function montar(automatico=false,bloqueado=false){
 const {window}=parseHTML(html),document=window.document;let playCalls=0;
 const ctx={window,document,URL,URLSearchParams,location:{href:'https://audire.pro/roteiro.html?id=teste',search:'?id=teste'},sessionStorage:{getItem:()=>null},navigator:{},AudireAudioTempo:require('./data/audire-audio-tempo'),fetch:async url=>({ok:true,json:async()=>url.endsWith('/config')?{config:{}}:{roteiro:{id:'teste',titulo:'Roteiro teste',audio_url:'https://example.org/audio.mp3',audio_duracao_segundos:255,roteiro_texto:'Texto.',reproducao_automatica_audio:automatico}}})};
 // Simulate media state on every audio created by render, including autoplay.
 Object.defineProperties(window.HTMLElement.prototype,{paused:{configurable:true,get(){return this._paused!==false}},ended:{configurable:true,get(){return !!this._ended}}});
 window.HTMLElement.prototype.play=function(){playCalls++;if(bloqueado)return Promise.reject(new Error('NotAllowedError'));this._paused=false;this.dispatchEvent(new window.Event('play'));return Promise.resolve();};
 window.HTMLElement.prototype.pause=function(){this._paused=true;this.dispatchEvent(new window.Event('pause'));};
 vm.createContext(ctx);vm.runInContext(script,ctx);await new Promise(resolve=>setImmediate(resolve));
 return{document,audio:document.getElementById('audio'),button:document.getElementById('play'),event:(name)=>document.getElementById('audio').dispatchEvent(new window.Event(name)),playCalls:()=>playCalls};
}
(async()=>{
 const p=await montar(),nomeOriginal=p.button.firstChild,conteudoOriginal=p.document.getElementById('conteudo');
 const nomeFixo='Reproduzir ou pausar';
 function verificarBotao(){assert.equal(p.document.getElementById('play'),p.button,'Keep the same button');assert.equal(p.button.firstChild,nomeOriginal,'Keep the same accessible label node');assert.equal(p.button.textContent,nomeFixo,'Playback events must not change the name');assert.equal(p.document.getElementById('conteudo'),conteudoOriginal);assert.equal(p.button.disabled,false);}
 p.button.focus=()=>{assert.fail('Playback must not force focus');};
 verificarBotao();await p.button.onclick();assert.equal(p.playCalls(),1);assert.equal(p.audio.paused,false);p.event('playing');verificarBotao();
 p.button.onclick();assert.equal(p.audio.paused,true,'The fixed-name button still pauses');verificarBotao();
 await p.button.onclick();p.event('playing');assert.equal(p.audio.paused,false,'The same button resumes');verificarBotao();
 p.audio._ended=true;p.event('ended');verificarBotao();p.audio._ended=false;p.audio._paused=true;p.event('playing');assert.equal(p.audio.paused,true);verificarBotao();
 for(const e of ['waiting','error','emptied','pause']){p.event(e);verificarBotao();}
 p.audio.currentTime=25;p.document.getElementById('back').onclick();assert.equal(p.audio.currentTime,15);p.document.getElementById('forward').onclick();assert.equal(p.audio.currentTime,25);
 p.audio.playbackRate=1;p.document.getElementById('slower').onclick();assert.equal(p.audio.playbackRate,.75);p.document.getElementById('faster').onclick();assert.equal(p.audio.playbackRate,1);
 const timer=p.document.getElementById('tempo');assert.equal(timer.getAttribute('aria-live'),'off');assert.equal(timer.querySelector('[data-tempo-visual]').getAttribute('aria-hidden'),'true');assert.equal(timer.querySelector('[data-tempo-acessivel]').textContent,'Tempo decorrido: 0 segundos. Duração total: 4 minutos e 15 segundos.');assert.equal(timer.hasAttribute('tabindex'),false);assert.match(html,/\.sr-only\{position:absolute;width:1px;height:1px/);
 assert.match(p.document.getElementById('conteudo').textContent,/Use os botões para reproduzir ou pausar, voltar ou avançar 10 segundos e ajustar a velocidade\./);
 const a=await montar(true);assert.equal(a.playCalls(),1);a.event('playing');assert.equal(a.button.textContent,nomeFixo);
 const b=await montar(true,true);assert.equal(b.button.textContent,nomeFixo);assert.equal(b.document.getElementById('statusAutoplay').hidden,false);assert.match(b.document.getElementById('statusAutoplay').textContent,/Use o botão Reproduzir ou pausar\./);
 const c=await montar(false,true);await assert.rejects(c.button.onclick());assert.equal(c.button.textContent,nomeFixo);
 console.log('Reprodutor: nome fixo, reprodução, pausa, retomada, término, erros, autoplay, saltos e velocidade: OK.');
})().catch(e=>{console.error(e);process.exitCode=1});
