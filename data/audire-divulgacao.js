(function(root){
  'use strict';
  function limpar(valores){return [...new Set((Array.isArray(valores)?valores:[]).filter(v=>typeof v==='string').map(v=>v.trim().toUpperCase()).filter(v=>/^[A-Z]{2}$/.test(v)))].sort();}
  function efetiva(item,repo){return limpar((repo||item)?.divulgacao_paises);}
  function corresponde(item,paisCodigo,unidade,paisNome){
    const codigo=String(paisCodigo||'').toUpperCase(),nome=String(paisNome||'');
    if(codigo&&limpar(item?.divulgacao_paises).includes(codigo))return true;
    const temLocal=!!(item.pais||item.pais_codigo||item.unidade_codigo||item.unidade_administrativa);
    if(!temLocal&&!item.repositorio_id)return true;
    return (!codigo&&!nome||codigo&&String(item.pais_codigo||'').toUpperCase()===codigo||nome&&item.pais===nome)&&(!unidade||item.unidade_codigo===unidade||item.unidade_administrativa===unidade);
  }
  function montar(ancoraId){
    const ancora=document.getElementById(ancoraId),painel=document.createElement('details');
    painel.className='divulgacao-ampliada';
    const resumo=document.createElement('summary');resumo.textContent='Divulgação ampliada';painel.appendChild(resumo);
    const ajuda=document.createElement('p');ajuda.textContent='Selecione países adicionais para divulgar este conteúdo em todas as suas unidades administrativas. A localização original permanece a mesma. Use Salvar alterações para gravar.';painel.appendChild(ajuda);
    const grupo=document.createElement('fieldset'),legenda=document.createElement('legend');legenda.textContent='Países de divulgação';grupo.appendChild(legenda);painel.appendChild(grupo);
    ancora.insertAdjacentElement('afterend',painel);
    let valores=[],bloqueado=false,proprios=[],herdando=false;
    const paises=()=>[...(root.AUDESC_LOCAIS?.paises||[])].map(p=>({codigo:String(p.codigo||p.id||'').toUpperCase(),nome:p.nome})).filter(p=>/^[A-Z]{2}$/.test(p.codigo)).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    function render(){grupo.querySelectorAll('label').forEach(e=>e.remove());const lista=paises();for(const c of valores)if(!lista.some(p=>p.codigo===c))lista.push({codigo:c,nome:c});for(const p of lista){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=p.codigo;input.checked=valores.includes(p.codigo);input.disabled=bloqueado;input.style.width='auto';label.style.fontWeight='400';label.style.display='block';label.append(input,document.createTextNode(' '+p.nome));grupo.appendChild(label);}ajuda.textContent=bloqueado?'Os países de divulgação seguem o repositório. Edite a divulgação ampliada nas configurações dele.':'Selecione países adicionais para divulgar este conteúdo em todas as suas unidades administrativas. A localização original permanece a mesma. Salve o formulário para gravar.';}
    grupo.addEventListener('change',()=>{valores=limpar([...grupo.querySelectorAll('input:checked')].map(e=>e.value));});
    const api={preencher(item={},travar=false){valores=limpar(item.divulgacao_paises);bloqueado=!!travar;render();},payload(){return {divulgacao_paises:[...valores]};},herdar(repo){if(repo){if(!herdando)proprios=[...valores];herdando=true;api.preencher(repo,true);}else if(herdando){herdando=false;api.preencher({divulgacao_paises:proprios});}},reiniciar(item={}){herdando=false;proprios=[];api.preencher(item);}};
    render();return api;
  }
  const api={limpar,efetiva,corresponde,montar};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AudireDivulgacao=api;
})(typeof window==='object'?window:globalThis);
