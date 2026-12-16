// Register the receiver before any asynchronous imports.
const anterior=new URL(self.location.href).searchParams.get('modelo')==='anterior';
let modulo;
self.onmessage=async({data})=>{
 try{
  if(!['faber','cadu','jeff','edresson'].includes(data.voz))throw Error('Voz inválida.');
  self.postMessage({etapa:'Carregando componentes de voz.'});
  modulo ||= import('./vendor/piper/piper-pronuncia-teste.js?v=3&modelo='+(anterior?'anterior':'atual'));
  const {predict,PATH_MAP}=await modulo;
  for(const v of ['cadu','jeff'])PATH_MAP['pt_BR-'+v+'-medium']='pt/pt_BR/'+v+'/medium/pt_BR-'+v+'-medium.onnx';
  const inicio=performance.now();
  self.postMessage({etapa:'Baixando ou carregando o modelo de voz.'});
  const blob=await predict({text:data.texto,voiceId:'pt_BR-'+data.voz+(data.voz==='edresson'?'-low':'-medium'),progress:p=>{
   if(p.total>0&&p.loaded>=0){self.postMessage({etapa:'Preparando voz: '+Math.min(100,Math.round(p.loaded/p.total*100))+'%.'});}
  }});
  const buffer=await blob.arrayBuffer();
  self.postMessage({buffer,segundos:(performance.now()-inicio)/1000},[buffer]);
 }catch(e){self.postMessage({erro:e.message||'Não foi possível preparar o áudio.'});}
};
