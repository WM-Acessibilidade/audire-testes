(function(){
 'use strict';
 const root=document.getElementById('paginasInicio');if(!root)return;
 fetch('https://audesc-events-api-testes.onrender.com/audire/public/paginas',{cache:'no-store'}).then(async r=>{if(!r.ok)throw new Error();return r.json();}).then(j=>{
  const ul=document.createElement('ul');
  for(const p of j.paginas||[]){const li=document.createElement('li'),a=document.createElement('a');a.href='pagina.html?id='+encodeURIComponent(p.id);a.textContent=p.titulo;li.append(a);ul.append(li);}
  root.replaceChildren(ul);root.hidden=!ul.children.length;
 }).catch(()=>{root.hidden=true;});
})();
