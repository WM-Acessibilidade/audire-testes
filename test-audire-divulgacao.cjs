const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const api=require('./data/audire-divulgacao.js');
test('divulgação internacional respeita países marcados e todas as unidades, mantendo o local original',()=>{
 const r={pais:'Brasil',pais_codigo:'BR',unidade_codigo:'SC',divulgacao_paises:['PT','AO']};
 assert.equal(api.corresponde(r,'PT','Lisboa','Portugal'),true);
 assert.equal(api.corresponde(r,'AO','Luanda','Angola'),true);
 assert.equal(api.corresponde(r,'US','','Estados Unidos'),false);
 assert.equal(api.corresponde(r,'BR','SC','Brasil'),true);
 assert.equal(api.corresponde(r,'BR','DF','Brasil'),false);
 assert.equal(r.pais_codigo,'BR');assert.equal(r.unidade_codigo,'SC');
 assert.equal(api.corresponde({...r,divulgacao_paises:['BR']},'BR','DF','Brasil'),true);
});
test('limpeza, remoção de todos os países e prevalência do repositório',()=>{
 assert.deepEqual(api.limpar(['pt','PT',' ao ','<script>',null,3]),['AO','PT']);
 assert.deepEqual(api.limpar('PT'),[]);
 assert.deepEqual(api.efetiva({divulgacao_paises:['US']},{divulgacao_paises:['AO']}),['AO']);
 assert.deepEqual(api.efetiva({divulgacao_paises:['US']},{divulgacao_paises:[]}),[]);
 assert.deepEqual(api.efetiva({divulgacao_paises:['US']},null),['US']);
 assert.equal(api.corresponde({pais:'Brasil',pais_codigo:'BR',unidade_codigo:'SC',divulgacao_paises:[]},'PT','','Portugal'),false);
});
test('scripts das páginas alteradas têm sintaxe válida e carregam o módulo antes de usá-lo',()=>{
 for(const name of ['admin-repositorio','admin-roteiro','admin-roteiros','criar-repositorio','repositorios']){
  const source=fs.readFileSync(__dirname+'/'+name+'.html','utf8');
  assert.ok(source.includes('data/audire-divulgacao.js'));
  for(const m of source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1],{filename:name});
 }
});
