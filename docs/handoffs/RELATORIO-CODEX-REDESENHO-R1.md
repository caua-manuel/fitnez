# R1 · Treino em andamento — aguardando decisão

A R0 está concluída na tag `redesenho-r0-ok`. A R1 tem as regras da sessão e o cancelamento validados, e os dados novos estão no commit `37a9b10`. A primeira versão das telas e dos testes de navegador está no diretório de trabalho. A rodada está pausada pelo orçamento de CSS. O Playwright, os ajustes dos testes antigos, a comparação lado a lado e a tag da R1 estão pendentes.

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
- O nome do treino no subtítulo do Concluído é um link para o detalhe, com a tipografia do subtítulo, sublinhado no hover e no foco e nome acessível “Ver detalhes de [nome do treino]”.

## Decisão pendente

O build compilou o app e falhou no limite de CSS total. A R0 usava 30,6 KB gzip. Com os estilos da R1, o total subiu para 34,4 KB diante de um limite de 32 KB. O CSS da execução anterior continua em `src/features/treino/treino.css`, junto dos estilos usados por outras telas de treino.

Recomendo verificar quais seletores do fluxo anterior ficaram sem uso, retirar essas regras e reaproveitar estilos equivalentes antes de medir de novo. O limite de 32 KB continua valendo.

**Aprova enxugar as regras de CSS substituídas pela R1 e medir de novo com o limite atual?**

## Decidi sozinho

- `ondas-hevy.spec.ts`, resumo de recordes. O cartão de recorde recebe o nome acessível “Recordes de hoje” com os valores da sessão. Isso preserva a informação quando só há um recorde e o desenho mostra apenas o cartão. A adaptação e a execução desse teste estão pendentes.
- `rascunho-executar.spec.ts`, recarregar um rascunho. Abrir a tela e digitar continuam sem criar registro no IndexedDB. Ao minimizar, o app guarda apenas os metadados da sessão parcial para a barra de retomada. Os valores digitados seguem no rascunho. A execução do teste está pendente.

## Verificações

- `npm.cmd run check` passou em configuração (21 testes), TypeScript e Vitest (1.477 testes). O teste conhecido de observabilidade do Worker falhou por CRLF. Os outros sete testes do Worker passaram.
- `npm.cmd run build` separado compilou e falhou no orçamento. Gzip inicial de 165,0/205 KB de JS e 22,4/26 KB de CSS. Total de 287,0/300 KB de JS e 34,4/32 KB de CSS.

## Para o dono apagar

Nenhum arquivo da R1 nesta etapa.
