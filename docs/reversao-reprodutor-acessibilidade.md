# Reversão dos ajustes de acessibilidade do reprodutor

Versão anterior preservada: `786967b4b01d9113077a02b21fece59473e26a49`.
Branch de segurança: `backup/reprodutor-antes-acessibilidade-20261204`.

Os ajustes afetam o botão do reprodutor público em `roteiro.html` e a apresentação do tempo em `data/audire-audio-tempo.js`. O texto compacto fica oculto apenas para a tecnologia assistiva, que recebe minutos, segundos e, quando necessárias, horas por extenso. O temporizador mantém `aria-live="off"`, sem foco automático ou anúncios periódicos programados.

Para reverter, preferir `git revert <commit-do-ajuste>` na branch atual, revisar os arquivos e executar `npm test` antes de publicar. Isso preserva alterações posteriores e registra a reversão no histórico. Não redefinir a branch main para a branch de segurança.

Como alternativa, comparar e restaurar somente os trechos deste ajuste a partir da versão anterior, incluindo os testes correspondentes. Se não houver mudanças posteriores nesses arquivos, usar:

```sh
git restore --source=786967b4b01d9113077a02b21fece59473e26a49 -- roteiro.html data/audire-audio-tempo.js test-audire-audio-tempo.cjs
git rm test-audire-reprodutor-ui.cjs
npm test
```

Após conferir a alteração, criar um commit e publicar normalmente no GitHub Pages.

## Verificação manual com leitores de tela

1. Abrir um roteiro com áudio no NVDA com Firefox/Chrome e no VoiceOver com Safari.
2. Confirmar “Reproduzir” antes do início efetivo do áudio, “Pausar” durante a reprodução e “Reproduzir” após pausa ou término.
3. Consultar o temporizador pela navegação de leitura. Exemplo: “Tempo decorrido: 4 minutos e 15 segundos. Duração total: 5 minutos.”
4. Retirar o cursor do temporizador e confirmar que a atualização do tempo não interrompe a leitura ou a reprodução.
5. Confirmar que os áudios com menos de uma hora continuam mostrando minutos:segundos, sem `00` de horas.

Os testes automatizados cobrem estados e conteúdo do DOM. A pronúncia e o comportamento real do cursor virtual precisam de confirmação nos leitores de tela; não são certificados pelos testes automatizados.

## Tentativa de reduzir o salto na primeira reprodução

Na revisão seguinte, o botão continua alternando entre “Reproduzir” e “Pausar”, mas atualiza o conteúdo do mesmo nó de texto, somente quando o nome muda. Isso evita remover e criar o nó que contém o nome durante os eventos do áudio. O elemento `<audio>` sem controles nativos recebe `aria-hidden="true"`; os controles públicos, o tempo e a velocidade continuam acessíveis. Nenhum foco é forçado e nenhum estado é adiado até a saída do botão.

O código anterior já preservava o elemento do botão e não chamava `focus()` na reprodução. Portanto, a causa do anúncio “Safari” ainda não foi confirmada. Esta é uma tentativa limitada para reduzir alterações na árvore de acessibilidade, não uma correção certificada do VoiceOver.

Para validar, carregar um roteiro no Safari com VoiceOver e iniciar o áudio pela primeira vez. Confirmar se o salto e o anúncio do nome do navegador desapareceram, mantendo o anúncio de “Pausar”. Em seguida, pausar, retomar, avançar o tempo e testar novamente após carregar outro roteiro. Repetir com reprodução automática ativada e bloqueada pelo navegador.

Para desfazer somente esta tentativa, reverter o commit correspondente, preservando o ajuste anterior do temporizador e dos estados de reprodução.

## Restauração do botão fixo e preservação dos nós do tempo

O teste com VoiceOver no iPhone não eliminou o salto na primeira reprodução. A pedido do usuário, o botão voltou ao nome fixo exato da versão anterior: “Reproduzir ou pausar”. Foram removidos os ouvintes que trocavam seu nome; a função de iniciar, pausar e retomar continua baseada em `audio.paused`. A orientação inicial já dizia “Use os botões para reproduzir ou pausar, voltar ou avançar 10 segundos e ajustar a velocidade.” e foi preservada. O aviso de bloqueio da reprodução automática também voltou a usar o nome fixo. O elemento de áudio voltou à marcação anterior, sem o `aria-hidden` experimental.

O temporizador conserva o formato visual e o texto por extenso, com `aria-live="off"` e sem foco forçado. Sua atualização agora preserva os nós de texto em vez de substituí-los a cada segundo, para reduzir alterações na estrutura durante a navegação do leitor. Isso ainda precisa ser validado no VoiceOver; não confirma nem resolve, por si só, a causa do salto intermitente relatado ao percorrer o tempo.

Validar no iPhone: recarregar um roteiro, iniciar o áudio e conferir o anúncio inicial; depois varrer entre velocidade, tempo e conteúdo seguinte, nos dois sentidos, repetindo durante a reprodução e com o áudio pausado. Confirmar também a leitura por extenso e a ausência de anúncios periódicos fora do temporizador.
