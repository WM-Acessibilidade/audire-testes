const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{parseHTML}=require('linkedom');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function ambiente(voz='pf_dora'){
 const {window}=parseHTML('<html><body><main id="player"></main></body></html>'),document=window.document;
 Object.defineProperty(document,'currentScript',{value:{src:'https://testes.audire.pro/data/audire-livro-player.js'}});
 const select=Object.getPrototypeOf(document.createElement('select'));Object.defineProperty(select,'value',{configurable:true,get(){return this._v??this.querySelector('option')?.getAttribute('value')??'';},set(v){this._v=String(v);}});
 let tocadas=0;const pedidos=[],proto=window.HTMLElement.prototype;
 proto.play=function(){tocadas++;this._paused=false;return Promise.resolve();};proto.pause=function(){this._paused=true;};proto.load=function(){this.currentTime=0;};
 Object.defineProperty(proto,'src',{configurable:true,get(){return this.getAttribute('src')||'';},set(v){this.setAttribute('src',v);}});
 class Worker{terminate(){}postMessage(p){pedidos.push({...p,worker:this});}}
 const c={window,document,Worker,URL,Blob,DataView,Uint8Array,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem:()=>{}}};vm.createContext(c);
 for(const p of ['core','player'])vm.runInContext(fs.readFileSync(__dirname+'/data/audire-livro-'+p+'.js','utf8'),c);
 c.window.AudireLivroPlayer.montar(document.getElementById('player'),{id:'reserva',reprodutor_config:{tipo:'sintese',voz},roteiro_texto:'# Um\n'+Array.from({length:30},(_,i)=>'Frase '+i+'.').join(' ')+'\n# Dois\nFinal.'});
 const $=s=>document.getElementById('livro'+s);
 async function liberar(){assert(pedidos.length);const p=pedidos.shift(),buffer=new ArrayBuffer(124),v=new DataView(buffer);for(const [i,s]of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let j=0;j<s.length;j++)v.setUint8(i+j,s.charCodeAt(j));v.setUint32(16,16,true);v.setUint16(22,1,true);v.setUint32(24,10,true);v.setUint16(34,16,true);v.setUint32(40,80,true);p.worker.onmessage({data:{id:p.id,buffer}});await tick();}
 return {$,pedidos,liberar,tocadas:()=>tocadas};
}
test('Kokoro espera 12 segundos medidos; Piper começa com a primeira frase',async()=>{
 for(const voz of ['pf_dora','faber']){
  const a=ambiente(voz),p=a.$('Play').onclick();await tick();
  await a.liberar();
  if(voz==='pf_dora'){
   assert.equal(a.tocadas(),0);await a.liberar();assert.equal(a.tocadas(),0);await a.liberar();
  }
  await p;assert.equal(a.tocadas(),1);a.$('Play').onclick();
  while(a.pedidos.length)await a.liberar();
 }
});
test('pausar durante a preparação impede reprodução tardia e nova antecipação',async()=>{
 const a=ambiente(),p=a.$('Play').onclick();await tick();await a.liberar();
 a.$('Play').onclick();await a.liberar();await p;
 assert.equal(a.tocadas(),0);assert.equal(a.pedidos.length,0);assert.equal(a.$('Play').getAttribute('aria-pressed'),'false');
});
test('a reserva é reposta durante a reprodução, limitada a doze frases futuras',async()=>{
 const a=ambiente(),p=a.$('Play').onclick();await tick();
 for(let i=0;i<3;i++)await a.liberar();await p;
 let futuras=0;while(a.pedidos.length){await a.liberar();futuras++;assert(futuras<=12);}
 assert(futuras>4,'mais reserva que as quatro frases anteriores');
 assert.equal(futuras,6,'oito frases futuras totalizam 32 segundos; duas já estavam prontas');
 a.$('Play').onclick();
});
test('saltar de capítulo durante a reserva toca apenas o destino escolhido',async()=>{
 const a=ambiente(),anterior=a.$('Play').onclick();await tick();
 a.$('Capitulo').value='1';a.$('Ir').onclick();
 let tentativas=0;while(a.pedidos.length){await a.liberar();assert(++tentativas<8);}
 await anterior;assert.equal(a.tocadas(),1);assert.equal(a.$('Audio').dataset.indice,'31');
 assert.match(a.$('Posicao').textContent,/Dois/);a.$('Play').onclick();
});
