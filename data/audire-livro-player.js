(function(){
 'use strict';
 const scriptUrl=document.currentScript.src,core=window.AudireLivroCore,vozes={faber:'Piper — Faber',cadu:'Piper — Cadu',jeff:'Piper — Jeff',edresson:'Piper — Edresson',pf_dora:'Kokoro — Dora',pm_alex:'Kokoro — Alex',pm_santa:'Kokoro — Santa'};
 const habilitado=r=>r?.categoria==='livros-periodicos'&&!!r.repositorio_id&&r.leitura_livro?.ativa===true;
 function montar(root,r){
  const livro=core.dividir(r.roteiro_texto);if(!livro.frases.length)return;
  root.innerHTML='<p>Leitura sintetizada. Na primeira utilização, a voz será baixada para este aparelho. Use o seletor para navegar por frase, parágrafo ou capítulo.</p><audio id="livroAudio" preload="auto"></audio><div class="controles"><button type="button" id="livroPlay">Reproduzir ou pausar</button><label for="livroModo">Navegar por</label><select id="livroModo"><option value="frase">Frase</option><option value="paragrafo">Parágrafo</option><option value="capitulo">Capítulo</option></select><button type="button" id="livroAnterior">Frase anterior</button><button type="button" id="livroProximo">Próxima frase</button><button type="button" id="livroMenos">Diminuir velocidade</button><button type="button" id="livroMais">Aumentar velocidade</button><p id="livroVel">Velocidade: 1,00×</p><label for="livroVoz">Voz de leitura</label><select id="livroVoz"></select><label for="livroCapitulo">Ir para capítulo</label><select id="livroCapitulo"></select><button type="button" id="livroIr">Ir para capítulo selecionado</button><p id="livroPosicao" aria-live="off"></p><p id="livroTempo" aria-live="off"></p><button type="button" id="livroRetomar" hidden>Continuar de onde parei</button><button type="button" id="livroInicio">Voltar ao início do livro</button><label for="livroNomeMarcador">Nome do marcador (opcional)</label><input id="livroNomeMarcador" maxlength="100"><button type="button" id="livroAdicionar">Adicionar marcador</button><label for="livroMarcadores">Marcadores salvos</label><select id="livroMarcadores"></select><button type="button" id="livroAbrirMarcador">Ir para marcador</button><button type="button" id="livroExcluirMarcador">Excluir marcador</button><p>O ponto de leitura e os marcadores ficam neste navegador. Apagar os dados do navegador pode removê-los.</p><div id="livroStatus" class="status" role="status" aria-live="polite" aria-atomic="true"></div></div>';
  const $=s=>document.getElementById('livro'+s),audio=$('Audio');
  const chave='audire_livro_v1:'+r.repositorio_id+':'+r.id,versao=core.assinatura(r.roteiro_texto);
  let indice=0,rate=1,voz=r.leitura_livro.voz||'faber',marcadores=[],worker=null,serial=0,geracao=0,querTocar=false,emPreparacao=false,atualUrl='',fila=Promise.resolve(),falhaStorage=false,ultimoSalvo=-1,destruido=false;
  const cache=new Map(),duracoes=new Map(),pendentes=new Map();let retomada=null,capituloExibido=-1;
  function dizer(t){$('Status').setAttribute('role','status');$('Status').setAttribute('aria-live','polite');$('Status').textContent=t;}
  try{const preferencia=localStorage.getItem('audire_livro_voz');if(vozes[preferencia])voz=preferencia;const s=JSON.parse(localStorage.getItem(chave)||'null');if(s){if(s.versao===versao){indice=Math.max(0,Math.min(livro.frases.length-1,Number(s.indice)||0));marcadores=Array.isArray(s.marcadores)?s.marcadores.filter(m=>Number.isInteger(m.indice)&&m.indice>=0&&m.indice<livro.frases.length).slice(0,100):[];retomada=indice;}else dizer('O texto do livro mudou. A leitura começa no início e os marcadores anteriores foram descartados.');rate=Math.max(.5,Math.min(2,Number(s.rate)||1));if(vozes[s.voz])voz=s.voz;}}catch{falhaStorage=true;}
  function salvar(){try{localStorage.setItem(chave,JSON.stringify({versao,indice,rate,voz,marcadores}));ultimoSalvo=indice;}catch{if(!falhaStorage)dizer('Não foi possível salvar a posição neste navegador.');falhaStorage=true;}}
  function atualizar(){
   const f=livro.frases[indice],c=livro.capitulos[f.capitulo];
   $('Posicao').textContent=c.titulo+'. Frase '+(indice+1)+' de '+livro.frases.length+'.';$('Vel').textContent='Velocidade: '+rate.toFixed(2).replace('.',',')+'×';
   $('Play').setAttribute('aria-pressed',String(querTocar));$('Anterior').disabled=indice===0;$('Proximo').disabled=indice===livro.frases.length-1;
   if(capituloExibido!==f.capitulo){$('Capitulo').value=String(f.capitulo);capituloExibido=f.capitulo;}
   const fim=livro.capitulos[f.capitulo+1]?.inicio??livro.frases.length;
   let segundos=0;for(let j=indice;j<fim;j++){const n=duracoes.get(voz+':'+j);segundos+=n??(livro.frases[j].texto.split(/\s+/).length/2.5);}
   segundos=Math.max(0,(segundos-(Number(audio.currentTime)||0))/rate);const min=Math.ceil(segundos/60);
   $('Tempo').textContent='Tempo restante estimado no capítulo: '+(min<=1?'menos de 1 minuto':min+' minutos')+'.';
  }
  function listarMarcadores(){const s=$('Marcadores');s.replaceChildren();for(const [i,m] of marcadores.entries()){const o=document.createElement('option');o.value=i;o.textContent=m.nome;s.append(o);}for(const k of ['AbrirMarcador','ExcluirMarcador'])$(k).disabled=!marcadores.length;}
  const configuracoes=document.createElement('details');configuracoes.id='livroConfiguracoes';configuracoes.innerHTML='<summary>Configurações de leitura</summary>';for(const k of ['Menos','Mais','Vel','Voz']){const el=$(k);if(k==='Voz'){const label=root.querySelector('label[for=livroVoz]');configuracoes.append(label);}configuracoes.append(el);}const painel=root.parentElement?.querySelector('.roteiro-painel');if(painel)painel.after(configuracoes);else root.after(configuracoes);
  for(const [v,n] of Object.entries(vozes)){const o=document.createElement('option');o.value=v;o.textContent=n;$('Voz').append(o);}$('Voz').value=voz;
  for(const [i,c] of livro.capitulos.entries()){const o=document.createElement('option');o.value=i;o.textContent=c.titulo;$('Capitulo').append(o);}
  function iniciarWorker(){if(worker)return;worker=new Worker(new URL(voz.startsWith('p')?'audire-kokoro-worker.js':'audire-piper-worker.js',scriptUrl),{type:'module'});
   worker.onmessage=({data})=>{const p=pendentes.get(data.id);if(!p)return;pendentes.delete(data.id);clearTimeout(p.timer);if(data.erro)p.reject(new Error(data.erro));else p.resolve(data.buffer);};
   worker.onerror=()=>{for(const p of pendentes.values()){clearTimeout(p.timer);p.reject(new Error('Não foi possível carregar a síntese neste navegador.'));}pendentes.clear();worker?.terminate();worker=null;};
  }
  function sintetizar(i){
   const v=voz,k=v+':'+i;if(cache.has(k))return cache.get(k);
   const promessa=fila.catch(()=>{}).then(()=>{if(destruido)throw new Error('Leitura encerrada.');if(v!==voz)throw new Error('Voz alterada.');iniciarWorker();return new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pendentes.delete(id);reject(new Error('A preparação da voz demorou demais. Tente novamente.'));worker?.terminate();worker=null;},180000);pendentes.set(id,{resolve,reject,timer});worker.postMessage({id,texto:livro.frases[i].texto,voz:v.startsWith('p')?v:'pt_BR-'+v+'-'+(v==='edresson'?'low':'medium')});});}).then(buffer=>{const view=new DataView(buffer);let pos=12,sampleRate=22050,bytesPorAmostra=2,dados=0;while(pos+8<=view.byteLength){const tag=String.fromCharCode(...new Uint8Array(buffer,pos,4)),n=view.getUint32(pos+4,true);if(tag==='fmt '){sampleRate=view.getUint32(pos+12,true);bytesPorAmostra=view.getUint16(pos+22,true)/8*view.getUint16(pos+10,true);}if(tag==='data'){dados=n;break;}pos+=8+n+(n%2);}duracoes.set(k,dados/(sampleRate*bytesPorAmostra));return new Blob([buffer],{type:'audio/wav'});}).catch(e=>{cache.delete(k);throw e;});
   fila=promessa;cache.set(k,promessa);while(cache.size>6){const primeiro=cache.keys().next().value;if(primeiro===k)break;cache.delete(primeiro);}return promessa;
  }
  function antecipar(){
   const limite=voz.startsWith('p')?4:1;
   for(let j=indice+1;j<Math.min(livro.frases.length,indice+1+limite);j++)sintetizar(j).catch(()=>{});
  }
  function silencioso(t){$('Status').removeAttribute('role');$('Status').setAttribute('aria-live','off');$('Status').textContent=t;}
  function parar(){querTocar=false;geracao++;audio.pause();emPreparacao=false;salvar();atualizar();}
  async function tocar(automatico=false){
   if(destruido)return;querTocar=true;const turno=++geracao;atualizar();
   if(audio.src&&audio.dataset.indice===String(indice)&&audio.dataset.voz===voz&&!audio.ended){try{await audio.play();silencioso('Leitura retomada.');antecipar();}catch{parar();dizer('Use Reproduzir para iniciar a leitura.');}return;}
   emPreparacao=true;silencioso('Preparando leitura. Na primeira vez, aguarde o download da voz.');
   try{const blob=await sintetizar(indice);if(!automatico&&voz.startsWith('p')){const fim=Math.min(livro.frases.length,indice+3);for(let j=indice+1;j<fim;j++)await sintetizar(j);} if(turno!==geracao||!querTocar||destruido)return;if(atualUrl)URL.revokeObjectURL(atualUrl);atualUrl=URL.createObjectURL(blob);audio.src=atualUrl;audio.dataset.indice=indice;audio.dataset.voz=voz;audio.playbackRate=rate;await audio.play();if(turno!==geracao){audio.pause();return;}emPreparacao=false;silencioso('Leitura em andamento.');antecipar();}catch(e){if(turno!==geracao)return;querTocar=false;emPreparacao=false;atualizar();dizer(e.message);}
  }
  function ir(i){const seguir=querTocar;parar();indice=Math.max(0,Math.min(livro.frases.length-1,i));audio.removeAttribute('src');audio.load();salvar();atualizar();dizer('Posição: '+livro.frases[indice].texto);if(seguir)tocar();}
  $('Play').onclick=()=>querTocar?parar():tocar();
  $('Modo').onchange=()=>{const m=$('Modo').value;$('Anterior').textContent=m==='frase'?'Frase anterior':m==='paragrafo'?'Parágrafo anterior':'Capítulo anterior';$('Proximo').textContent=m==='frase'?'Próxima frase':m==='paragrafo'?'Próximo parágrafo':'Próximo capítulo';};
  $('Anterior').onclick=()=>ir(core.destino(livro,indice,$('Modo').value,-1));$('Proximo').onclick=()=>ir(core.destino(livro,indice,$('Modo').value,1));
  for(const [id,d] of [['Menos',-.25],['Mais',.25]])$(id).onclick=()=>{rate=Math.max(.5,Math.min(2,rate+d));audio.playbackRate=rate;salvar();atualizar();dizer($('Vel').textContent);};
  $('Voz').onchange=()=>{const seguir=querTocar;parar();worker?.terminate();worker=null;for(const p of pendentes.values()){clearTimeout(p.timer);p.reject(new Error('Voz alterada.'));}pendentes.clear();fila=Promise.resolve();cache.clear();voz=$('Voz').value;try{localStorage.setItem('audire_livro_voz',voz);}catch{}audio.removeAttribute('src');audio.load();salvar();if(seguir)tocar();};
  $('Ir').onclick=()=>ir(livro.capitulos[Number($('Capitulo').value)].inicio);
  $('Inicio').onclick=()=>ir(0);
  $('Retomar').hidden=!(retomada>0);$('Retomar').onclick=()=>{ir(retomada);tocar();};
  $('Adicionar').onclick=()=>{if(marcadores.length>=100){dizer('Limite de 100 marcadores atingido.');return;}marcadores.push({indice,nome:$('NomeMarcador').value.trim()||livro.capitulos[livro.frases[indice].capitulo].titulo+' — frase '+(indice+1)});$('NomeMarcador').value='';listarMarcadores();salvar();dizer('Marcador adicionado.');};
  $('AbrirMarcador').onclick=()=>{const m=marcadores[Number($('Marcadores').value)];if(m)ir(m.indice);};
  $('ExcluirMarcador').onclick=()=>{marcadores.splice(Number($('Marcadores').value),1);listarMarcadores();salvar();dizer('Marcador excluído.');};
  audio.onended=()=>{if(!querTocar)return;if(indice+1<livro.frases.length){indice++;salvar();tocar(true);}else{querTocar=false;salvar();atualizar();dizer('Fim do livro.');}};
  audio.ontimeupdate=()=>{atualizar();if(ultimoSalvo!==indice)salvar();};
  audio.onerror=()=>{if(audio.getAttribute('src')){parar();dizer('Não foi possível reproduzir este trecho. Use Reproduzir para tentar novamente.');}};
  window.addEventListener('pageshow',()=>{destruido=false;});
  window.addEventListener('pagehide',()=>{querTocar=false;geracao++;audio.pause();salvar();destruido=true;worker?.terminate();if(atualUrl)URL.revokeObjectURL(atualUrl);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)salvar();});
  listarMarcadores();atualizar();if(falhaStorage)dizer('O armazenamento local está indisponível; a retomada poderá não ser salva.');else if(retomada>0)dizer('Ponto de leitura recuperado. Use Reproduzir ou Continuar de onde parei.');
  return {audio,livro};
 }
 window.AudireLivroPlayer={habilitado,montar};
})();
