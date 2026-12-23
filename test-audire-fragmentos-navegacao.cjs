'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{parseHTML}=require('linkedom'),core=require('./data/audire-fragmentos-core');
function montar(tratamento=false){
 const {window}=parseHTML('<select id="modoConteudo"><option value="completo">Áudio completo</option><option value="audiodescricao">Somente audiodescrição</option><option value="historia">Somente história</option></select><div id="modoConteudoStatus"></div><audio id="audio"></audio><button id="play">Reproduzir ou pausar</button><button id="back">Voltar 10 segundos</button><button id="forward">Avançar 10 segundos</button><button id="fragmentoAnterior">Fragmento anterior</button><button id="fragmentoProximo">Próximo fragmento</button><button id="slower">Diminuir velocidade</button><button id="faster">Aumentar velocidade</button><div id="tempo"><span data-tempo-visual></span><span data-tempo-acessivel></span></div>'),document=window.document,$=id=>document.getElementById(id);
 Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return([...this.querySelectorAll('option')].find(o=>o.hasAttribute('selected'))||this.querySelector('option'))?.value||'';},set(v){for(const o of this.querySelectorAll('option'))o.toggleAttribute('selected',o.value===v);}});
 const cfg=core.validar({tipo:'fragmentos',audio_url:'source',duracao:36,fragmentos:Array.from({length:6},(_,i)=>({id:'f'+i,nome:'Trecho '+(i+1),tipo:i%2?'historia':'audiodescricao',inicio:2+i*6,fim:6+i*6}))});
 if(tratamento)cfg.tratamento={modo:'original',normalizar:true,pausa_final:2,sequencia_completa:true};
 window.AudireFragmentos=core;window.AudireAudioTempo=require('./data/audire-audio-tempo');window.AudioContext=class{async decodeAudioData(){return{sampleRate:8000,numberOfChannels:1,length:36*8000,getChannelData:()=>new Float32Array(36*8000)};}async close(){}};
 const audio=$('audio');audio.currentTime=0;audio.playbackRate=1.25;audio.paused=true;audio.pause=()=>{audio.paused=true;};audio.play=async()=>{audio.paused=false;};audio.load=()=>audio.dispatchEvent(new window.Event('loadedmetadata'));
 let release;const context={window,document,Blob,URL:{createObjectURL:()=> 'blob:filtered',revokeObjectURL(){}},fetch:()=>new Promise(resolve=>{release=()=>resolve({ok:true,headers:{get:()=>0},arrayBuffer:async()=>new ArrayBuffer(1)});})};vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/data/audire-fragmentos-player.js','utf8'),context);
 const controller=window.AudireFragmentosPlayer.iniciar(audio,$('tempo'),{audio_url:'source',reprodutor_config:cfg});
 const event=()=>audio.dispatchEvent(new window.Event('timeupdate'));
 async function modo(m){$('modoConteudo').value=m;const pending=$('modoConteudo').onchange();if(release){const r=release;release=null;r();}await pending;}
 return{window,$,audio,controller,event,modo,release:()=>{release();release=null;}};
}
test('saltos por fragmento no áudio completo respeitam intervalos, bordas e estado de reprodução',()=>{const x=montar(),{$,audio,event}=x;assert.equal($('fragmentoAnterior').disabled,true);assert.equal($('fragmentoProximo').disabled,false);$('fragmentoProximo').onclick();assert.equal(audio.currentTime,2);assert.equal(audio.paused,true);assert.equal(audio.playbackRate,1.25);assert.equal($('fragmentoAnterior').disabled,true);
 audio.currentTime=3;audio.paused=false;$('fragmentoProximo').onclick();assert.equal(audio.currentTime,8);assert.equal(audio.paused,false);assert.equal(audio.playbackRate,1.25);assert.match($('modoConteudoStatus').textContent,/Fragmento 2 de 6: Trecho 2/);$('fragmentoAnterior').onclick();assert.equal(audio.currentTime,2);
 audio.currentTime=7;event();$('fragmentoProximo').onclick();assert.equal(audio.currentTime,8);audio.currentTime=7;event();$('fragmentoAnterior').onclick();assert.equal(audio.currentTime,2);audio.currentTime=34;event();assert.equal($('fragmentoProximo').disabled,true);$('fragmentoAnterior').onclick();assert.equal(audio.currentTime,26);audio.currentTime=36;event();$('fragmentoAnterior').onclick();assert.equal(audio.currentTime,32);
});
test('saltos em somente audiodescrição ou história usam somente fragmentos do modo',async()=>{const x=montar(),{$,audio,event}=x;await x.modo('audiodescricao');assert.equal(audio.currentTime,0);assert.equal(x.controller.total(),12);$('fragmentoProximo').onclick();assert.equal(audio.currentTime,4);assert.match($('modoConteudoStatus').textContent,/Trecho 3/);$('fragmentoProximo').onclick();assert.equal(audio.currentTime,8);assert.match($('modoConteudoStatus').textContent,/Trecho 5/);assert.equal($('fragmentoProximo').disabled,true);$('fragmentoAnterior').onclick();assert.equal(audio.currentTime,4);
 await x.modo('historia');audio.currentTime=0;event();$('fragmentoProximo').onclick();assert.equal(audio.currentTime,4);assert.match($('modoConteudoStatus').textContent,/Trecho 4/);$('fragmentoProximo').onclick();assert.equal(audio.currentTime,8);assert.match($('modoConteudoStatus').textContent,/Trecho 6/);assert.equal($('fragmentoProximo').disabled,true);
});
test('preparação de modo bloqueia os saltos e restaura limites sem mudar nomes ou foco',async()=>{const x=montar(),{$,audio}=x;const prev=$('fragmentoAnterior'),next=$('fragmentoProximo'),prevText=prev.firstChild,nextText=next.firstChild;prev.focus=next.focus=()=>assert.fail('Não mover foco durante reprodução.');$('modoConteudo').value='historia';const pending=$('modoConteudo').onchange();assert.equal(prev.disabled,true);assert.equal(next.disabled,true);x.release();await pending;assert.equal(prev.disabled,true);assert.equal(next.disabled,false);audio.currentTime=1;next.onclick();assert.equal(audio.currentTime,4);assert.equal(prev.firstChild,prevText);assert.equal(next.firstChild,nextText);assert.equal(prev.textContent,'Fragmento anterior');assert.equal(next.textContent,'Próximo fragmento');
});
test('ordem do teclado acompanha a ordem visual dos controles',async()=>{const html=fs.readFileSync(__dirname+'/roteiro.html','utf8'),script=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].at(-1)[1],{window}=parseHTML(html),document=window.document;
 const player={habilitado:()=>true,iniciar:()=>({total:()=>36})};window.AudireFragmentosPlayer=player;
 const c={window,document,URL,URLSearchParams,location:{href:'https://testes.audire.pro/roteiro.html?id=test',search:'?id=test'},sessionStorage:{getItem:()=>null},navigator:{},AudireFragmentosPlayer:player,fetch:async url=>({ok:true,json:async()=>url.endsWith('/config')?{config:{}}:{roteiro:{id:'test',titulo:'Teste',audio_url:'source',roteiro_texto:'Teste.'}}})};vm.createContext(c);vm.runInContext(script,c);await new Promise(setImmediate);
 assert.deepEqual([...document.querySelector('.controles-audio').querySelectorAll('button')].map(b=>b.id),['play','back','forward','fragmentoAnterior','fragmentoProximo','slower','faster']);assert.equal(document.querySelector('.controles-audio').getAttribute('role'),'group');assert.equal(document.getElementById('play').textContent,'Reproduzir ou pausar');
});

