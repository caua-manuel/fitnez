# R1 · Treino em andamento — aguardando decisão

A R0 está concluída na tag `redesenho-r0-ok`. A R1 já tem as funções puras de pulo, fila, pendências e progresso, com seis testes passando. A rodada está pausada antes de alterar os dados e as telas. As seis referências visuais foram conferidas.

## Plano da R1

1. Escrever os testes vermelhos e implementar as funções puras da sessão.
2. Registrar a ADR 019 e validar os campos opcionais, os backups e os cálculos existentes.
3. Implementar Execução, menu da série, Lista, Descanso, Concluir, Cancelar, Concluído e a barra de treino aberto.
4. Cobrir os fluxos no Playwright, conferir 390×844 nos dois temas e comparar com as seis referências.
5. Rodar as verificações, registrar as diferenças e criar a tag da R1.

## Decisões aprovadas

- O teste do rodapé vai cobrir alvos de toque, rolagem, foco e acesso aos campos e a “Adicionar série” no fluxo de duas telas. O limite de 25% da altura fica dispensado.
- O descanso sem duração definida começa em 90 s. Tocar em “de 1:30” abre o editor. O teste verifica o reinício após salvar 120 s.
- Em `0:00`, o descanso continua aberto até a pessoa tocar em “Começar série N agora”. As seções 5 e 9 da especificação registram esse comportamento.

## Decisão pendente

O teste `entrega-a-executar.spec.ts:165` exige um link visível para voltar ao treino a partir do resumo final. O HTML `05-Concluido.html` e a seção 11 da R1 mostram apenas “Compartilhar” e “Pronto” nas ações do resumo. O link “Ver treino” da tela de descanso abre a lista da sessão e tem outra finalidade. Recomendo usar o nome do treino no subtítulo do resumo como link para o detalhe do treino. Isso mantém o destino existente, o texto do HTML e as duas ações no rodapé.

**Aprova manter o acesso ao detalhe no nome do treino no resumo concluído e ajustar o seletor do teste para esse link?**

## Verificações

- `npm.cmd run check` passou em configuração (21 testes), TypeScript e Vitest (1.468 testes). O teste conhecido de observabilidade do Worker falhou por CRLF. Os outros sete testes do Worker passaram.
- `npm.cmd run build` separado passou. Gzip inicial de 176,1/205 KB de JS e 21,8/26 KB de CSS. Total de 277,9/300 KB de JS e 30,6/32 KB de CSS. As funções novas ainda aguardam integração com o app.

## Para o dono apagar

Nenhum arquivo da R1 nesta etapa.
