import { loadTextToSpeech, loadVoiceStyle, writeWavFile } from '../teste-supertonic/helper.js';
import { dividir } from '../teste-supertonic/core.mjs';
const base='https://huggingface.co/Supertone/supertonic-2/resolve/75e6727618a02f323c720cba9478152d4bc16ca4';
let pronto=null,motor,estilo,vozAtual,fila=Promise.resolve();const estilos=new Map();
async function preparar(voz){
 if(!/^st_[FM][1-5]$/.test(voz))throw new Error('Voz Supertonic inválida.');
 if(!pronto)pronto=loadTextToSpeech(base+'/onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'}).then(r=>motor=r.textToSpeech).catch(e=>{pronto=null;throw e;});
 await pronto;
 if(!estilos.has(voz))estilos.set(voz,await loadVoiceStyle([base+'/voice_styles/'+voz.slice(3)+'.json']));estilo=estilos.get(voz);vozAtual=voz;
 // Split synthesis input without changing the book's sentence indices or navigation.
}
async function gerar({texto,voz,passos=5}){
 await preparar(voz);
 if(![3,4,5].includes(passos))throw new Error('Qualidade inválida.');
 const partes=[];let total=0;
 for(const trecho of dividir(texto,240)){
  const {wav,duration}=await motor.call(trecho,'pt',estilo,passos,1,0);
  const pcm=Float32Array.from(wav.slice(0,Math.floor(duration[0]*motor.sampleRate)));
  if(!pcm.length)throw new Error('O motor não gerou áudio para este trecho.');
  partes.push(pcm);total+=pcm.length;
 }
 if(!total)throw new Error('Texto sem áudio.');
 const audio=new Float32Array(total);let offset=0;
 for(const parte of partes){audio.set(parte,offset);offset+=parte.length;}
 return writeWavFile(audio,motor.sampleRate);
}
self.onmessage=({data})=>{fila=fila.then(async()=>{try{if(data.tipo==='preparar'){await preparar(data.voz);return;}const buffer=await gerar(data);self.postMessage({id:data.id,buffer},[buffer]);}catch(e){console.error(e);self.postMessage({id:data.id,erro:'Não foi possível preparar a voz Supertonic. Verifique a conexão e tente novamente.'});}});};

