export function dividir(texto, limite = 240) {
  const palavras = texto.trim().split(/\s+/).filter(Boolean), partes = [];
  let atual = '';
  for (const palavra of palavras) {
    if (atual && atual.length + palavra.length + 1 > limite) { partes.push(atual); atual = ''; }
    if (palavra.length > limite) {
      if (atual) { partes.push(atual); atual = ''; }
      for (let i = 0; i < palavra.length; i += limite) partes.push(palavra.slice(i, i + limite));
    } else atual += (atual ? ' ' : '') + palavra;
    if (/[.!?]$/.test(atual) && atual.length >= 120) { partes.push(atual); atual = ''; }
  }
  if (atual) partes.push(atual);
  return partes;
}
export function agendar(agora, fimAnterior, duracao) {
  const primeiro = fimAnterior === null;
  const atraso = primeiro ? 0 : Math.max(0, agora - fimAnterior);
  const inicio = primeiro || atraso > 0 ? agora + 0.03 : fimAnterior;
  return { inicio, fim: inicio + duracao, atraso: atraso > 0.08 ? atraso + 0.03 : 0 };
}
