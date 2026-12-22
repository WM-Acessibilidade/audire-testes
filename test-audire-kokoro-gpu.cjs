const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('data/audire-kokoro-gpu-worker.js','utf8').replace("await import(runtime+'ort.webgpu.min.mjs')","await runtimeMock()").replace("await import('https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.js')","await espeakMock()");
async function run(gpu, adapter, profiling=true){
 const messages=[], files=[],providers=[],fetches=[];let creates=0,rt;
 const ctx={URL,TextEncoder,Float32Array,Int64Array:BigInt64Array,BigInt64Array,ArrayBuffer,DataView,performance,
 navigator:adapter===undefined?{}:{gpu:{requestAdapter:async()=>adapter}},
 self:{location:{href:'https://testes.audire.pro/data/worker.js?motor='+gpu},postMessage:m=>messages.push(m)},
 fetch:async u=>{fetches.push(u);return {ok:true,json:async()=>({model:{vocab:{a:1}}}),arrayBuffer:async()=>u.endsWith('.bin')?new Float32Array(512*256).buffer:new ArrayBuffer(8)};},
 espeakMock:async()=>({default:async opt=>{assert.ok(opt.arguments.includes('pt-br'));const FS={writeFile:(p,bytes)=>files.push(new TextDecoder().decode(bytes)),readFile:()=> 'aaa'};opt.preRun[0]({FS});return {FS};}})
 };
 ctx.runtimeMock=async()=>{
 rt={};rt.env={wasm:{},webgpu:{device:{queue:{onSubmittedWorkDone:async()=>{}}}}};
 rt.Tensor=class{constructor(type,data,dims){}};
 rt.InferenceSession={create:async(_m,opt)=>{creates++;providers.push(opt.executionProviders[0]);return {run:async()=>{if(gpu==='webgpu'&&profiling)rt.env.webgpu.profiling.ondata({});return {waveform:{data:new Float32Array(24000)}};}};}};
 return rt;
 };
 vm.createContext(ctx);vm.runInContext(source,ctx);
 for(let i=1;i<=3;i++){ctx.self.onmessage({data:{id:i,texto:'A memória e a ciência.',voz:'pf_dora'}});await vm.runInContext('fila',ctx);}
 return {messages,files,creates,providers,fetches};
}
test('GPU indisponível não baixa modelo nem gera resultado falso',async()=>{for(const adapter of [undefined,null,{isFallbackAdapter:true}]){const r=await run('webgpu',adapter);assert.equal(r.creates,0);assert.equal(r.fetches.length,0);assert.equal(r.messages.filter(m=>m.erro).length,3);}});
test('GPU usa FP32 e preserva UTF-8, voz portuguesa e sessão',async()=>{const r=await run('webgpu',{});assert.equal(r.creates,1);assert.equal(r.providers[0],'webgpu');assert.ok(r.fetches.some(u=>u.endsWith('/onnx/model.onnx')));assert.deepEqual(r.files,Array(3).fill('A memória e a ciência.'));const results=r.messages.filter(m=>m.buffer);assert.equal(results.length,3);for(const m of results){assert.equal(m.medidas.gpuConfirmada,true);assert.equal(m.medidas.audioSegundos,1);assert.equal(new DataView(m.buffer).getUint32(24,true),24000);}});
test('Sem registros de perfil não presume atividade GPU',async()=>{const r=await run('webgpu',{},false);assert.equal(r.messages.filter(m=>m.buffer).length,3);for(const m of r.messages.filter(m=>m.buffer))assert.equal(m.medidas.gpuConfirmada,false);});
test('Referência CPU usa modelo compacto e mantém sessão',async()=>{const r=await run('wasm');assert.equal(r.providers[0],'wasm');assert.equal(r.creates,1);assert.ok(r.fetches.some(u=>u.endsWith('model_quantized.onnx')));assert.equal(r.messages.filter(m=>m.buffer).length,3);});

