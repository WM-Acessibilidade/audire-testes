(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AudireFragmentos=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const MAX_BYTES=256*1024*1024,tipos=['audiodescricao','historia'];
 function validar(c={},duracao){
  if(!c||typeof c!=='object'||Array.isArray(c))throw new Error('Configuração de reprodutor inválida.');
  const tipo=c.tipo||'padrao';if(!['padrao','fragmentos','sintese'].includes(tipo))throw new Error('Escolha um reprodutor válido.');
  if(c.texto_sintese!=null&&(typeof c.texto_sintese!=='string'||c.texto_sintese.length>500000))throw new Error('O texto para síntese deve ter até 500.000 caracteres.');
  const d=Number(duracao??c.duracao??0);if(!Number.isFinite(d)||d<0)throw new Error('Duração inválida.');
  const lista=c.fragmentos??[];if(!Array.isArray(lista)||lista.length>2000)throw new Error('Use até 2.000 fragmentos.');
  const ids=new Set(),fragmentos=lista.map((f,i)=>{if(!f||typeof f!=='object')throw new Error('Fragmento inválido.');
   const a=f.inicio,b=f.fim,id=String(f.id||'f'+(i+1));if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>d+.001)throw new Error('O início e o fim de cada fragmento devem estar dentro do áudio.');
   if(!tipos.includes(f.tipo))throw new Error('Classifique cada fragmento como audiodescrição ou história.');
   if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||ids.has(id))throw new Error('Identificador de fragmento inválido ou repetido.');ids.add(id);
   const si=Number(f.silencio_inicio||0),sf=Number(f.silencio_fim||0);if(!Number.isFinite(si)||!Number.isFinite(sf)||si<0||sf<0||si+sf>b-a)throw new Error('Margens de silêncio inválidas.');
   return{id,...(c.tratamento?{silencio_inicio:si,silencio_fim:sf}:{}),tipo:f.tipo,nome:String(f.nome||'Fragmento '+(i+1)).slice(0,160),inicio:a,fim:Math.min(b,d)};
  }).sort((a,b)=>a.inicio-b.inicio);
  for(let i=1;i<fragmentos.length;i++)if(fragmentos[i].inicio<fragmentos[i-1].fim-1e-7)throw new Error('Os fragmentos não podem se sobrepor.');
  let tratamento;if(c.tratamento){if(c.tratamento.modo!=='original'||!Number.isFinite(c.tratamento.pausa_final)||c.tratamento.pausa_final<0||c.tratamento.pausa_final>10)throw new Error('Tratamento de reprodução inválido.');tratamento={modo:'original',normalizar:c.tratamento.normalizar===true,pausa_final:c.tratamento.pausa_final,sequencia_completa:c.tratamento.sequencia_completa===true};}
  return{versao:1,tipo,usar_compressao_padrao:c.usar_compressao_padrao===true,...(tratamento?{tratamento}:{}),...(c.texto_sintese?.trim()?{texto_sintese:c.texto_sintese}:{}),...(tipo==='sintese'?{voz:(/^st_[FM][1-5]$/.test(c.voz)||['faber','cadu','jeff','pf_dora','pm_alex','pm_santa'].includes(c.voz))?c.voz:'faber'}:{}),duracao:d,audio_url:String(c.audio_url||'').slice(0,3000),fragmentos};
 }
 function intervalos(c,modo){return modo==='completo'?[{inicio:0,fim:c.duracao}]:c.fragmentos.filter(f=>f.tipo===modo);}
 function total(c,modo){if(c.tratamento)return plano(c,modo).at(-1)?.fim||0;return intervalos(c,modo).reduce((s,f)=>s+f.fim-f.inicio,0);}
 function original(c,modo,t){if(c.tratamento){const ps=plano(c,modo);for(const p of ps)if(t<p.fim)return p.original_inicio+Math.min(Math.max(0,t-p.inicio),p.original_fim-p.original_inicio);return ps.at(-1)?.original_fim||0;}let p=Math.max(0,Number(t)||0);const lista=intervalos(c,modo);for(const f of lista){const d=f.fim-f.inicio;if(p<d)return f.inicio+p;p-=d;}return lista.at(-1)?.fim||0;}
 function virtual(c,modo,t){if(c.tratamento){const ps=plano(c,modo);for(const p of ps){if(t<=p.original_inicio)return p.inicio;if(t<p.original_fim)return p.inicio+t-p.original_inicio;}return ps.at(-1)?.fim||0;}let p=0;for(const f of intervalos(c,modo)){if(t<=f.inicio)return p;if(t<f.fim)return p+t-f.inicio;p+=f.fim-f.inicio;}return p;}
 function audioValido(a){if(!a||!Number.isFinite(a.sampleRate)||a.sampleRate<8000||a.sampleRate>192000||![1,2].includes(a.channels?.length)||!a.channels[0].length||a.channels.some(c=>c.length!==a.channels[0].length))throw new Error('Áudio mono ou estéreo inválido.');if(a.channels[0].length*a.channels.length*4>MAX_BYTES)throw new Error('Este áudio ultrapassa o limite de edição de 256 MB descomprimidos.');return a.channels[0].length;}
 function tamanho(n,ch){if(n<1||n*ch*4>MAX_BYTES)throw new Error('O áudio resultante ultrapassa o limite de edição ou ficaria vazio.');}
 function inserir(a,c,id,pos,dur){
  const n=audioValido(a),sr=a.sampleRate,f=c.fragmentos.find(x=>x.id===id),p=Math.round(pos*sr),len=Math.round(dur*sr);if(![.5,1].includes(dur)||!f||p<Math.round(f.inicio*sr)||p>Math.round(f.fim*sr))throw new Error('Pause o cursor dentro do fragmento e escolha meio segundo ou um segundo.');tamanho(n+len,a.channels.length);
  const at=p/sr,delta=len/sr,channels=a.channels.map(ch=>{const out=new Float32Array(n+len);out.set(ch.subarray(0,p));out.set(ch.subarray(p),p+len);return out;});
  const fragmentos=c.fragmentos.map(x=>x.id===id?{...x,fim:x.fim+delta}:x.inicio>=at-1e-7?{...x,inicio:x.inicio+delta,fim:x.fim+delta}:x.fim>at?{...x,fim:x.fim+delta}:{...x});
  return{audio:{sampleRate:sr,channels},config:validar({...c,fragmentos,duracao:(n+len)/sr}),posicao:at};
 }
 function remover(a,c,id,pos,dur){
  const n=audioValido(a),sr=a.sampleRate,f=c.fragmentos.find(x=>x.id===id),start=Math.round(pos*sr),len=Math.round(dur*sr),end=start+len;
  if(![.5,1].includes(dur)||!f||start<Math.round(f.inicio*sr)||end>Math.round(f.fim*sr)||len<1||start<0||end>n)throw new Error('O intervalo de silêncio deve caber inteiro no fragmento.');
  // Deliberately conservative: never classify merely quiet speech as silence.
  for(const ch of a.channels)for(let i=start;i<end;i++)if(!Number.isFinite(ch[i])||Math.abs(ch[i])>1e-7)throw new Error('Não foi identificado silêncio seguro em todo o intervalo. A remoção foi bloqueada; nenhum áudio foi alterado.');
  const delta=len/sr,p=start/sr,q=end/sr,map=t=>t<=p?t:t>=q?t-delta:p;
  const fragmentos=c.fragmentos.map(x=>({...x,inicio:map(x.inicio),fim:map(x.fim)}));if(fragmentos.some(x=>x.fim<=x.inicio))throw new Error('A remoção apagaria um fragmento inteiro.');tamanho(n-len,a.channels.length);
  const channels=a.channels.map(ch=>{const out=new Float32Array(n-len);out.set(ch.subarray(0,start));out.set(ch.subarray(end),start);return out;});
  return{audio:{sampleRate:sr,channels},config:validar({...c,fragmentos,duracao:(n-len)/sr}),posicao:p};
 }
 function normalizar(a,f){
  audioValido(a);const sr=a.sampleRate,start=Math.round(f.inicio*sr),end=Math.min(a.channels[0].length,Math.round(f.fim*sr));if(start<0||end<=start)throw new Error('Fragmento inválido.');
  let peak=0,energy=0,count=0;const block=Math.max(1,Math.round(sr*.02));
  for(let p=start;p<end;p+=block){let e=0,k=0;for(const ch of a.channels)for(let i=p;i<Math.min(p+block,end);i++){const x=ch[i];if(!Number.isFinite(x))throw new Error('O fragmento contém amostras inválidas.');peak=Math.max(peak,Math.abs(x));e+=x*x;k++;}if(e/k>1e-6){energy+=e;count+=k;}}
  if(!count||peak<.001)throw new Error('Não há sinal suficiente para normalizar este fragmento.');
  // One constant gain for both channels, RMS target -20 dBFS, peak ceiling -1 dBFS.
  const gain=Math.min(.1/Math.sqrt(energy/count),Math.pow(10,-1/20)/peak,Math.pow(10,12/20));
  const channels=a.channels.map(ch=>{const out=ch.slice();for(let i=start;i<end;i++)out[i]*=gain;return out;});return{sampleRate:sr,channels};
 }
 function plano(c,modo){
  let offset=0;let fs=c.fragmentos.filter(f=>modo==='completo'||f.tipo===modo);if(modo==='completo'&&!c.tratamento.sequencia_completa){const all=[];let at=0;for(const f of fs){if(f.inicio>at)all.push({id:'livre_'+at,tipo:'livre',nome:'Áudio não classificado',inicio:at,fim:f.inicio});all.push(f);at=f.fim;}if(at<c.duracao)all.push({id:'livre_final',tipo:'livre',nome:'Áudio não classificado',inicio:at,fim:c.duracao});fs=all;}
  return fs.map((f,i)=>{const pausa=f.tipo==='livre'?0:Math.max(0,c.tratamento.pausa_final-(f.silencio_fim||0)-(fs[i+1]?.silencio_inicio||0)),inicio=offset;offset+=f.fim-f.inicio+pausa;return{...f,original_inicio:f.inicio,original_fim:f.fim,inicio,fim:offset,pausa};});
 }
 function ganho(a,start,end){
  const block=Math.max(1,Math.round(a.sampleRate*.02));let peak=0,e=0,n=0;
  for(let p=start;p<end;p+=block){let sum=0,k=0;for(const ch of a.channels)for(let i=p;i<Math.min(end,p+block);i++){const v=ch[i];if(!Number.isFinite(v))throw new Error('Amostra inválida.');peak=Math.max(peak,Math.abs(v));sum+=v*v;k++;}if(sum/k>1e-6){e+=sum;n+=k;}}
  return n&&peak?Math.min(.1/Math.sqrt(e/n),Math.pow(10,-1/20)/peak,Math.pow(10,12/20)):1;
 }
 function tratar(a,c,modo){
  audioValido(a);const sr=a.sampleRate,ps=plano(c,modo),partes=ps.map(p=>({start:Math.round(p.original_inicio*sr),end:Math.min(a.channels[0].length,Math.round(p.original_fim*sr)),pausa:Math.round(p.pausa*sr)}));
  const n=partes.reduce((v,p)=>v+p.end-p.start+p.pausa,0);tamanho(n,a.channels.length);const channels=a.channels.map(()=>new Float32Array(n));let offset=0;
  for(const p of partes){const g=c.tratamento.normalizar?ganho(a,p.start,p.end):1;for(let k=0;k<channels.length;k++)for(let j=p.start;j<p.end;j++)channels[k][offset+j-p.start]=a.channels[k][j]*g;offset+=p.end-p.start+p.pausa;}
  return{sampleRate:sr,channels};
 }
 function juntar(a,c,modo){
  if(c.tratamento)return tratar(a,c,modo);
  audioValido(a);const sr=a.sampleRate,lista=intervalos(c,modo).map(f=>({start:Math.round(f.inicio*sr),end:Math.min(a.channels[0].length,Math.round(f.fim*sr))}));const n=lista.reduce((s,f)=>s+f.end-f.start,0);if(!n)throw new Error('Não há fragmentos desse tipo neste roteiro.');tamanho(n,a.channels.length);
  return{sampleRate:sr,channels:a.channels.map(ch=>{const out=new Float32Array(n);let p=0;for(const f of lista){out.set(ch.subarray(f.start,f.end),p);p+=f.end-f.start;}return out;})};
 }
 function wav16(a){const n=audioValido(a),ch=a.channels.length,out=new ArrayBuffer(44+n*ch*2),v=new DataView(out),str=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));};str(0,'RIFF');v.setUint32(4,out.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,a.sampleRate,true);v.setUint32(28,a.sampleRate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*ch*2,true);for(let i=0;i<n;i++)for(let c=0;c<ch;c++)v.setInt16(44+(i*ch+c)*2,Math.max(-32768,Math.min(32767,Math.round(a.channels[c][i]*32768))),true);return out;}
 function pacotePartes(wav,config){const json=new TextEncoder().encode(JSON.stringify(config));if(json.length>1024*1024)throw new Error('As marcações ultrapassam o limite.');const chunk=new Uint8Array(8+json.length+(json.length%2));chunk.set([97,100,99,102]);new DataView(chunk.buffer).setUint32(4,json.length,true);chunk.set(json,8);new DataView(wav).setUint32(4,wav.byteLength+chunk.length-8,true);return[ new Uint8Array(wav),chunk ];}
 function pacote(wav,config){const parts=pacotePartes(wav,config),out=new Uint8Array(parts[0].length+parts[1].length);out.set(parts[0]);out.set(parts[1],parts[0].length);return out.buffer;}
 return{plano,ganho,MAX_BYTES,validar,intervalos,total,original,virtual,audioValido,inserir,remover,normalizar,juntar,wav16,pacotePartes,pacote};
});


