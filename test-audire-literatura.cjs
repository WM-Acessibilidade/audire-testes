const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const literatura=require('./data/audire-literatura.js');
assert.deepEqual(literatura.limpar({categoria:'livros-periodicos'}),{genero_literario:null,subgenero_literario:null});
assert.equal(literatura.limpar({categoria:'outros',genero_literario:'fantasia'}).genero_literario,null);
assert.equal(literatura.limpar({categoria:'livros-periodicos',genero_literario:'fantasia',subgenero_literario:'epica'}).subgenero_literario,'epica');
assert.equal(literatura.limpar({categoria:'livros-periodicos',genero_literario:'fantasia',subgenero_literario:'cyberpunk'}).subgenero_literario,null);
assert.equal(literatura.html({categoria:'livros-periodicos',genero_literario:'fantasia',subgenero_literario:'epica'}),'<p class="classificacao-literaria">Fantasia — Fantasia épica</p>');
assert.equal(literatura.html({categoria:'livros-periodicos'}),'');
for(const html of ['admin-repositorio','admin-roteiro','admin-roteiros','criar-repositorio','repositorios','repositorio','roteiro']){
 const src=fs.readFileSync(path.join(__dirname,html+'.html'),'utf8');
 for(const m of src.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1],{filename:html+'.html'});
}
console.log('Catálogo, normalização e sintaxe das páginas: OK.');
if(process.env.AUDIRE_UI_TESTS==='1')(async()=>{
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage();
 await page.setContent('<form><label for="categoria">Categoria</label><select id="categoria"><option value="outros">Outros</option><option value="livros-periodicos">Livros</option></select></form>');
 await page.addScriptTag({path:path.join(__dirname,'data/audire-literatura.js')});
 await page.evaluate(()=>window.campos=AudireLiteratura.montar('categoria'));
 assert.equal(await page.locator('#generoLiterario').isVisible(),false);
 await page.selectOption('#categoria','livros-periodicos');
 assert.equal(await page.locator('#generoLiterario').isVisible(),true);
 assert.equal(await page.locator('#subgeneroLiterario').isDisabled(),true);
 await page.selectOption('#generoLiterario','fantasia');await page.selectOption('#subgeneroLiterario','epica');
 await page.selectOption('#generoLiterario','ficcao-cientifica');
 assert.equal(await page.inputValue('#subgeneroLiterario'),'');
 assert.equal(await page.locator('#subgeneroLiterario option[value="epica"]').count(),0);
 assert.equal(await page.locator('#generoLiterario').getAttribute('required'),null);
 await page.evaluate(()=>campos.preencher({categoria:'livros-periodicos',genero_literario:'fantasia',subgenero_literario:'epica'},true));
 assert.equal(await page.locator('#generoLiterario').isDisabled(),true);
 assert.equal(await page.inputValue('#subgeneroLiterario'),'epica');
 await browser.close();console.log('Catálogo, campos opcionais, dependência, limpeza do subgênero e bloqueio de herança: OK.');
})().catch(e=>{console.error(e);process.exitCode=1});
