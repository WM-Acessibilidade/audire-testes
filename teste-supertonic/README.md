# Teste isolado do Supertonic 2

Página pública: `/teste-supertonic.html`. Não altera o player ou a API do Audire.

O helper foi adaptado do exemplo oficial `supertone-oss-archive/supertonic/web/helper.js` (blob `8e16388e7dcb77fc7df1e3ace71ac340699e3318`), sob licença MIT incluída em LICENSE.txt. Alterações: importação por CDN fixa, CPU/WASM com um núcleo e liberação explícita de tensores. Modelos e estilos oficiais Supertonic 2 fixos na revisão `75e6727618a02f323c720cba9478152d4bc16ca4`; licença dos pesos: https://huggingface.co/Supertone/supertonic-2/blob/75e6727618a02f323c720cba9478152d4bc16ca4/LICENSE .

O texto é dividido em trechos de até 240 caracteres, gerados sequencialmente em worker dedicado enquanto o Web Audio reproduz com até quatro trechos de reserva. CPU sem fallback para GPU. Velocidade 1×. Interrupções representam buffer vazio acima de 80 ms; não incluem pausas naturais. Primeiro trecho inclui o custo de aquecimento da geração. Carregamento separado da síntese. A gravação final não representa os intervalos do teste ao vivo. Sair do primeiro plano cancela o teste para evitar resultados distorcidos por suspensão do navegador.

Validação: `node --test teste-supertonic/*.test.mjs`. Os resultados de desktop não garantem velocidade nem qualidade no iPhone. O projeto de referência foi arquivado.
