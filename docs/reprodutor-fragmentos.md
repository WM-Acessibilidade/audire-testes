# Reprodutor por fragmentos — ambiente de testes

Em **Editar roteiro → Reprodutor deste roteiro**, escolha **Padrão** ou **Com seleção de conteúdo**. Os roteiros existentes mantêm Padrão. A escolha é individual por roteiro e não muda a configuração dos demais.

Para o novo reprodutor:

1. Carregue o áudio atual ou escolha um arquivo. O arquivo só é substituído ao salvar a configuração.
2. Informe início, fim, identificação e tipo de cada fragmento: Audiodescrição ou História. Os botões de marcação usam o cursor pausado; os campos também aceitam segundos ou minutos:segundos com frações.
3. Use **Salvar fragmento na edição**. A seleção de outro fragmento preserva alterações válidas e bloqueia a troca se os limites estiverem inválidos.
4. Confira os primeiros cinco segundos, os últimos cinco ou o trecho completo. As prévias são recortadas na duração exata e nunca atravessam o limite selecionado.
5. Insira meio segundo ou um segundo de silêncio no cursor, no início ou no fim. O silêncio pertence ao fragmento escolhido; todos os limites seguintes acompanham a edição.
6. A remoção a partir do cursor só é permitida para silêncio praticamente digital em todos os canais. Sinais baixos também bloqueiam a remoção: o detector prefere recusar uma pausa duvidosa a cortar sons.
7. A normalização individual aplica ganho constante com referência RMS de -20 dBFS, teto de pico -1 dBFS e aumento máximo de 12 dB. Não é medição LUFS. Mantém canais, silêncio, duração e demais fragmentos.
8. Use **Desfazer última edição de fragmentos** para revisar os ajustes.
9. Em rascunhos, é possível salvar a escolha do novo reprodutor antes de marcar os fragmentos, para continuar depois. Para ativar os modos filtrados, classifique os trechos.
10. **Salvar configuração do reprodutor** publica a escolha e as marcações. Se o áudio foi editado, áudio e marcações são enviados juntos e gravados na mesma atualização do roteiro.

O ouvinte escolhe **Áudio completo**, **Somente audiodescrição** ou **Somente história**. Os controles de reprodução, velocidade e saltos de dez segundos continuam disponíveis. Nos modos filtrados, a duração e os saltos usam apenas o conteúdo selecionado. Intervalos não classificados entram apenas no áudio completo; o editor informa quanto tempo falta classificar.

Os modos filtrados são montados localmente a partir do mesmo arquivo, com limite de 256 MiB de PCM. A seleção exige navegador com Web Audio. Falhas de carregamento preservam o modo anterior e geram mensagem acessível. O áudio completo usa o reprodutor existente e não exige essa preparação.

## Persistência e isolamento

- Frontend: `WM-Acessibilidade/audire-testes`, domínio `testes.audire.pro`.
- Servidor: branch `homologacao` de `WM-Acessibilidade/audesc-events-api`, serviço `audesc-events-api-testes`.
- Banco: projeto `audesc-testes`, coluna `audire_roteiros.reprodutor_config`, mantendo RLS existente.
- As marcações ficam vinculadas ao endereço do áudio. Substituições externas invalidam as marcações antigas e retornam ao padrão até nova configuração.
- Salvamentos verificam fonte, versão do roteiro e concorrência. O processamento de MP3 do novo editor conserva metadados de atraso de codificação para manter o alinhamento inicial; codecs podem acrescentar milissegundos de preenchimento no final.
- A implementação não modifica o áudio do livro anexado nem prepara automaticamente suas marcações.

## Verificações

Os testes novos cobrem limites e sobreposições, seleção de amostras por modo, conversão de posição, inserção em bordas e cursor, remoção conservadora em todos os canais, normalização individual, desfazer, prévias limitadas, salvamento explícito, fonte/versão concorrente, respostas autorizadas e alinhamento do MP3. Os testes do reprodutor padrão e do editor de narração também foram executados.
