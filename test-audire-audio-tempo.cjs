'use strict';
const assert=require('node:assert/strict'),{parseHTML}=require('linkedom'),tempo=require('./data/audire-audio-tempo');
function label(){return parseHTML('<div aria-live="off"><span data-tempo-visual aria-hidden="true"></span><span data-tempo-acessivel class="sr-only"></span></div>').document.querySelector('div');}
const events={},audio={currentTime:0,duration:310,addEventListener:(e,fn)=>events[e]=fn},elemento=label();
const visual=()=>elemento.querySelector('[data-tempo-visual]').textContent,acessivel=()=>elemento.querySelector('[data-tempo-acessivel]').textContent;
const t=tempo.iniciar(audio,elemento,295);
const noVisual=elemento.querySelector('[data-tempo-visual]').firstChild,noAcessivel=elemento.querySelector('[data-tempo-acessivel]').firstChild;
assert.equal(visual(),'Tempo: 0:00 / 4:55');
assert.equal(acessivel(),'Tempo decorrido: 0 segundos. Duração total: 4 minutos e 55 segundos.');
audio.currentTime=255;events.timeupdate();assert.equal(visual(),'Tempo: 4:15 / 4:55');assert.equal(acessivel(),'Tempo decorrido: 4 minutos e 15 segundos. Duração total: 4 minutos e 55 segundos.');
assert.equal(elemento.querySelector('[data-tempo-visual]').firstChild,noVisual,'Updating time must not replace the visual text node');
assert.equal(elemento.querySelector('[data-tempo-acessivel]').firstChild,noAcessivel,'Keep the text node traversed by assistive technology');
events.timeupdate();assert.equal(elemento.querySelector('[data-tempo-acessivel]').firstChild,noAcessivel);
audio.duration=315;events.durationchange();assert.equal(t.total(),295);
audio.currentTime=300;events.ended();assert.equal(visual(),'Tempo: 4:55 / 4:55');
assert.equal(elemento.querySelector('[data-tempo-acessivel]').firstChild,noAcessivel);
assert.equal(elemento.getAttribute('aria-live'),'off');assert.equal(elemento.querySelector('[data-tempo-visual]').getAttribute('aria-hidden'),'true');
const unknown=label();tempo.iniciar({...audio,currentTime:0,addEventListener(){}},unknown,null);assert.match(unknown.textContent,/Duração indisponível/);assert.doesNotMatch(unknown.textContent,/0:00 \/ 0:00/);
for(const [s,texto,compacto] of [[0,'0 segundos','0:00'],[1,'1 segundo','0:01'],[60,'1 minuto','1:00'],[61,'1 minuto e 1 segundo','1:01'],[255,'4 minutos e 15 segundos','4:15'],[3599,'59 minutos e 59 segundos','59:59'],[3600,'1 hora','1:00:00'],[3661,'1 hora e 1 minuto e 1 segundo','1:01:01'],[7200,'2 horas','2:00:00']]){assert.equal(tempo.porExtenso(s),texto);assert.equal(tempo.formatar(s),compacto);}
const longo=label();tempo.iniciar({...audio,currentTime:3661,addEventListener(){}},longo,7200);assert.equal(longo.querySelector('[data-tempo-acessivel]').textContent,'Tempo decorrido: 1 hora e 1 minuto e 1 segundo. Duração total: 2 horas.');
console.log('Tempos visuais, texto acessível, singular/plural, horas e duração estável: OK.');
