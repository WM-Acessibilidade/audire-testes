(function(root){
  'use strict';
  // Catálogo inicial do Audire, inspirado nos agrupamentos literários do Thema.
  // IDs próprios e estáveis: a lista pode crescer sem alterar registros existentes.
  const lista=[
    // Agrupamento simplificado do ramo YF do Thema; rótulos próprios do Audire.
    ["infantil-juvenil","Literatura infantil e juvenil",[["ficcao","Ficção infantil e juvenil"],["classica","Ficção clássica"],["aventura","Ação e aventura"],["fantasia","Fantasia"],["ficcao-cientifica","Ficção científica"],["policial","Crime e mistério"],["terror","Terror e histórias de fantasmas"],["tradicionais","Contos tradicionais, mitos e lendas"],["religiosa","Histórias religiosas e espirituais"],["relacionamentos","Histórias de relacionamentos"],["familia","Histórias de família e do lar"],["natureza-animais","Histórias de natureza e animais"],["escola","Histórias escolares"],["versos","Histórias em versos"],["reais","Histórias reais narradas como ficção"]]],
    ['ficcao-literaria','Ficção literária',[['classica','Ficção clássica'],['contemporanea','Ficção contemporânea'],['psicologica','Ficção psicológica'],['contos','Contos'],['cronicas','Crônicas']]],
    ['aventura','Aventura',[['maritima','Aventura marítima'],['exploracao','Exploração e viagens'],['sobrevivencia','Sobrevivência'],['capa-espada','Capa e espada']]],
    ['fantasia','Fantasia',[['epica','Fantasia épica'],['urbana','Fantasia urbana'],['sombria','Fantasia sombria'],['contos-fadas','Contos de fadas'],['realismo-magico','Realismo mágico']]],
    ['ficcao-cientifica','Ficção científica',[['distopia','Distopia'],['space-opera','Space opera'],['cyberpunk','Cyberpunk'],['viagem-tempo','Viagem no tempo'],['pos-apocaliptica','Ficção pós-apocalíptica']]],
    ['policial','Policial e mistério',[['detetive','Ficção de detetive'],['enigma','Mistério de enigma'],['noir','Noir'],['procedural','Investigação policial']]],
    ['suspense','Suspense',[['psicologico','Suspense psicológico'],['politico','Suspense político'],['espionagem','Espionagem'],['juridico','Suspense jurídico']]],
    ['terror','Terror',[['sobrenatural','Terror sobrenatural'],['psicologico','Terror psicológico'],['gotico','Terror gótico'],['cosmico','Terror cósmico']]],
    ['romance-amor','Romance de amor',[['contemporaneo','Romance contemporâneo'],['historico','Romance histórico'],['comedia-romantica','Comédia romântica'],['paranormal','Romance paranormal']]],
    ['ficcao-historica','Ficção histórica',[['antiguidade','Antiguidade'],['medieval','Ficção medieval'],['moderna','Idade Moderna'],['contemporanea','História contemporânea']]],
    ['humor','Humor e sátira',[['comedia','Comédia'],['satira','Sátira'],['parodia','Paródia']]],
    ['poesia','Poesia',[['lirica','Poesia lírica'],['epica','Poesia épica'],['cordel','Literatura de cordel'],['poema-prosa','Poema em prosa'],['haicai','Haicai']]],
    ['teatro','Teatro',[['drama','Drama'],['comedia','Comédia'],['tragedia','Tragédia'],['tragicomedia','Tragicomédia']]]
  ].map(([id,nome,subs])=>({id,nome,subgeneros:subs.map(([id,nome])=>({id,nome}))})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  const escapar=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function limpar(item){
    if(item?.categoria!=='livros-periodicos')return {genero_literario:null,subgenero_literario:null};
    const g=lista.find(x=>x.id===item.genero_literario),s=g?.subgeneros.find(x=>x.id===item.subgenero_literario);
    return {genero_literario:g?.id||null,subgenero_literario:s?.id||null};
  }
  function nomes(item){const c=limpar(item),g=lista.find(x=>x.id===c.genero_literario);return [g?.nome,g?.subgeneros.find(x=>x.id===c.subgenero_literario)?.nome].filter(Boolean)}
  function html(item){const n=nomes(item);return n.length?'<p class="classificacao-literaria">'+n.map(escapar).join(' — ')+'</p>':''}
  function montar(categoriaId){
    const cat=document.getElementById(categoriaId),box=document.createElement('div');box.className='grid';box.hidden=true;box.style.display='none';
    box.innerHTML='<div><label for="generoLiterario">Gênero (opcional)</label><select id="generoLiterario"><option value="">Não informado</option>'+lista.map(g=>'<option value="'+g.id+'">'+escapar(g.nome)+'</option>').join('')+'</select></div><div><label for="subgeneroLiterario">Subgênero (opcional)</label><select id="subgeneroLiterario" disabled><option value="">Não informado</option></select></div>';
    cat.insertAdjacentElement('afterend',box);
    const g=box.querySelector('#generoLiterario'),s=box.querySelector('#subgeneroLiterario');let bloqueado=false;
    function subs(valor=''){s.innerHTML='<option value="">Não informado</option>'+(lista.find(x=>x.id===g.value)?.subgeneros||[]).map(x=>'<option value="'+x.id+'">'+escapar(x.nome)+'</option>').join('');s.value=valor;s.disabled=bloqueado||!g.value}
    function atualizar(){box.hidden=cat.value!=='livros-periodicos';box.style.display=box.hidden?'none':'';g.disabled=bloqueado||box.hidden;s.disabled=bloqueado||box.hidden||!g.value}
    g.addEventListener('change',()=>{subs();atualizar()});cat.addEventListener('change',atualizar);
    return {preencher(item,bloquear=false){bloqueado=bloquear;const c=limpar(item);g.value=c.genero_literario||'';subs(c.subgenero_literario||'');atualizar()},payload(){return limpar({categoria:cat.value,genero_literario:g.value,subgenero_literario:s.value})},atualizar};
  }
  const api={lista,limpar,nomes,html,montar,referencia:'https://ns.editeur.org/thema/'};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AudireLiteratura=api;
})(typeof window==='object'?window:globalThis);
