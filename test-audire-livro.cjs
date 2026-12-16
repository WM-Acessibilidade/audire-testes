const test=require('node:test'),assert=require('node:assert/strict'),core=require('./data/audire-livro-core.js');
test('capítulos explícitos, frases em português e navegação entre parágrafos',()=>{
 const l=core.dividir('Prefácio.\n# Capítulo 1\nO Sr. João chegou. Ela sorriu!\nOutro parágrafo.\n## Capítulo 2\nFim.');
 assert.deepEqual(l.capitulos.map(c=>c.titulo),['Início','Capítulo 1','Capítulo 2']);
 assert.equal(l.frases[core.destino(l,2,'capitulo',1)].texto,'Capítulo 2');
 assert.equal(l.frases[core.destino(l,2,'paragrafo',1)].texto,'Outro parágrafo.');
 assert.equal(core.destino(l,0,'frase',-1),0);
 const ultimo=l.frases.length-1;assert.equal(core.destino(l,ultimo,'capitulo',1),ultimo);
 assert.equal(core.destino(l,ultimo,'capitulo',-1),l.capitulos[1].inicio);
});
test('livros grandes preservam o conteúdo sem precisar de áudio integral',()=>{
 const t='# Primeiro\n'+('Texto de teste. '.repeat(6000))+'\n# Segundo\nFim.';
 const l=core.dividir(t);assert.equal(l.frases.length,6003);assert.equal(l.capitulos.length,2);assert.equal(l.frases.at(-1).texto,'Fim.');assert.notEqual(core.assinatura(t),core.assinatura(t+'!'));
});
test('texto vazio e pontuação preservada',()=>{assert.deepEqual(core.dividir(''),{frases:[],capitulos:[]});assert.equal(core.dividir('Olá, mundo!').frases[0].texto,'Olá, mundo!');});
