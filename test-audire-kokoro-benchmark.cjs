const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('Comparação Kokoro: modelo completo, isolamento e medidas, com síntese local',async()=>{
 let entradas=[],downloads=0,executados=0;
 const motor=async options=>{assert(options.wasmBinary);assert(options.arguments.includes('-f'));assert(!options.arguments.includes('--'));let bytes;options.preRun[0]({FS:{writeFile:(nome,b)=>{assert.equal(nome,'texto.txt');bytes=b;}}});entradas.push(new TextDecoder().decode(bytes));return {FS:{readFile:()=> 'kafˈɛ'}};};
 const ort={env:{wasm:{}},Tensor:class{},InferenceSession:{create:async()=>({outputNames:['waveform'],run:async()=>{executados++;return {waveform:{data:new Float32Array(24)}};}})}};
 const self={location:{href:'https://testes.audire.pro/data/worker.js?modelo=completo&threads=4'},postMessage:()=>{}};
 let src=fs.readFileSync(__dirname+'/data/audire-kokoro-benchmark-worker.js','utf8').replace("import ort from './vendor/piper/ort.js';",'').replace("await import('https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.js')",'({default:motor})');
 const c={ort,motor,self,URL,SharedArrayBuffer,performance,crossOriginIsolated:true,navigator:{hardwareConcurrency:8},TextEncoder,TextDecoder,Float32Array,BigInt64Array,BigInt,ArrayBuffer,DataView,Map,Object,Promise,String,Math,caches:{open:async()=>{throw Error('indisponível');}},fetch:async url=>{downloads++;if(url.includes('/onnx/'))assert(url.endsWith('/model.onnx'));return {ok:true,arrayBuffer:async()=>new ArrayBuffer(url.endsWith('.bin')?512*256*4:8),json:async()=>({model:{vocab:{k:1,a:2,f:3,'ˈ':4,'ɛ':5}}})};}};
 vm.createContext(c);vm.runInContext(src,c);
 await vm.runInContext("sintetizar({texto:'café ação memória você'.normalize('NFD'),voz:'pf_dora'})",c);
 const primeira=downloads;
 await vm.runInContext("sintetizar({texto:'ciência informações',voz:'pf_dora'})",c);
 assert.deepEqual(entradas,['café ação memória você','ciência informações']);assert.equal(downloads,primeira);assert.equal(executados,2);assert.equal(ort.env.wasm.numThreads,4);const m=vm.runInContext('medidas',c);assert.equal(m.modelo,'model.onnx');assert(m.audioSegundos>0);assert(Number.isFinite(m.rtf));
});
