# Leitura de livros com Piper — primeira versão de testes

Na gestão de um repositório de categoria Livros e periódicos, marque Ativar leitura sintetizada neste repositório e salve. O recurso começa desligado. Um roteiro contém o livro inteiro; cada título de capítulo deve ocupar uma linha iniciada por `# ` ou `## `.

O player substitui o áudio gravado nesse repositório. Oferece frase, parágrafo e capítulo, lista de capítulos, velocidade de 0,5 a 2 vezes, Faber, Cadu, Jeff e Edresson, posição automática e até 100 marcadores por livro. Posição e marcadores são locais ao navegador e não sincronizam entre dispositivos. Mudanças no texto invalidam posições antigas.

Piper roda em Worker no dispositivo do leitor. Na primeira leitura, baixa modelo e arquivos WASM. Sem cobrança de API por caractere; o dispositivo executa a síntese. Apenas alguns trechos de áudio permanecem em memória. A fluidez e o uso de memória variam por aparelho; o tempo restante é estimado. Não promete leitura em segundo plano no iPhone.

O limite de armazenamento do roteiro passou a 1 milhão de caracteres com rejeição explícita acima disso. A geração administrativa tradicional de áudio continua com seus limites próprios. A leitura pública usa o texto completo, sem gerar áudio integral antecipadamente.

Dependências vendorizadas: @mintplex-labs/piper-tts-web 1.0.5 e ONNX Runtime Web 1.18.0 (MIT). Adaptações locais: modelo rhasspy/piper-voices, Cadu/Jeff no mapa, importação local de ONNX, apenas uma thread para páginas sem isolamento e tratamento de falha HTTP. Os arquivos WASM são obtidos em CDNs com versões fixadas. Cada modelo de voz possui licença própria no respectivo MODEL_CARD.

Arquivo `teste-livro.html` contém apenas texto fictício para verificar reprodução real antes de ativar livros.
