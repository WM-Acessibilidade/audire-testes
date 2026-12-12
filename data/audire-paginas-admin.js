(function(){
 'use strict';
 const API='https://audesc-events-api-testes.onrender.com',SESSION='audire_testes_admin_session_v1',$=id=>document.getElementById(id);
 let token='',paginas=[],atual=null,sujo=false,ocupado=false,contador=0;
 const nomeStatus={rascunho:'Rascunho',publicado:'Publicado',oculto:'Oculto'};
 function status(id,msg,tipo=''){const e=$(id);e.textContent=msg;e.className='status'+(tipo?' '+tipo:'');}
 function elemento(tag,texto){const e=document.createElement(tag);if(texto!==undefined)e.textContent=texto;return e;}
 async function api(path,opt={}){
  let r;try{r=await fetch(API+path,{...opt,cache:'no-store',headers:{'Content-Type':'application/json','x-admin-token':token}});}catch{throw new Error('Não foi possível comunicar com o servidor. Tente novamente em alguns instantes.');}
  const j=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status===403){token='';sessionStorage.removeItem(SESSION);$('loginPanel').hidden=false;$('adminToken').value='';status('loginStatus','Confirme sua senha para continuar. Seu texto foi preservado.','error');}throw new Error(j.error||'Não foi possível concluir a operação.');}return j;
 }
 function setOcupado(valor){ocupado=valor;$('formCampos').disabled=valor;$('novaPagina').disabled=valor;$('atualizarLista').disabled=valor;for(const b of $('lista').querySelectorAll('button'))b.disabled=valor;}
 function podeTrocar(){return !ocupado&&(!sujo||window.confirm('Há alterações não salvas. Deseja descartá-las?'));}
 function linkFormulario(l={nome:'',url:'',visivel:true},focar=false){
  const id=++contador,box=elemento('fieldset');box.dataset.link='1';
  box.append(elemento('legend','Link '+id));
  const nome=elemento('input');nome.id='linkNome'+id;nome.maxLength=200;nome.required=true;nome.value=l.nome;
  const ln=elemento('label','Nome do link');ln.htmlFor=nome.id;box.append(ln,nome);nome.dataset.campo='nome';
  const url=elemento('input');url.id='linkUrl'+id;url.type='url';url.maxLength=2000;url.required=true;url.placeholder='https://';url.value=l.url;url.dataset.campo='url';
  const lu=elemento('label','Endereço do link');lu.htmlFor=url.id;box.append(lu,url);
  const visivel=elemento('input');visivel.type='checkbox';visivel.checked=l.visivel!==false;visivel.dataset.campo='visivel';const lv=elemento('label');lv.append(visivel,document.createTextNode(' Exibir na página'));box.append(lv);
  const remover=elemento('button','Remover este link');remover.type='button';remover.className='danger';remover.onclick=()=>{box.remove();sujo=true;$('adicionarLink').disabled=false;$('adicionarLink').focus();status('editorStatus','Link removido da edição. Salve a página para confirmar.');};box.append(remover);$('links').append(box);
  $('adicionarLink').disabled=$('links').children.length>=30;if(focar)nome.focus();
 }
 function editar(p){
  if(!podeTrocar())return;atual=p||null;contador=0;$('paginaForm').reset();$('links').replaceChildren();
  $('titulo').value=p?.titulo||'';$('corpo').value=p?.corpo||'';$('publicacao').value=p?.status_publicacao||'rascunho';$('ordem').value=p?.ordem??0;$('exibirInicio').checked=p?.exibir_inicio!==false;
  for(const l of p?.links_adicionais||[])linkFormulario(l);
  $('adicionarLink').disabled=$('links').children.length>=30;$('editor').hidden=false;$('editorTitulo').textContent=p?'Editar página: '+p.titulo:'Criar página';sujo=false;status('editorStatus','Edite os campos e use Salvar página.');$('titulo').focus();
 }
 function render(){
  const root=$('lista');root.replaceChildren();
  if(!paginas.length){root.append(elemento('p','Nenhuma página cadastrada.'));return;}
  for(const p of paginas){
   const card=elemento('article');card.className='card';card.append(elemento('h3',p.titulo),elemento('p',nomeStatus[p.status_publicacao]+'. '+(p.exibir_inicio?'Link habilitado para a tela principal.':'Link oculto na tela principal.')));
   const editarBtn=elemento('button','Editar '+p.titulo);editarBtn.type='button';editarBtn.onclick=()=>editar(p);card.append(editarBtn);
   if(p.status_publicacao==='publicado'){const a=elemento('a','Abrir página pública: '+p.titulo);a.href='pagina.html?id='+encodeURIComponent(p.id);a.className='button secondary';card.append(a);}
   const excluir=elemento('button','Excluir '+p.titulo);excluir.className='danger';excluir.type='button';excluir.onclick=()=>apagar(p);card.append(excluir);root.append(card);
  }
 }
 async function carregar(){const j=await api('/audire/admin/paginas');paginas=j.paginas||[];render();status('listaStatus',paginas.length+' página(s) cadastrada(s).');}
 async function entrar(e){
  e?.preventDefault();if(ocupado)return;token=$('adminToken').value||token;if(!token)return;setOcupado(true);$('loginBtn').disabled=true;status('loginStatus','Carregando páginas...');
  try{await carregar();sessionStorage.setItem(SESSION,JSON.stringify({token}));$('adminToken').value='';$('loginPanel').hidden=true;$('conteudo').hidden=false;}catch(e){status('loginStatus',e.message,'error');}finally{setOcupado(false);$('loginBtn').disabled=false;}
 }
 async function salvar(e){
  e.preventDefault();if(ocupado)return;
  if(!$('paginaForm').reportValidity())return;
  const dados={titulo:$('titulo').value,corpo:$('corpo').value,status_publicacao:$('publicacao').value,exibir_inicio:$('exibirInicio').checked,ordem:Number($('ordem').value),links_adicionais:[...$('links').children].map(box=>({nome:box.querySelector('[data-campo="nome"]').value,url:box.querySelector('[data-campo="url"]').value,visivel:box.querySelector('[data-campo="visivel"]').checked}))};
  if(atual)dados.base_atualizado_em=atual.atualizado_em;
  setOcupado(true);status('editorStatus','Salvando página...');
  let salvo=false;
  try{const j=await api('/audire/admin/paginas'+(atual?'/'+encodeURIComponent(atual.id):''),{method:atual?'PUT':'POST',body:JSON.stringify(dados)});atual=j.pagina;sujo=false;salvo=true;$('editorTitulo').textContent='Editar página: '+atual.titulo;status('editorStatus','Página salva. '+(atual.status_publicacao==='publicado'?'Disponível ao público.':'Disponível somente no painel.'),'success');await carregar();}catch(e){status('editorStatus',(salvo?'A página foi salva, mas a lista não pôde ser atualizada. ':'Não foi possível salvar. ')+e.message,'error');}finally{setOcupado(false);}
 }
 async function apagar(p){
  if(!podeTrocar()||!window.confirm('Excluir permanentemente a página “'+p.titulo+'” e seus links?'))return;
  setOcupado(true);status('listaStatus','Excluindo página...');let excluida=false;
  try{await api('/audire/admin/paginas/'+encodeURIComponent(p.id),{method:'DELETE',body:JSON.stringify({base_atualizado_em:p.atualizado_em})});excluida=true;if(atual?.id===p.id){atual=null;sujo=false;$('editor').hidden=true;}await carregar();status('listaStatus','Página excluída.','success');$('novaPagina').focus();}catch(e){status('listaStatus',(excluida?'A página foi excluída, mas a lista não pôde ser atualizada. ':'')+e.message,'error');}finally{setOcupado(false);}
 }
 $('loginForm').onsubmit=entrar;$('paginaForm').onsubmit=salvar;$('paginaForm').oninput=()=>sujo=true;$('paginaForm').onchange=()=>sujo=true;
 $('novaPagina').onclick=()=>editar(null);$('atualizarLista').onclick=async()=>{if(ocupado)return;setOcupado(true);try{await carregar();}catch(e){status('listaStatus',e.message,'error');}finally{setOcupado(false);}};
 $('adicionarLink').onclick=()=>{if($('links').children.length<30){linkFormulario(undefined,true);sujo=true;}};
 $('cancelar').onclick=()=>{if(podeTrocar()){$('editor').hidden=true;sujo=false;atual=null;$('novaPagina').focus();}};
 window.addEventListener('beforeunload',e=>{if(sujo){e.preventDefault();e.returnValue='';}});
 try{token=JSON.parse(sessionStorage.getItem(SESSION)||'null')?.token||'';}catch{}
 if(token)entrar();
})();
