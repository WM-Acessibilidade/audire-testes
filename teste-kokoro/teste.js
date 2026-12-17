const $=id=>document.getElementById(id);let worker=null,timer=null,turno=0,url='',pronto=false;
function suporte(){const isolado=globalThis.crossOriginIsolated&&typeof SharedArrayBuffer!=='undefined';$('paralelo').disabled=!isolado;$('suporte').textContent=isolado?'O navegador permite isolamento para testar processamento paralelo.':'Este navegador ou esta página não liberou processamento paralelo. A comparação com um núcleo está disponível.';if(!isolado)$('threads').value='1';}
function encerrar(){clearTimeout(timer);turno++;worker?.terminate();worker=null;$('compacto').disabled=false;$('completo').disabled=false;$('cancelar').disabled=true;}
$('cancelar').onclick=()=>{encerrar();$('status').textContent='Teste cancelado.';};
async function iniciar(){
 $('compacto').disabled=true;$('completo').disabled=true;
 try{if(!globalThis.crossOriginIsolated&&'serviceWorker'in navigator){await navigator.serviceWorker.register('./sw.js',{scope:'./'});await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),8000))]);if(!sessionStorage.getItem('audire_kokoro_isolamento')){sessionStorage.setItem('audire_kokoro_isolamento','1');location.reload();return;}}}catch{}
 suporte();pronto=true;$('compacto').disabled=false;$('completo').disabled=false;$('status').textContent='Escolha um modelo para iniciar a comparação.';
}
for(const modelo of ['compacto','completo'])$(modelo).onclick=()=>{
 if(!pronto)return;const texto=$('texto').value.trim();if(!texto){$('erro').textContent='Informe um texto para comparar.';return;}encerrar();$('audio').pause();$('audio').removeAttribute('src');$('audio').load();if(url)URL.revokeObjectURL(url);url='';$('erro').textContent='';const atual=turno,voz=$('voz').value,threads=$('threads').value;let rodada=1;
 $('compacto').disabled=true;$('completo').disabled=true;$('cancelar').disabled=false;
 worker=new Worker('../data/audire-kokoro-benchmark-worker.js?v=1&modelo='+modelo+'&threads='+threads,{type:'module'});
 const enviar=()=>{$('status').textContent='Preparando '+modelo+', rodada '+rodada+' de 3. Na primeira rodada pode ser necessário baixar e carregar o modelo.';clearTimeout(timer);timer=setTimeout(()=>{if(atual!==turno)return;encerrar();$('erro').textContent='O teste excedeu cinco minutos nesta rodada. Nenhum resultado foi presumido.';},300000);worker.postMessage({id:rodada,texto,voz});};
 worker.onmessage=({data})=>{if(atual!==turno)return;if(data.erro){$('erro').textContent=data.erro;encerrar();return;}const m=data.medidas;const tr=document.createElement('tr');const valores=[modelo+' / '+voz,rodada===1?'1 — carregamento':' '+rodada+' — sessão carregada',m.threads,...['carregamentoMs','fonemasMs','inferenciaMs','totalMs'].map(k=>(m[k]/1000).toFixed(2)),m.audioSegundos.toFixed(2),m.rtf.toFixed(2)];for(const valor of valores){const td=document.createElement('td');td.textContent=String(valor).replace(/(\d)\.(\d)/,'$1,$2');tr.append(td);}$('resultados').append(tr);if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob([data.buffer],{type:'audio/wav'}));$('audio').src=url;if(rodada<3){rodada++;enviar();}else{encerrar();$('status').textContent='Teste '+modelo+' concluído. Use os controles para ouvir o áudio. Confira os resultados na tabela.';}};
 worker.onerror=()=>{if(atual!==turno)return;encerrar();$('erro').textContent='Não foi possível executar essa configuração neste navegador.';};enviar();
};
window.addEventListener('pagehide',()=>{encerrar();if(url)URL.revokeObjectURL(url);});iniciar();
