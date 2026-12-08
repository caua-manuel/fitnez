# Relatório da T5.4 (ajustes finais)

Branch `redesenho-v2`, a partir da tag `v2-t5.3-ok`. A tag desta rodada, `v2-t5.4-ok`, existe só neste computador. Nada foi enviado: sem push, sem publicação, sem merge na `main`. Não houve nova jornada completa, como pedido.

## 1. Exercício sem RIR no JSON não recebe RIR automático

O Pallof press e a Prancha mostram só séries × repetições, ou o tempo, com a dica de execução. Por exemplo: "2 × 10 a 15", com "execução controlada" embaixo. Isso vale no Detalhe do treino e na tela de execução. Os outros exercícios continuam com o RIR do JSON.

**Como funciona:** quando a divisão vira plano, o exercício sem RIR no JSON fica marcado (`semRir`), e as telas não completam o RIR com o da semana. A marca continua depois de trocar o exercício, tanto na montagem quanto na edição.

**Onde vale (decisão minha, para você conferir):** só nas divisões que dão RIR exercício por exercício, onde o RIR em branco é proposital. Nesses casos, fica sem RIR:
- Upper/Lower + esporte: o Pallof press;
- Upper/Lower: a Prancha e o Pallof press;
- Por grupos: a Prancha;
- o chip "+ Core".

Full body, PPL e Tronco/Membros não têm RIR em nenhum exercício do JSON. Nelas, o RIR vem sempre da semana. Se a regra valesse também ali, essas três divisões ficariam sem RIR nenhum e perderiam a sequência de segurança dos iniciantes (RIR nunca abaixo de 2). Por isso elas continuam com o RIR da semana.

**Testes:**
- `tests/unit/t54SemRir.test.ts`: quais exercícios ficam sem RIR em cada divisão, e as três divisões sem RIR por exercício continuam com o da semana.
- `tests/e2e/v2-t5-4.spec.ts`: com o plano começando hoje, na semana 1, o Lower B mostra o Pallof press como "2 × 10 a 15" e "execução controlada", sem RIR, e todos os outros exercícios com RIR. Ele entrou no `test:v2`.

## 2. Referência da pergunta 8

Atualizei o desenho de referência com o texto aprovado, "Uma sugestão por refeição, que você pode trocar quando quiser":
- `docs/redesenho/html/r6/08-Q8Dieta.html`: o texto novo;
- `docs/redesenho/telas/r6/08-Q8Dieta.webp`: imagem gerada de novo a partir desse HTML.

**Como gerei a imagem:** com o Chromium do Playwright, em 390 × 844 e escala 2, com a fonte Nunito do próprio projeto. Antes de trocar o texto, conferi o método no HTML antigo: a imagem gerada ficou a 1,2% da imagem antiga.

**Pixelmatch:** a pergunta 8 caiu de 7,1% para 3,7%. As outras telas não mudaram.

## Verificações

| Verificação | Resultado |
|---|---|
| Unidade | 1.617 passam |
| Playwright inteiro (ponta a ponta e visual) | 352 passam, 3 pulados (os lembretes, como antes) |
| Peso do app | Carga inicial JS 165,4 de 205 KB e CSS 16,7 de 26 KB. Total JS 322,0 de 340 KB e CSS 38,5 de 40 KB. Nenhum limite mudou |
