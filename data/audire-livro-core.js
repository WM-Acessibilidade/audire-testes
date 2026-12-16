(function(root){
 'use strict';
 function dividir(texto){
  const frases=[],capitulos=[];let paragrafo=0,capitulo=-1;
  const segmentador=typeof Intl.Segmenter==='function'?new Intl.Segmenter('pt-BR',{granularity:'sentence'}):null;
  for(const linha of String(texto||'').replace(/\r\n?/g,'\n').split('\n')){
   const t=linha.trim();if(!t)continue;
   const titulo=t.match(/^#{1,2}\s+(.+)$/);
   if(titulo){capitulo=capitulos.length;capitulos.push({titulo:titulo[1],inicio:frases.length});}
   if(capitulo<0){capitulo=0;capitulos.push({titulo:'Início',inicio:0});}
   const conteudo=titulo?titulo[1]:t;
   const partes=segmentador?[...segmentador.segment(conteudo)].map(s=>s.segment):conteudo.match(/[^.!?]+(?:[.!?]+[”"']*(?:\s+|$)|$)/g)||[conteudo];
   for(const parte of partes){const texto=parte.trim();if(texto)frases.push({texto,paragrafo,capitulo});}
   paragrafo++;
  }
  return {frases,capitulos};
 }
 function destino(livro,indice,modo,delta){
  if(!livro.frases.length)return 0;
  const i=Math.max(0,Math.min(livro.frases.length-1,indice));
  if(modo==='frase')return Math.max(0,Math.min(livro.frases.length-1,i+delta));
  const campo=modo==='capitulo'?'capitulo':'paragrafo',grupo=livro.frases[i][campo];
  let j=i+delta;while(j>=0&&j<livro.frases.length&&livro.frases[j][campo]===grupo)j+=delta;
  if(j<0)return 0;if(j>=livro.frases.length)return i;
  while(j>0&&livro.frases[j-1][campo]===livro.frases[j][campo])j--;
  return j;
 }
 function assinatura(texto){let h=2166136261;for(const c of String(texto)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
 const api={dividir,destino,assinatura};if(typeof module!=='undefined')module.exports=api;else root.AudireLivroCore=api;
})(typeof window==='undefined'?globalThis:window);
