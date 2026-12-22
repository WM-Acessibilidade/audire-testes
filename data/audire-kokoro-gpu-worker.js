// Portuguese phonemization is explicit: kokoro-js' English-only frontend is not used.
let ort; const runtime='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const base='https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/';
const parametros=new URL(self.location.href).searchParams;
const gpu=parametros.get('motor')==='webgpu';
const arquivoModelo=gpu?'model.onnx':'model_quantized.onnx';
const solicitadas=1,threads=1;let operacoesGPU=0;
let pronto=null,session=null,vocab=null,espeakFn=null,espeakWasm=null,fila=Promise.resolve();const vozes=new Map();
async function baixar(url){let cache;try{cache=await caches.open('audire-kokoro-v1');const hit=await cache.match(url);if(hit)return hit;}catch{}const resposta=await fetch(url);if(!resposta.ok)throw new Error('Não foi possível baixar o Kokoro ('+resposta.status+').');if(cache)try{await cache.put(url,resposta.clone());}catch{}return resposta;}
async function iniciar(){
 if(gpu){
  if(!navigator.gpu)throw new Error('WebGPU não está disponível neste navegador. Nenhum teste de GPU foi executado.');
  const adaptador=await navigator.gpu.requestAdapter();
  if(!adaptador)throw new Error('O navegador não disponibilizou um adaptador WebGPU.');
  if(adaptador.isFallbackAdapter===true)throw new Error('O adaptador WebGPU é de software; não será tratado como aceleração por hardware.');
 }
 ort=await import(runtime+'ort.webgpu.min.mjs');
 ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=runtime;
 if(gpu){ort.env.webgpu.profiling={mode:'default',ondata:()=>{operacoesGPU++;}};}
 self.postMessage({status:'Carregando modelo '+(gpu?'FP32, cerca de 325 MB.':'compacto, cerca de 90 MB.')});

 const modulo=await import('https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.js');espeakFn=modulo.default;
 const [modelo,tokenizer,wasm]=await Promise.all([baixar(base+'onnx/'+arquivoModelo).then(r=>r.arrayBuffer()),baixar(base+'tokenizer.json').then(r=>r.json()),baixar('https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.wasm').then(r=>r.arrayBuffer())]);
 espeakWasm=wasm;
 vocab=tokenizer.model.vocab;session=await ort.InferenceSession.create(modelo,{executionProviders:[gpu?'webgpu':'wasm']});
}
function wav(pcm){const buffer=new ArrayBuffer(44+pcm.length*2),v=new DataView(buffer);const str=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));};str(0,'RIFF');v.setUint32(4,36+pcm.length*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,pcm.length*2,true);for(let i=0;i<pcm.length;i++){const n=Math.max(-1,Math.min(1,pcm[i]));v.setInt16(44+i*2,n*(n<0?32768:32767),true);}return buffer;}
let medidas={};
async function sintetizar({texto,voz}){
 const inicio=performance.now();medidas={modelo:arquivoModelo,threads,solicitadas,motor:gpu?'WebGPU / FP32':'WASM / compacto'};const gpuAntes=operacoesGPU;
 if(!['pf_dora','pm_alex','pm_santa'].includes(voz))throw new Error('Voz Kokoro inválida.');
 if(!pronto)pronto=iniciar().catch(e=>{pronto=null;throw e;});await pronto;
 if(!vozes.has(voz))vozes.set(voz,new Float32Array(await (await baixar(base+'voices/'+voz+'.bin')).arrayBuffer()));
 medidas.carregamentoMs=performance.now()-inicio;const inicioFonemas=performance.now();
 // This eSpeak build misdecodes accented text passed through argv.
 // Write explicit UTF-8 bytes instead, keeping composed Portuguese accents.
 const entrada=new TextEncoder().encode(String(texto).normalize('NFC'));
 const motor=await espeakFn({wasmBinary:espeakWasm,arguments:['--phonout','fala','-q','--ipa=3','-b','1','-v','pt-br','-f','texto.txt'],preRun:[m=>m.FS.writeFile('texto.txt',entrada)],locateFile:n=>'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/'+n,print:()=>{},printErr:()=>{}});
 let fonemas=motor.FS.readFile('fala',{encoding:'utf8'}).trim();
 // Match Misaki's generic eSpeak mapping for Kokoro v1.0.
 for(const [a,b] of [['aɪ','I'],['aʊ','W'],['dʒ','ʤ'],['eɪ','A'],['oʊ','O'],['əʊ','Q'],['tʃ','ʧ'],['ɔɪ','Y']])fonemas=fonemas.replaceAll(a,b);
 const ids=[...fonemas.replace(/[\u200d^\-]/g,'').replace(/\s+/g,' ')].filter(c=>Object.hasOwn(vocab,c)).map(c=>vocab[c]);if(!ids.length)throw new Error('Não foi possível preparar a pronúncia em português.');
 medidas.fonemasMs=performance.now()-inicioFonemas;const inicioInferencia=performance.now();
 const partes=[];let total=0;
 for(let inicio=0;inicio<ids.length;inicio+=500){const trecho=ids.slice(inicio,inicio+500),tokens=[0,...trecho,0],estilo=vozes.get(voz).slice(trecho.length*256,trecho.length*256+256);const saida=await session.run({input_ids:new ort.Tensor('int64',BigInt64Array.from(tokens,BigInt),[1,tokens.length]),style:new ort.Tensor('float32',estilo,[1,256]),speed:new ort.Tensor('float32',new Float32Array([1]),[1])});const pcm=saida.waveform?.data||saida[session.outputNames[0]].data;partes.push(pcm);total+=pcm.length;}
 const pcm=new Float32Array(total);let offset=0;for(const parte of partes){pcm.set(parte,offset);offset+=parte.length;}medidas.inferenciaMs=performance.now()-inicioInferencia;if(gpu){const device=await ort.env.webgpu.device;if(device)await device.queue.onSubmittedWorkDone();}medidas.operacoesGPU=operacoesGPU-gpuAntes;medidas.gpuConfirmada=gpu&&medidas.operacoesGPU>0;medidas.totalMs=performance.now()-inicio;medidas.audioSegundos=total/24000;medidas.rtf=(medidas.totalMs-medidas.carregamentoMs)/1000/medidas.audioSegundos;return wav(pcm);
}
self.onmessage=({data})=>{fila=fila.then(async()=>{try{const buffer=await sintetizar(data);self.postMessage({id:data.id,buffer,medidas},[buffer]);}catch(e){self.postMessage({id:data.id,erro:e.message||'Falha na síntese Kokoro.'});}});};

