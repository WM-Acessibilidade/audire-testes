import { loadTextToSpeech, loadVoiceStyle, writeWavFile } from '../teste-supertonic/helper.js';
const base='https://huggingface.co/Supertone/supertonic-2/resolve/75e6727618a02f323c720cba9478152d4bc16ca4';
let pronto=null,motor,estilo,vozAtual,fila=Promise.resolve();
async function gerar({texto,voz}){
 if(!/^st_[FM][1-5]$/.test(voz))throw new Error('Voz Supertonic inválida.');
 if(!pronto)pronto=loadTextToSpeech(base+'/onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'}).then(r=>motor=r.textToSpeech).catch(e=>{pronto=null;throw e;});
 await pronto;
 if(vozAtual!==voz){estilo=await loadVoiceStyle([base+'/voice_styles/'+voz.slice(3)+'.json']);vozAtual=voz;}
 const {wav,duration}=await motor.call(texto,'pt',estilo,5,1,0);
 return writeWavFile(wav.slice(0,Math.floor(duration[0]*motor.sampleRate)),motor.sampleRate);
}
self.onmessage=({data})=>{fila=fila.then(async()=>{try{const buffer=await gerar(data);self.postMessage({id:data.id,buffer},[buffer]);}catch(e){console.error(e);self.postMessage({id:data.id,erro:'Não foi possível preparar a voz Supertonic. Verifique a conexão e tente novamente.'});}});};
