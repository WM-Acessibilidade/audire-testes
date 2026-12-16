const anterior=new URL(self.location.href).searchParams.get('modelo')==='anterior';
const {predict,PATH_MAP}=await import('./vendor/piper/piper-pronuncia-teste.js?modelo='+(anterior?'anterior':'atual'));
PATH_MAP['pt_BR-cadu-medium']='pt/pt_BR/cadu/medium/pt_BR-cadu-medium.onnx';
self.onmessage=async({data})=>{try{if(!['faber','cadu'].includes(data.voz))throw Error('Voz inválida.');const inicio=performance.now();const blob=await predict({text:data.texto,voiceId:'pt_BR-'+data.voz+'-medium'});const buffer=await blob.arrayBuffer();self.postMessage({buffer,segundos:(performance.now()-inicio)/1000},[buffer]);}catch(e){self.postMessage({erro:e.message||'Não foi possível preparar o áudio.'});}};
