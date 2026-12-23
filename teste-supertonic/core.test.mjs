import test from 'node:test';
import assert from 'node:assert/strict';
import { dividir, agendar } from './core.mjs';
test('preserva o texto e limita trechos para controlar memória no celular', () => {
  const texto = 'A família foi à biblioteca. A ciência também conta histórias. '.repeat(70).trim();
  const partes = dividir(texto);
  assert.ok(partes.length > 15);
  assert.ok(partes.every(p => p.length <= 240));
  assert.equal(partes.join(' '), texto);
  assert.deepEqual(dividir('   '), []);
  assert.ok(dividir('a'.repeat(800)).every(p => p.length <= 240));
});
test('agenda sem espaço quando a próxima fala já está pronta', () => {
  assert.deepEqual(agendar(4, 10, 3), { inicio: 10, fim: 13, atraso: 0 });
});
test('conta falta de áudio mas separa espera inicial e tolerância do relógio', () => {
  assert.equal(agendar(6, null, 3).atraso, 0);
  const pausa = agendar(12, 10, 3);
  assert.equal(pausa.atraso, 2.03);
  assert.equal(pausa.inicio, 12.03);
  assert.equal(agendar(10.01, 10, 3).atraso, 0);
});
