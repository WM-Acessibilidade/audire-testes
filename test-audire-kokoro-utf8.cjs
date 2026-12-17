const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('Kokoro: acentos UTF-8 em arquivo, normalização NFC e reutilização do WASM',async()=>{
 let entradas=[],downloads=0,executados=0;
 const motor=async options=>{assert(options.wasmBinary);assert(options.arguments.includes('-f'));assert(!options.arguments.includes('--'));let bytes;options.preRun[0]({FS:{writeFile:(nome,b)=>{assert.equal(nome,'texto.txt');bytes=b;}}});entradas.push(new TextDecoder().decode(bytes));return {FS:{readFile:()=> 'kafˈɛ'}};};
 const ort={env:{wasm:{}},Tensor:class{},InferenceSession:{create:async()=>({outputNames:['waveform'],run:async()=>{executados++;return {waveform:{data:new Float32Array(24)}};}})}};
 const self={postMessage:()=>{}};
 let src=fs.readFileSync(__dirname+'/data/audire-kokoro-worker.js','utf8').replace("import ort from './vendor/piper/ort.js';",'').replace("await import('https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.js')",'({default:motor})');
 const c={ort,motor,self,TextEncoder,TextDecoder,Float32Array,BigInt64Array,BigInt,ArrayBuffer,DataView,Map,Object,Promise,String,Math,caches:{open:async()=>{throw Error('indisponível');}},fetch:async url=>{downloads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(url.endsWith('.bin')?512*256*4:8),json:async()=>({model:{vocab:{k:1,a:2,f:3,'ˈ':4,'ɛ':5}}})};}};
 vm.createContext(c);vm.runInContext(src,c);
 await vm.runInContext("sintetizar({texto:'café ação memória você'.normalize('NFD'),voz:'pf_dora'})",c);
 const primeira=downloads;
 await vm.runInContext("sintetizar({texto:'ciência informações',voz:'pf_dora'})",c);
 assert.deepEqual(entradas,['café ação memória você','ciência informações']);assert.equal(downloads,primeira);assert.equal(executados,2);
});
