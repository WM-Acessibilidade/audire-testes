# Experimento de reserva de áudio Kokoro

Somente audire-testes. O motor e as vozes não mudam. A navegação por frases, parágrafos e capítulos permanece.

O Kokoro aguarda até 12 segundos de áudio medido (ajustados pela velocidade) antes do primeiro play, limitado a oito frases ou ao fim do texto. Durante a reprodução, tenta manter 30 segundos futuros, no máximo doze frases. O cache é limitado a vinte entradas. A antecipação é sequencial e para em pausa, navegação, troca de voz e saída da página. Piper continua iniciando com uma frase e antecipando a seguinte.

O objetivo é trocar parte das esperas entre frases por uma espera inicial. Não acelera a inferência: se o aparelho gerar áudio mais lentamente que o consome de forma sustentada, a reserva pode esgotar. Os valores são metas de duração do áudio, não promessas de tempo de espera. Mantém limites de quantidade para evitar preparar o livro inteiro.

Validação: quatro testes com geração controlada comprovam o limiar de início, a reposição limitada, pausa sem reprodução tardia e navegação durante a preparação. Testes existentes do livro e de sua interface passam. A suíte geral teve uma falha preexistente em test-audire-verificacao-ui.cjs (URLSearchParams ausente no contexto VM), sem relação com os arquivos alterados. A comparação de fluência em iPhone ainda depende do teste do usuário; não foi medida aceleração do motor.
