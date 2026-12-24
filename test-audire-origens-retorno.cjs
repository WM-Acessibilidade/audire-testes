const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('tabelas exibem contagens por origem, sem inventar localização antiga e escapando textos',()=>{
 const s=fs.readFileSync(__dirname+'/admin-estatisticas.html','utf8'),a=s.indexOf('function mostrar('),b=s.indexOf('async function consultar',a),nodes={};
 const el=id=>nodes[id]||(nodes[id]={});
 const context={el,num:x=>String(x||0),esc:x=>String(x??'').replaceAll('<','&lt;')};vm.createContext(context);vm.runInContext(s.slice(a,b),context);
 context.mostrar({totais:{acessos_repositorios:3,acessos_roteiros:2,reproducoes:1},repositorios:[{titulo:'Acervo',origens:[{origem_pais:'Portugal',origem_unidade:'Lisboa',acessos:2},{acessos:1}]}],roteiros:[{titulo:'Livro',repositorio_titulo:'Acervo',origens:[{origem_pais:'<país>',origem_unidade:'Região',acessos:2,reproducoes:1}]}]},'','');
 assert.match(nodes.repos.innerHTML,/Portugal/);assert.match(nodes.repos.innerHTML,/Lisboa/);assert.match(nodes.repos.innerHTML,/Não informado/);assert.match(nodes.roteiros.innerHTML,/&lt;país>/);assert.equal((nodes.repos.innerHTML.match(/<tr>/g)||[]).length,2);
});
test('sintaxe e rótulos seguros nas páginas de configuração e leitura',()=>{
 for(const name of ['admin-estatisticas','admin-repositorio','admin-roteiro','repositorio','roteiro']){
  const s=fs.readFileSync(__dirname+'/'+name+'.html','utf8');for(const m of s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1],{filename:name});
  if(name==='roteiro'||name==='repositorio')assert.match(s,/getElementById\('voltar'\)\.textContent=String/);
 }
});
