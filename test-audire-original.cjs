const {test}=require('node:test'),assert=require('node:assert/strict'),core=require('./data/audire-fragmentos-core');
test('reprodução trata volume e pausa sem alterar amostras da fonte',()=>{
 const sr=8000,a={sampleRate:sr,channels:[new Float32Array(sr*2)]};a.channels[0].fill(.08,320,6720);a.channels[0].fill(.04,8320,14720);const antes=a.channels[0].slice();
 const c=core.validar({tipo:'fragmentos',duracao:2,tratamento:{modo:'original',normalizar:true,pausa_final:2},fragmentos:[{id:'a',nome:'Capa',tipo:'audiodescricao',inicio:0,fim:1,silencio_inicio:.04,silencio_fim:.16},{id:'b',nome:'01',tipo:'historia',inicio:1,fim:2,silencio_inicio:.04,silencio_fim:.16}]});
 const p=core.plano(c,'completo'),r=core.juntar(a,c,'completo');assert.deepEqual(a.channels[0],antes);assert(Math.abs(r.channels[0].length/sr-core.total(c,'completo'))<.001);
 const gap=p[1].inicio+.04-.84;assert(Math.abs(gap-2)<1e-9,'pausa total exata inclui a margem inicial seguinte');
 assert(Math.abs(r.channels[0][1000]-.1)<1e-5);assert(Math.abs(r.channels[0][Math.round((p[1].inicio+.2)*sr)]-.1)<1e-5);
 const h=core.juntar(a,c,'historia');assert(Math.abs(h.channels[0][1000]-.1)<1e-5);assert(Math.abs(core.original(c,'completo',p[1].inicio+.2)-1.2)<1e-9);assert(Math.abs(core.virtual(c,'completo',1.2)-(p[1].inicio+.2))<1e-9);
 assert.throws(()=>core.validar({...c,tratamento:{modo:'original',pausa_final:NaN}}));
});
