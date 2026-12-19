(function(){
 'use strict';
 const $=id=>document.getElementById(id);let seq=0;

 let emailContexto='';
 function instalarEmails(){
  const campo=$('previaAcessoEmail'),lista=document.createElement('div'),botao=document.createElement('button'),ajuda=document.createElement('p');
  lista.id='previaEmailsOpcoes';lista.setAttribute('role','listbox');lista.setAttribute('aria-label','E-mails já autorizados');lista.hidden=true;
  ajuda.id='previaEmailsAjuda';ajuda.textContent='Digite um e-mail novo ou use as setas para escolher um já autorizado. Enter seleciona; Escape fecha a lista.';
  botao.id='previaEmailsMostrar';botao.type='button';botao.textContent='Mostrar e-mails já autorizados';botao.setAttribute('aria-controls',lista.id);
  campo.setAttribute('role','combobox');campo.setAttribute('aria-autocomplete','list');campo.setAttribute('aria-haspopup','listbox');campo.setAttribute('aria-controls',lista.id);campo.setAttribute('aria-expanded','false');campo.setAttribute('aria-describedby',ajuda.id);
  campo.after(botao,lista,ajuda);
  let emails=[],opcoes=[],indice=-1;
  const fechar=()=>{lista.hidden=true;indice=-1;campo.setAttribute('aria-expanded','false');campo.removeAttribute('aria-activedescendant');for(const o of opcoes)o.setAttribute('aria-selected','false');};
  const selecionar=email=>{campo.value=email;fechar();campo.focus();};
  const ativar=n=>{if(!opcoes.length)return;indice=(n+opcoes.length)%opcoes.length;opcoes.forEach((o,i)=>o.setAttribute('aria-selected',String(i===indice)));campo.setAttribute('aria-activedescendant',opcoes[indice].id);opcoes[indice].scrollIntoView?.({block:'nearest'});};
  const abrir=todos=>{lista.replaceChildren();opcoes=[];indice=-1;campo.removeAttribute('aria-activedescendant');const busca=todos?'':campo.value.trim().toLowerCase();
   for(const email of emails.filter(e=>!busca||e.toLowerCase().includes(busca))){const o=document.createElement('button');o.type='button';o.id='previaEmailOpcao-'+opcoes.length;o.setAttribute('role','option');o.setAttribute('aria-selected','false');o.tabIndex=-1;o.textContent=email;o.style.display='block';o.onmousedown=e=>e.preventDefault();o.onclick=()=>selecionar(email);lista.append(o);opcoes.push(o);}
   lista.hidden=!opcoes.length;campo.setAttribute('aria-expanded',String(!!opcoes.length));
  };
  campo.addEventListener('input',()=>abrir(false));
  campo.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(lista.hidden)abrir(true);ativar(indice<0?(e.key==='ArrowDown'?0:opcoes.length-1):indice+(e.key==='ArrowDown'?1:-1));}else if(e.key==='Enter'&&!lista.hidden&&indice>=0){e.preventDefault();opcoes[indice].click();}else if(e.key==='Escape'){if(!lista.hidden)e.preventDefault();fechar();}else if(e.key==='Tab')fechar();});
  campo.addEventListener('blur',e=>{if(e.relatedTarget!==botao&&!lista.contains(e.relatedTarget))fechar();});
  botao.onclick=()=>{const aberta=!lista.hidden;campo.focus();if(aberta)fechar();else abrir(true);};
  return acessos=>{fechar();emails=[...new Set(acessos.map(a=>String(a.email||'').trim().toLowerCase()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));botao.disabled=!emails.length;lista.replaceChildren();opcoes=[];};
 }
 let atualizarEmails;

 async function carregar(p,api,base,recarregar){const ticket=++seq;let box=$('previaAcessos');if(!box){box=document.createElement('fieldset');box.id='previaAcessos';box.innerHTML='<legend>Pessoas autorizadas e prazo do acesso</legend><p>O link exige confirmação de um e-mail autorizado. Autorize a pessoa aqui antes de compartilhar por WhatsApp. Enviar o convite por e-mail também autoriza o destinatário.</p><p>Para renovar uma pessoa já cadastrada, escolha o prazo abaixo e use o botão ao lado do e-mail na lista.</p><label for="previaAcessoEmail">E-mail para autorizar ou renovar</label><input id="previaAcessoEmail" type="email" autocomplete="off"><label for="previaAcessoDias">Prazo em dias, limitado pela validade do link</label><select id="previaAcessoDias"><option value="1">1 dia</option><option value="3">3 dias</option><option value="7" selected>7 dias</option><option value="14">14 dias</option><option value="30">30 dias</option></select><button id="previaAutorizarEmail" type="button">Autorizar ou renovar e-mail</button><button id="previaRenovarLink" type="button">Renovar validade do link pelo prazo selecionado</button><ul id="previaPessoas"></ul><div id="previaAcessoStatus" role="status" aria-live="polite" aria-atomic="true"></div>';$('previaDetalhes').append(box);atualizarEmails=instalarEmails();}box.hidden=!p;atualizarEmails?.([]);if(!p){emailContexto='';$('previaAcessoEmail').value='';return;}const contexto=base+'/'+p.id;if(emailContexto!==contexto){$('previaAcessoEmail').value='';emailContexto=contexto;}
  const path=base+'/'+encodeURIComponent(p.id)+'/acessos',st=msg=>{$('previaAcessoStatus').textContent=msg;};
  const linkValido=p.ativo&&Date.parse(p.expira_em)>Date.now();
  $('previaAutorizarEmail').disabled=!linkValido;$('previaRenovarLink').disabled=!p.ativo;
  $('previaAutorizarEmail').onclick=async()=>{const field=$('previaAcessoEmail'),email=field.value.trim();if(!email||!field.reportValidity()){st('Informe um e-mail válido.');field.focus();return;}const b=$('previaAutorizarEmail');b.disabled=true;try{await api(path,{method:'POST',body:JSON.stringify({email,validade_dias:Number($('previaAcessoDias').value)})});await carregar(p,api,base,recarregar);st('E-mail autorizado. Você já pode compartilhar o link. Não foi enviado um convite por esta ação.');}catch(e){st(e.message);}finally{b.disabled=false;}};
  $('previaRenovarLink').onclick=async()=>{const b=$('previaRenovarLink');b.disabled=true;try{await api(base+'/'+encodeURIComponent(p.id),{method:'PATCH',body:JSON.stringify({validade_dias:Number($('previaAcessoDias').value)})});await recarregar(p.id);st('Validade do link renovada. Autorize ou renove também o prazo de cada pessoa que precisar continuar.');}catch(e){st(e.message);}finally{b.disabled=false;}};
  try{const j=await api(path);if(ticket!==seq)return;atualizarEmails(j.acessos||[]);const list=$('previaPessoas');list.replaceChildren();for(const a of j.acessos||[]){const li=document.createElement('li'),text=document.createElement('span');text.textContent=a.email+' — '+(!a.ativo?'revogado':Date.parse(a.expira_em)<=Date.now()?'expirado':'válido até '+new Date(a.expira_em).toLocaleString('pt-BR'))+'. Autorizado pela '+a.convidado_por+'. ';li.append(text);
   const renovar=document.createElement('button');renovar.type='button';renovar.textContent=(a.ativo?'Renovar acesso de ':'Autorizar novamente ')+a.email;renovar.dataset.renovarAcesso=a.id;renovar.disabled=!linkValido;
   renovar.onclick=async()=>{if(!linkValido||renovar.disabled)return;const dias=Number($('previaAcessoDias').value);renovar.disabled=true;try{await api(path,{method:'POST',body:JSON.stringify({email:a.email,validade_dias:dias})});if(ticket!==seq)return;const refresh=seq+1;await carregar(p,api,base,recarregar);if(seq!==refresh)return;const atual=Array.from($('previaPessoas').querySelectorAll('[data-renovar-acesso]')).find(b=>b.dataset.renovarAcesso===a.id);atual?.focus();st('Acesso de '+a.email+(a.ativo?' renovado':' autorizado novamente')+'. O prazo está limitado pela validade do link. Não foi enviado um convite por esta ação.');}catch(e){if(ticket===seq)st(e.message);}finally{renovar.disabled=!linkValido;}};
   li.append(renovar);if(a.ativo){const b=document.createElement('button');b.type='button';b.textContent='Revogar acesso de '+a.email;b.onclick=async()=>{b.disabled=true;try{await api(path+'/'+encodeURIComponent(a.id),{method:'DELETE'});await carregar(p,api,base,recarregar);st('Acesso revogado. Revisões salvas preservadas; novos acessos e salvamentos bloqueados para essa autorização.');}catch(e){st(e.message);b.disabled=false;}};li.append(b);}list.append(li);}if(!(j.acessos||[]).length)st('Nenhum e-mail autorizado para este link. Adicione um e-mail para permitir o acesso.');}
  catch(e){if(ticket===seq)st('Não foi possível carregar as pessoas autorizadas: '+e.message);}
 }
 window.AudireAcessosAdmin={carregar};
})();
