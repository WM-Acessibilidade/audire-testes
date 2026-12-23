import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { dividir, agendar } from './core.mjs';
function ambiente() {
  const nodes = new Map(), eventos = {}, workers = [], sources = [];
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, { value: id === 'texto' ? 'Uma frase longa de exemplo para verificar a leitura. '.repeat(20) : id === 'passos' ? '2' : 'F1', textContent: '', disabled: false, children: [], append(v) { this.children.push(v); }, replaceChildren() { this.children = []; }, pause() {}, load() {}, removeAttribute() {} });
    return nodes.get(id);
  };
  class Worker {
    constructor() { this.messages = []; workers.push(this); }
    postMessage(m) { this.messages.push(m); }
    terminate() { this.terminated = true; }
  }
  class AudioContext {
    state = 'running'; currentTime = 0;
    async resume() {}
    async close() { this.state = 'closed'; }
    createBuffer() { return { copyToChannel() {} }; }
    createBufferSource() { const s = { connect() {}, start(t) { this.startTime = t; } }; sources.push(s); return s; }
  }
  const source = readFileSync(new URL('./main.js', import.meta.url), 'utf8').replace(/^import[^\n]+\n/, '');
  vm.runInNewContext(source, { dividir, agendar, Worker, AudioContext, performance, Float32Array, URL, Blob, console,
    document: { getElementById: node, createElement: () => ({ append() {}, textContent: '' }), addEventListener: (k, f) => { eventos[k] = f; }, hidden: false }, window: { addEventListener() {} } });
  return { node, workers, sources };
}
test('parar durante carregamento descarta respostas tardias e não inicia a fala', async () => {
  const a = ambiente(); await a.node('iniciar').onclick();
  const w = a.workers[0];
  a.node('parar').onclick();
  w.onmessage({ data: { tipo: 'pronto', carregamento: 1 } });
  assert.equal(w.terminated, true);
  assert.equal(w.messages.length, 1);
  assert.equal(a.sources.length, 0);
  assert.equal(a.node('iniciar').disabled, false);
});
test('limita a reserva a quatro trechos e retoma a geração quando um termina', async () => {
  const a = ambiente(); await a.node('iniciar').onclick(); const w = a.workers[0];
  w.onmessage({ data: { tipo: 'pronto', carregamento: 1 } });
  for (let i = 0; i < 4; i++) w.onmessage({ data: { tipo: 'audio', pcm: new Float32Array(100), taxa: 10, geracao: 0.1, indice: i } });
  assert.equal(w.messages.filter(m => m.tipo === 'gerar').length, 4);
  assert.equal(a.sources.length, 4);
  assert.equal(a.sources[1].startTime, 10.03);
  await a.sources[0].onended();
  assert.equal(w.messages.filter(m => m.tipo === 'gerar').length, 5);
  a.node('parar').onclick();
});
