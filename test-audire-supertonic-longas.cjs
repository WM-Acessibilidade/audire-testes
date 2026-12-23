const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('frases longas são geradas em partes sem alterar o texto e devolvem um único áudio',async()=>{
 const {dividir}=await import('./teste-supertonic/core.mjs');
 const texto='Ofegante, respiração opressa, não acostumado àquela secura, '.repeat(35).trim();
 const chamadas=[];let concluir;const resposta=new Promise(r=>concluir=r);
 const motor={sampleRate:10,async call(t,lang,style,steps){assert(t.length<=240);assert.equal(lang,'pt');assert.equal(steps,5);chamadas.push(t);return {wav:[.1,.2],duration:[.2]};}};
 const c={console,Float32Array,dividir,loadTextToSpeech:async()=>({textToSpeech:motor}),loadVoiceStyle:async()=>({}),writeWavFile:(pcm)=>{assert.equal(pcm.length,chamadas.length*2);return new ArrayBuffer(44+pcm.length*2);},self:{postMessage:concluir}};
 vm.runInNewContext(fs.readFileSync('data/audire-supertonic-worker.js','utf8').replace(/^import[^\n]*\n/gm,''),c);
 c.self.onmessage({data:{id:77,texto,voz:'st_F1'}});
 const data=await resposta;assert.equal(data.id,77);assert(!data.erro);assert(chamadas.length>1);assert.equal(chamadas.join(' '),texto);assert(data.buffer.byteLength>44);
});
