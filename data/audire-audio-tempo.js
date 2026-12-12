(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AudireAudioTempo=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function valida(v){const n=Number(v);return Number.isFinite(n)&&n>0?n:null;}
 function segundos(v){return Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;}
 // Preserve the nodes traversed by a screen reader while the time changes.
 function definirTexto(elemento,texto){const no=elemento.firstChild;if(no?.nodeType===3&&elemento.childNodes.length===1){if(no.data!==texto)no.data=texto}else if(elemento.textContent!==texto)elemento.textContent=texto;}
 function formatar(v){const s=segundos(v),m=Math.floor(s/60);return (s>=3600?Math.floor(s/3600)+':'+String(m%60).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0');}
 function porExtenso(v){const s=segundos(v),h=Math.floor(s/3600),m=Math.floor(s%3600/60),resto=s%60,partes=[];if(h)partes.push(h+(h===1?' hora':' horas'));if(m)partes.push(m+(m===1?' minuto':' minutos'));if(resto||!partes.length)partes.push(resto+(resto===1?' segundo':' segundos'));return partes.join(' e ');}
 function iniciar(audio,elemento,seconds){let total=valida(seconds);const visual=elemento.querySelector('[data-tempo-visual]'),acessivel=elemento.querySelector('[data-tempo-acessivel]');function atualizar(){const atual=Math.max(0,Number(audio.currentTime)||0),posicao=total?Math.min(atual,total):atual;const textoVisual='Tempo: '+formatar(posicao)+' / '+(total?formatar(total):'duração indisponível'),textoAcessivel='Tempo decorrido: '+porExtenso(posicao)+'. '+(total?'Duração total: '+porExtenso(total)+'.':'Duração indisponível.');definirTexto(visual,textoVisual);definirTexto(acessivel,textoAcessivel);}
  // Browser duration can be an estimate until the complete stream is decoded.
  audio.addEventListener('timeupdate',atualizar);audio.addEventListener('loadedmetadata',atualizar);audio.addEventListener('durationchange',atualizar);audio.addEventListener('ended',()=>{if(!total)total=valida(audio.currentTime);atualizar();});atualizar();return{atualizar,total:()=>total};
 }
 return{iniciar,formatar,porExtenso};
});