test('título acompanha reprodução contínua, pausas e busca para trás sem repetir anúncios',()=>{
 const x=montar(),{$,audio,event}=x,s=$('modoConteudoStatus');
 audio.currentTime=3;event();assert.match(s.textContent,/Fragmento 1 de 6: Trecho 1/);
 const node=s.firstChild;audio.currentTime=4;event();assert.equal(s.firstChild,node);
 audio.currentTime=7;event();assert.match(s.textContent,/Trecho 1/);
 audio.currentTime=8;event();assert.match(s.textContent,/Fragmento 2 de 6: Trecho 2/);
 audio.currentTime=3;audio.dispatchEvent(new x.window.Event('seeked'));assert.match(s.textContent,/Trecho 1/);
 audio.currentTime=36;event();assert.equal(s.textContent,'Reprodução concluída.');
});
test('título segue a linha do tempo dos modos filtrados e das pausas do original tratado',async()=>{
 const x=montar(),{$,audio,event}=x;await x.modo('historia');
 audio.currentTime=4;event();assert.match($('modoConteudoStatus').textContent,/Fragmento 2 de 3: Trecho 4/);
 const y=montar(true);await y.modo('completo');
 y.audio.currentTime=5;y.event();assert.match(y.$('modoConteudoStatus').textContent,/Trecho 1/);
 y.audio.currentTime=6;y.event();assert.match(y.$('modoConteudoStatus').textContent,/Trecho 2/);
 y.audio.currentTime=0;y.event();assert.match(y.$('modoConteudoStatus').textContent,/Trecho 1/);
});
