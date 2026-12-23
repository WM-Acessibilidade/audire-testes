import { loadTextToSpeech, loadVoiceStyle } from './helper.js';
const base = 'https://huggingface.co/Supertone/supertonic-2/resolve/75e6727618a02f323c720cba9478152d4bc16ca4';
let motor, estilo, vozAtual;
self.onmessage = async ({ data }) => {
  try {
    if (data.tipo === 'iniciar') {
      const t = performance.now();
      if (!motor) {
        const resultado = await loadTextToSpeech(base + '/onnx', { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }, (_, i, total) => self.postMessage({ tipo: 'progresso', texto: `Carregando modelo ${i} de ${total}.` }));
        motor = resultado.textToSpeech;
      }
      if (vozAtual !== data.voz) { estilo = await loadVoiceStyle([base + '/voice_styles/' + data.voz + '.json']); vozAtual = data.voz; }
      self.postMessage({ tipo: 'pronto', carregamento: (performance.now() - t) / 1000 });
    } else if (data.tipo === 'gerar') {
      const t = performance.now();
      const { wav, duration } = await motor.call(data.texto, 'pt', estilo, data.passos, 1, 0);
      const pcm = Float32Array.from(wav.slice(0, Math.floor(duration[0] * motor.sampleRate)));
      self.postMessage({ tipo: 'audio', indice: data.indice, pcm, taxa: motor.sampleRate, geracao: (performance.now() - t) / 1000 }, [pcm.buffer]);
    }
  } catch (e) {
    console.error(e);
    self.postMessage({ tipo: 'erro', texto: 'Não foi possível carregar ou gerar a voz Supertonic. Verifique a conexão e tente novamente; se persistir, este navegador pode não ser compatível.' });
  }
};
