// Piper runs off the UI thread. A new worker is used when switching voices.
import {predict,PATH_MAP} from './vendor/piper/piper-tts-web.js';
for(const voz of ['cadu','jeff'])PATH_MAP['pt_BR-'+voz+'-medium']='pt/pt_BR/'+voz+'/medium/pt_BR-'+voz+'-medium.onnx';
let fila=Promise.resolve();
self.onmessage=({data})=>{fila=fila.then(async()=>{
 try{const blob=await predict({text:data.texto,voiceId:data.voz});const buffer=await blob.arrayBuffer();self.postMessage({id:data.id,buffer},[buffer]);}
 catch(e){self.postMessage({id:data.id,erro:e.message||'Não foi possível preparar a voz Piper.'});}
});};
