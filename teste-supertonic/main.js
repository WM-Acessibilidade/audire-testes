import { dividir, agendar } from './core.mjs';
const el = id => document.getElementById(id);
let worker = null, contexto = null, sessao = 0, url = null;
const numero = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
function botoes(ativo) { el('iniciar').disabled = ativo; el('parar').disabled = !ativo; for (const id of ['voz', 'passos', 'texto']) el(id).disabled = ativo; }
function encerrar() {
  sessao++;
  worker?.terminate(); worker = null;
  if (contexto) { contexto.close().catch(() => {}); contexto = null; }
  botoes(false);
}
el('parar').onclick = () => { encerrar(); el('status').textContent = 'Teste interrompido. A leitura não continuará sozinha.'; };
el('iniciar').onclick = async () => {
  const texto = el('texto').value.trim();
  if (!texto || texto.length > 6000) { el('erro').textContent = 'Digite entre 1 e 6.000 caracteres.'; return; }
  encerrar();
  const minhaSessao = sessao, partes = dividir(texto), passos = Number(el('passos').value);
  const inicio = performance.now();
  let fim = null, primeiro = null, carregamento = 0, geracaoTotal = 0, duracaoTotal = 0, pausas = 0, espera = 0, indice = 0, pendente = false, tocados = 0;
  const gravacao = [];
  el('erro').textContent = ''; el('resultados').replaceChildren();
  el('resumo').textContent = 'Carregamento em andamento.';
  el('audio').pause(); el('audio').removeAttribute('src'); el('audio').load();
  if (url) { URL.revokeObjectURL(url); url = null; }
  botoes(true); el('status').textContent = 'Preparando o motor de voz. O primeiro carregamento pode demorar.';
  const resumo = () => {
    el('resumo').textContent = `Carregamento: ${numero(carregamento)} segundos. Espera até o início da fala: ${primeiro === null ? 'ainda preparando' : numero(primeiro) + ' segundos'}. Gerados ${indice} de ${partes.length} trechos; áudio: ${numero(duracaoTotal)} segundos. Interrupções por falta de áudio: ${pausas}, somando ${numero(espera)} segundos. Fator médio de geração: ${duracaoTotal ? numero(geracaoTotal / duracaoTotal) : 'ainda não disponível'}.`;
  };
  const falhar = textoErro => { if (minhaSessao !== sessao) return; encerrar(); el('erro').textContent = textoErro; el('status').textContent = 'Teste encerrado com erro.'; };
  try {
    contexto = new AudioContext(); const ctx = contexto;
    await ctx.resume();
    if (minhaSessao !== sessao) return;
    if (ctx.state !== 'running') throw new Error('audio');
    worker = new Worker('/teste-supertonic/worker.js?v=1', { type: 'module' });
    const w = worker;
    function proximo() {
      if (minhaSessao !== sessao || pendente || indice >= partes.length || indice - tocados >= 4) return;
      pendente = true; w.postMessage({ tipo: 'gerar', texto: partes[indice], indice, passos });
    }
    w.onerror = () => falhar('Não foi possível iniciar o motor de voz neste navegador. Tente recarregar a página.');
    w.onmessage = ({ data }) => {
      if (minhaSessao !== sessao) return;
      if (data.tipo === 'erro') { falhar(data.texto); return; }
      if (data.tipo === 'progresso') { el('status').textContent = data.texto; return; }
      if (data.tipo === 'pronto') { carregamento = data.carregamento; resumo(); el('status').textContent = 'Motor carregado. Preparando o primeiro trecho.'; proximo(); return; }
      if (data.tipo !== 'audio') return;
      try {
        const pcm = data.pcm, duracao = pcm.length / data.taxa;
        if (!pcm.length || !Number.isFinite(duracao)) throw new Error('audio');
        pendente = false; indice++;
        const buffer = ctx.createBuffer(1, pcm.length, data.taxa); buffer.copyToChannel(pcm, 0);
        const source = ctx.createBufferSource(); source.buffer = buffer; source.connect(ctx.destination);
        const plano = agendar(ctx.currentTime, fim, duracao);
        if (primeiro === null) primeiro = (performance.now() - inicio) / 1000 + 0.03;
        if (plano.atraso) { pausas++; espera += plano.atraso; }
        fim = plano.fim; geracaoTotal += data.geracao; duracaoTotal += duracao; gravacao.push(pcm);
        const tr = document.createElement('tr');
        for (const valor of [indice, numero(data.geracao), numero(duracao), numero(data.geracao / duracao)]) { const td = document.createElement('td'); td.textContent = valor; tr.append(td); }
        el('resultados').append(tr); resumo();
        if (indice === 1) el('status').textContent = 'Leitura iniciada. Os próximos trechos serão preparados durante a reprodução.';
        source.onended = async () => {
          if (minhaSessao !== sessao) return;
          tocados++;
          if (tocados === partes.length) {
            // WAV is built only after live playback, so file preparation cannot affect the measurement.
            let writeWavFile;
            try { ({ writeWavFile } = await import('./helper.js')); }
            catch { falhar('A leitura terminou, mas não foi possível preparar a gravação. As medições permanecem disponíveis.'); return; }
            if (minhaSessao !== sessao) return;
            const total = gravacao.reduce((n, p) => n + p.length, 0), todos = new Float32Array(total);
            let pos = 0; for (const p of gravacao) { todos.set(p, pos); pos += p.length; }
            url = URL.createObjectURL(new Blob([writeWavFile(todos, data.taxa)], { type: 'audio/wav' })); el('audio').src = url;
            resumo(); encerrar(); el('status').textContent = 'Teste concluído. As medições e a gravação estão disponíveis.';
          } else proximo();
        };
        source.start(plano.inicio); proximo();
      } catch { falhar('Não foi possível reproduzir o áudio do teste. Recarregue a página e tente novamente.'); }
    };
    w.postMessage({ tipo: 'iniciar', voz: el('voz').value });
  } catch { falhar('Não foi possível iniciar a reprodução. Tente novamente mantendo a página em primeiro plano.'); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && worker) { encerrar(); el('status').textContent = 'Teste interrompido porque a página saiu do primeiro plano. Inicie novamente para obter uma medição comparável.'; } });
window.addEventListener('pagehide', encerrar);
