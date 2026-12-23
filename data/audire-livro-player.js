(function(){
 'use strict';
 const scriptUrl=document.currentScript.src,core=window.AudireLivroCore,baseVozes={faber:'Piper — Faber',cadu:'Piper — Cadu',jeff:'Piper — Jeff',st_F1:'Supertonic — Feminina 1',st_F2:'Supertonic — Feminina 2',st_F3:'Supertonic — Feminina 3',st_F4:'Supertonic — Feminina 4',st_F5:'Supertonic — Feminina 5',st_M1:'Supertonic — Masculina 1',st_M2:'Supertonic — Masculina 2',st_M3:'Supertonic — Masculina 3',st_M4:'Supertonic — Masculina 4',st_M5:'Supertonic — Masculina 5'};
 const habilitado=r=>r?.reprodutor_config?.tipo==='sintese';
 function montar(root,r){
  const vozes={...baseVozes},motor=window.speechSynthesis,sistemaVozes=new Map();
  const sistema=()=>voz.startsWith('sistema:');
  const idSistema=v=>'sistema:'+encodeURIComponent(v.voiceURI+'|'+v.name+'|'+v.lang);
  function descobrir(){if(!motor||!window.SpeechSynthesisUtterance)return;for(const v of motor.getVoices()){if(/^pt(?:[-_]|$)/i.test(v.lang)&&v.localService===true){const id=idSistema(v);sistemaVozes.set(id,v);vozes[id]='Dispositivo — '+v.name+' ('+v.lang+')';}}}
  descobrir();
  const textoLeitura=typeof r.reprodutor_config?.texto_sintese==='string'&&r.reprodutor_config.texto_sintese.trim()?r.reprodutor_config.texto_sintese:r.roteiro_texto;
  const livro=core.dividir(textoLeitura);if(!livro.frases.length)return;
  root.innerHTML='<p>Leitura sintetizada. Piper e Supertonic podem baixar modelos na primeira utilização. O Supertonic permite escolher três, quatro ou cinco etapas de qualidade. O primeiro carregamento pode baixar centenas de megabytes. As vozes Dispositivo são as vozes locais em português disponibilizadas por este navegador. Use o seletor para navegar por frase, parágrafo ou capítulo.</p><audio id="livroAudio" preload="auto"></audio><div class="controles"><button type="button" id="livroPlay">Reproduzir ou pausar</button><label for="livroModo">Navegar por</label><select id="livroModo"><option value="frase">Frase</option><option value="paragrafo">Parágrafo</option><option value="capitulo">Capítulo</option></select><button type="button" id="livroAnterior">Frase anterior</button><button type="button" id="livroProximo">Próxima frase</button><button type="button" id="livroMenos">Diminuir velocidade</button><button type="button" id="livroMais">Aumentar velocidade</button><p id="livroVel">Velocidade: 1,00×</p><label for="livroVoz">Voz de leitura</label><select id="livroVoz"></select><label for="livroCapitulo">Ir para capítulo</label><select id="livroCapitulo"></select><button type="button" id="livroIr">Ir para capítulo selecionado</button><p id="livroPosicao" aria-live="off"></p><p id="livroTempo" aria-live="off"></p><button type="button" id="livroRetomar" hidden>Continuar de onde parei</button><button type="button" id="livroInicio">Voltar ao início do livro</button><label for="livroNomeMarcador">Nome do marcador (opcional)</label><input id="livroNomeMarcador" maxlength="100"><button type="button" id="livroAdicionar">Adicionar marcador</button><label for="livroMarcadores">Marcadores salvos</label><select id="livroMarcadores"></select><button type="button" id="livroAbrirMarcador">Ir para marcador</button><button type="button" id="livroExcluirMarcador">Excluir marcador</button><p>O ponto de leitura e os marcadores ficam neste navegador. Apagar os dados do navegador pode removê-los.</p><div id="livroStatus" class="status" role="status" aria-live="polite" aria-atomic="true"></div></div>';
  const $=s=>document.getElementById('livro'+s),audio=$('Audio');
  const chave='audire_livro_v1:'+(r.repositorio_id||'avulso')+':'+r.id,versao=core.assinatura(textoLeitura);
  let etapas=5;try{const n=Number(localStorage.getItem('audire_supertonic_etapas'));if([3,4,5].includes(n))etapas=n;}catch{}
  let indice=0,rate=1,voz=r.reprodutor_config?.voz||'faber',marcadores=[],worker=null,serial=0,geracao=0,querTocar=false,emPreparacao=false,atualUrl='',fila=Promise.resolve(),falhaStorage=false,ultimoSalvo=-1,destruido=false;
  let falaSistema=null,sistemaPausado=false,preferenciaSistema='',sessao=0,antecipacao=null;
  function cancelarSistema(){const havia=!!falaSistema;falaSistema=null;sistemaPausado=false;if(havia&&motor)motor.cancel();}
  const cache=new Map(),duracoes=new Map(),pendentes=new Map();let retomada=null,capituloExibido=-1;
  function dizer(t){$('Status').setAttribute('role','status');$('Status').setAttribute('aria-live','polite');$('Status').textContent=t;}
  try{const preferencia=localStorage.getItem('audire_livro_voz');if(vozes[preferencia])voz=preferencia;else if(preferencia?.startsWith('sistema:'))preferenciaSistema=preferencia;const s=JSON.parse(localStorage.getItem(chave)||'null');if(s){if(s.versao===versao){indice=Math.max(0,Math.min(livro.frases.length-1,Number(s.indice)||0));marcadores=Array.isArray(s.marcadores)?s.marcadores.filter(m=>Number.isInteger(m.indice)&&m.indice>=0&&m.indice<livro.frases.length).slice(0,100):[];retomada=indice;}else dizer('O texto do livro mudou. A leitura começa no início e os marcadores anteriores foram descartados.');rate=Math.max(.5,Math.min(2,Number(s.rate)||1));if(vozes[s.voz])voz=s.voz;else if(s.voz?.startsWith('sistema:'))preferenciaSistema=s.voz;}}catch{falhaStorage=true;}
  if(['pf_dora','pm_alex','pm_santa'].includes(voz))voz='st_F1';if(!Object.hasOwn(vozes,voz))voz='faber';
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
  const configuracoes=document.createElement('details');configuracoes.id='livroConfiguracoes';configuracoes.innerHTML='<summary>Configurações de leitura</summary>';for(const k of ['Menos','Mais','Vel','Voz']){const el=$(k);if(k==='Voz'){const label=root.querySelector('label[for=livroVoz]');configuracoes.append(label);}configuracoes.append(el);}const qualidade=document.createElement('div');qualidade.innerHTML='<label for=livroEtapas>Qualidade Supertonic</label><select id=livroEtapas><option value=3>Três etapas — testar menor espera</option><option value=4>Quatro etapas</option><option value=5>Cinco etapas — qualidade já testada</option></select>';configuracoes.append(qualidade);qualidade.querySelector('select').value=String(etapas);const painel=root.parentElement?.querySelector('.roteiro-painel');if(painel)painel.after(configuracoes);else root.after(configuracoes);
  for(const [v,n] of Object.entries(vozes)){const o=document.createElement('option');o.value=v;o.textContent=n;$('Voz').append(o);}$('Voz').value=voz;
  function atualizarVozes(){descobrir();for(const [id,v] of sistemaVozes){if(![...$('Voz').querySelectorAll('option')].some(o=>o.value===id)){const o=document.createElement('option');o.value=id;o.textContent=vozes[id];$('Voz').append(o);}}if(!querTocar&&preferenciaSistema&&sistemaVozes.has(preferenciaSistema)){voz=preferenciaSistema;preferenciaSistema='';$('Voz').value=voz;}}
  motor?.addEventListener('voiceschanged',atualizarVozes);atualizarVozes();
  for(const [i,c] of livro.capitulos.entries()){const o=document.createElement('option');o.value=i;o.textContent=c.titulo;$('Capitulo').append(o);}
  function iniciarWorker(){if(worker)return;worker=new Worker(new URL(voz.startsWith('st_')?'audire-supertonic-worker.js?v=3-preparar':'audire-piper-worker.js',scriptUrl),{type:'module'});
   worker.onmessage=({data})=>{const p=pendentes.get(data.id);if(!p)return;pendentes.delete(data.id);clearTimeout(p.timer);if(data.erro)p.reject(new Error(data.erro));else p.resolve(data.buffer);};
   worker.onerror=()=>{for(const p of pendentes.values()){clearTimeout(p.timer);p.reject(new Error('Não foi possível carregar a síntese neste navegador.'));}pendentes.clear();worker?.terminate();worker=null;};
  }
  function sintetizar(i){
   const v=voz,k=v+':'+i;if(cache.has(k))return cache.get(k);
   const promessa=fila.catch(()=>{}).then(()=>{if(destruido)throw new Error('Leitura encerrada.');if(v!==voz)throw new Error('Voz alterada.');iniciarWorker();return new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pendentes.delete(id);reject(new Error('A preparação da voz demorou demais. Tente novamente.'));worker?.terminate();worker=null;},180000);pendentes.set(id,{resolve,reject,timer});worker.postMessage({id,passos:etapas,texto:livro.frases[i].texto,voz:v.startsWith('st_')?v:'pt_BR-'+v+'-'+(v==='edresson'?'low':'medium')});});}).then(buffer=>{const view=new DataView(buffer);let pos=12,sampleRate=22050,bytesPorAmostra=2,dados=0;while(pos+8<=view.byteLength){const tag=String.fromCharCode(...new Uint8Array(buffer,pos,4)),n=view.getUint32(pos+4,true);if(tag==='fmt '){sampleRate=view.getUint32(pos+12,true);bytesPorAmostra=view.getUint16(pos+22,true)/8*view.getUint16(pos+10,true);}if(tag==='data'){dados=n;break;}pos+=8+n+(n%2);}duracoes.set(k,dados/(sampleRate*bytesPorAmostra));return new Blob([buffer],{type:'audio/wav'});}).catch(e=>{if(cache.get(k)===promessa)cache.delete(k);throw e;});
   fila=promessa;cache.set(k,promessa);while(cache.size>20){const primeiro=cache.keys().next().value;if(primeiro===k)break;cache.delete(primeiro);}return promessa;
  }
  function antecipar(){
   if(sistema())return;
   if(!voz.startsWith('st_')){if(indice+1<livro.frases.length)sintetizar(indice+1).catch(()=>{});return;}
   if(antecipacao)return;
   const v=voz,token=sessao;
   const p=(async()=>{
    while(querTocar&&!destruido&&voz===v&&sessao===token){
     let segundos=0,falta=-1;
     for(let j=indice+1;j<Math.min(livro.frases.length,indice+13);j++){
      const k=v+':'+j;
      if(!cache.has(k)||!duracoes.has(k)){falta=j;break;}
      segundos+=duracoes.get(k);if(segundos>=30*rate)return;
     }
     if(falta<0)return;
     await sintetizar(falta);
    }
   })().catch(()=>{}).finally(()=>{if(antecipacao===p)antecipacao=null;if(querTocar&&!destruido&&sessao!==token)antecipar();});
   antecipacao=p;
  }
  function silencioso(t){$('Status').removeAttribute('role');$('Status').setAttribute('aria-live','off');$('Status').textContent=t;}
  function parar(){querTocar=false;geracao++;sessao++;audio.pause();if(falaSistema&&motor){motor.pause();sistemaPausado=true;}emPreparacao=false;salvar();atualizar();}
  async function tocar(automatico=false){
   if(destruido)return;querTocar=true;const turno=++geracao;atualizar();
   if(sistema()){tocarSistema();return;}
   if(audio.src&&audio.dataset.indice===String(indice)&&audio.dataset.voz===voz&&!audio.ended){try{await audio.play();silencioso('Leitura retomada.');antecipar();}catch{parar();dizer('Use Reproduzir para iniciar a leitura.');}return;}
   emPreparacao=true;silencioso('Preparando leitura. Na primeira vez, aguarde o download da voz.');
   try{const blob=await sintetizar(indice);if(turno!==geracao||!querTocar||destruido)return;if(atualUrl)URL.revokeObjectURL(atualUrl);atualUrl=URL.createObjectURL(blob);audio.src=atualUrl;audio.dataset.indice=indice;audio.dataset.voz=voz;audio.playbackRate=rate;await audio.play();if(turno!==geracao){audio.pause();return;}emPreparacao=false;silencioso('Leitura em andamento.');antecipar();}catch(e){if(turno!==geracao)return;querTocar=false;emPreparacao=false;atualizar();dizer(e.message);}
  }
  function ir(i){const seguir=querTocar;parar();cancelarSistema();indice=Math.max(0,Math.min(livro.frases.length-1,i));audio.removeAttribute('src');audio.load();salvar();atualizar();dizer('Posição: '+livro.frases[indice].texto);if(seguir)tocar();}
  function tocarSistema(){
   const v=sistemaVozes.get(voz);if(!v||!motor){querTocar=false;atualizar();dizer('Esta voz local não está disponível neste aparelho. Escolha outra voz.');return;}
   audio.pause();if(falaSistema&&sistemaPausado){sistemaPausado=false;motor.resume();silencioso('Leitura retomada.');return;}
   cancelarSistema();const u=new window.SpeechSynthesisUtterance(livro.frases[indice].texto.normalize('NFC'));falaSistema=u;u.voice=v;u.lang=v.lang;u.rate=rate;
   u.onstart=()=>{if(falaSistema===u)silencioso('Leitura em andamento.');};
   u.onend=()=>{if(falaSistema!==u)return;falaSistema=null;sistemaPausado=false;if(querTocar)audio.onended();};
   u.onerror=e=>{if(falaSistema!==u)return;falaSistema=null;sistemaPausado=false;querTocar=false;atualizar();dizer('Falha na voz do dispositivo: '+e.error+'. Escolha outra voz ou tente novamente.');};
   try{motor.speak(u);}catch(e){falaSistema=null;querTocar=false;atualizar();dizer('Não foi possível iniciar a voz do dispositivo.');}
  }
  $('Play').onclick=()=>querTocar?parar():tocar();
  $('Modo').onchange=()=>{const m=$('Modo').value;$('Anterior').textContent=m==='frase'?'Frase anterior':m==='paragrafo'?'Parágrafo anterior':'Capítulo anterior';$('Proximo').textContent=m==='frase'?'Próxima frase':m==='paragrafo'?'Próximo parágrafo':'Próximo capítulo';};
  $('Anterior').onclick=()=>ir(core.destino(livro,indice,$('Modo').value,-1));$('Proximo').onclick=()=>ir(core.destino(livro,indice,$('Modo').value,1));
  for(const [id,d] of [['Menos',-.25],['Mais',.25]])$(id).onclick=()=>{rate=Math.max(.5,Math.min(2,rate+d));audio.playbackRate=rate;if(sistema()&&falaSistema){cancelarSistema();if(querTocar)tocar();}salvar();atualizar();dizer($('Vel').textContent);};
  $('Voz').onchange=()=>{const seguir=querTocar;parar();cancelarSistema();preferenciaSistema='';if(!(voz.startsWith('st_')&&$('Voz').value.startsWith('st_'))){worker?.terminate();worker=null;}for(const p of pendentes.values()){clearTimeout(p.timer);p.reject(new Error('Voz alterada.'));}pendentes.clear();fila=Promise.resolve();cache.clear();duracoes.clear();voz=$('Voz').value;try{localStorage.setItem('audire_livro_voz',voz);}catch{}audio.removeAttribute('src');audio.load();salvar();if(voz.startsWith('st_')){iniciarWorker();worker.postMessage({tipo:'preparar',voz});}if(seguir)tocar();};
  $('Etapas').onchange=()=>{etapas=Number($('Etapas').value);try{localStorage.setItem('audire_supertonic_etapas',String(etapas));}catch{}$('Voz').onchange();};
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
  window.addEventListener('pagehide',()=>{querTocar=false;geracao++;audio.pause();cancelarSistema();salvar();destruido=true;worker?.terminate();if(atualUrl)URL.revokeObjectURL(atualUrl);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)salvar();});
  listarMarcadores();atualizar();if(falhaStorage)dizer('O armazenamento local está indisponível; a retomada poderá não ser salva.');else if(retomada>0)dizer('Ponto de leitura recuperado. Use Reproduzir ou Continuar de onde parei.');
  return {audio,livro};
 }
 window.AudireLivroPlayer={habilitado,montar};
})();

