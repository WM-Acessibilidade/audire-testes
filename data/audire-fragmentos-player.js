(function(){
 'use strict';
 const core=window.AudireFragmentos;
 function habilitado(r){return r?.reprodutor_config?.tipo==='fragmentos'&&r.reprodutor_config.audio_url===r.audio_url&&r.reprodutor_config.fragmentos?.length>0;}
 function iniciar(audio,elemento,r){
  const cfg=core.validar(r.reprodutor_config),select=document.getElementById('modoConteudo'),status=document.getElementById('modoConteudoStatus');let modo='completo',decoded=null,objectUrl='',generation=0,preparando=false,tratadoPronto=false,fragmentoAtual=null,total=Number(r.audio_duracao_segundos)||cfg.duracao;
  const visual=elemento.querySelector('[data-tempo-visual]'),acessivel=elemento.querySelector('[data-tempo-acessivel]'),fmt=window.AudireAudioTempo;
  function texto(el,s){if(el.firstChild?.nodeType===3&&el.childNodes.length===1)el.firstChild.data=s;else el.textContent=s;}
  function atualizar(){atualizarNavegacao();atualizarFragmento();const p=Math.max(0,Math.min(total,Number(audio.currentTime)||0));texto(visual,'Tempo: '+fmt.formatar(p)+' / '+fmt.formatar(total));texto(acessivel,'Tempo decorrido: '+fmt.porExtenso(p)+'. Duração total: '+fmt.porExtenso(total)+'.');}
  const anterior=document.getElementById('fragmentoAnterior'),proximo=document.getElementById('fragmentoProximo');
  function fragmentosDoModo(){if(cfg.tratamento)return core.plano(cfg,modo);let offset=0;return cfg.fragmentos.filter(f=>modo==='completo'||f.tipo===modo).map(f=>{const inicio=modo==='completo'?f.inicio:offset;offset+=f.fim-f.inicio;return{...f,inicio,fim:inicio+f.fim-f.inicio};});}
  function destino(delta){const lista=fragmentosDoModo(),t=Math.max(0,Number(audio.currentTime)||0),indice=lista.findIndex(f=>t>=f.inicio-.000001&&t<f.fim-.000001);let alvo;
   if(indice>=0)alvo=indice+delta;
   else if(delta>0)alvo=lista.findIndex(f=>f.inicio>t+.000001);
   else{alvo=-1;for(let i=0;i<lista.length;i++)if(lista[i].inicio<t-.000001)alvo=i;}
   return alvo>=0&&alvo<lista.length?{fragmento:lista[alvo],indice:alvo,total:lista.length}:null;
  }
  function atualizarFragmento(){
   if(preparando)return;
   const lista=fragmentosDoModo(),t=Math.max(0,Number(audio.currentTime)||0);
   let indice=lista.findIndex(f=>t>=f.inicio-.000001&&t<f.fim-.000001);
   if(indice<0)for(let i=0;i<lista.length;i++)if(lista[i].inicio<=t)indice=i;
   const terminou=t>=total,marca=modo+':'+indice+':'+terminou;
   if(marca===fragmentoAtual)return;
   fragmentoAtual=marca;
   texto(status,terminou?'Reprodução concluída.':indice<0?'Aguardando início do primeiro fragmento.':'Fragmento '+(indice+1)+' de '+lista.length+': '+lista[indice].nome+'.');
  }
  function atualizarNavegacao(){if(anterior)anterior.disabled=preparando||!destino(-1);if(proximo)proximo.disabled=preparando||!destino(1);}
  function navegar(delta){if(preparando)return;const alvo=destino(delta);if(!alvo)return;audio.currentTime=alvo.fragmento.inicio;atualizar();}
  if(anterior)anterior.onclick=()=>navegar(-1);if(proximo)proximo.onclick=()=>navegar(1);
  async function decodificar(){if(decoded)return decoded;const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)throw new Error('Este navegador não oferece a seleção de conteúdo. O áudio completo continua disponível.');const ctx=new Ctx();try{const resp=await fetch(r.audio_url);if(!resp.ok)throw new Error('Não foi possível carregar o áudio para selecionar o conteúdo.');const size=Number(resp.headers.get('Content-Length'))||0;if(size>128*1024*1024)throw new Error('Arquivo acima do limite de seleção de conteúdo neste navegador.');const b=await resp.arrayBuffer();if(b.byteLength>128*1024*1024)throw new Error('Arquivo acima do limite.');const buffer=await ctx.decodeAudioData(b);if(buffer.length*buffer.numberOfChannels*4>core.MAX_BYTES)throw new Error('Este áudio ultrapassa o limite de seleção de conteúdo neste dispositivo.');const pcm={sampleRate:buffer.sampleRate,channels:Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i))};core.audioValido(pcm);decoded=pcm;return pcm;}finally{await ctx.close();}}
  const controls=['play','back','forward','fragmentoAnterior','fragmentoProximo','slower','faster'].map(id=>document.getElementById(id)).filter(Boolean);
  select.onchange=async(autoIniciar=false)=>{const requested=select.value,previous=modo,ticket=++generation,wasPlaying=autoIniciar===true||!audio.paused,rate=audio.playbackRate,at=cfg.tratamento&&!tratadoPronto?(Number(audio.currentTime)||0):core.original(cfg,previous,Number(audio.currentTime)||0);audio.pause();preparando=true;select.disabled=true;controls.forEach(b=>b.disabled=true);status.textContent='Preparando o modo de escuta selecionado...';
   try{let source=r.audio_url,nextUrl='',nextTotal=cfg.duracao;
    if(requested!=='completo'||cfg.tratamento){const pcm=await decodificar(),track=core.juntar(pcm,cfg,requested);nextUrl=URL.createObjectURL(new Blob([core.wav16(track)],{type:'audio/wav'}));source=nextUrl;nextTotal=track.channels[0].length/track.sampleRate;}
    if(ticket!==generation){if(nextUrl)URL.revokeObjectURL(nextUrl);return;}
    const oldUrl=objectUrl;objectUrl=nextUrl;tratadoPronto=!!objectUrl;modo=requested;total=nextTotal;
    audio.addEventListener('loadedmetadata',()=>{audio.currentTime=Math.min(total,core.virtual(cfg,modo,at));audio.playbackRate=rate;atualizar();if(wasPlaying)audio.play().catch(()=>{status.textContent='Modo selecionado. Use Reproduzir ou pausar para continuar.';});},{once:true});audio.src=source;audio.load();if(oldUrl)URL.revokeObjectURL(oldUrl);
    fragmentoAtual=null;atualizar();
   }catch(e){select.value=previous;status.textContent=e.message||'Não foi possível mudar o modo de escuta. O modo anterior foi preservado.';}
   finally{if(ticket===generation){preparando=false;select.disabled=false;controls.forEach(b=>b.disabled=false);atualizar();}}
  };
  if(cfg.tratamento){const tocarOriginal=audio.play.bind(audio);audio.play=async()=>{if(tratadoPronto)return tocarOriginal();if(preparando)return;await select.onchange(true);};}
  for(const tipo of ['audiodescricao','historia']){const option=select.querySelector('option[value="'+tipo+'"]');if(option&&!cfg.fragmentos.some(f=>f.tipo===tipo)){option.disabled=true;option.textContent+=' — sem fragmentos';}}
  ['timeupdate','loadedmetadata','durationchange','ended','seeked'].forEach(e=>audio.addEventListener(e,atualizar));atualizar();
  window.addEventListener('pagehide',()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);decoded=null;});
  return{atualizar,total:()=>total,anterior:()=>navegar(-1),proximo:()=>navegar(1)};
 }
 window.AudireFragmentosPlayer={habilitado,iniciar};
})();


