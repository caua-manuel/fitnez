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

O build compilou o app. A limpeza reduziu o CSS total de 34,4 KB para 33.066 bytes gzip. A consolidação seguinte reduziu mais 285 bytes, chegando a 32.781 bytes. O limite de 32.768 bytes foi excedido em 13 bytes. O resumo arredondado do build mostra 32,0 KB para ambos. A pausa mantém os ajustes de CSS junto da primeira versão das telas no diretório de trabalho.

Os estilos de cartões, arte, linhas, colunas e controles da R1 agora compartilham classes pequenas. A regra para retirar o CSS substituído na mesma rodada consta no plano geral. A comparação visual dos dois builds fica pendente para verificar a equivalência; uma cópia local do build anterior à consolidação está em `.frontend-checks/r1-antes-css/`.

Recomendo continuar reaproveitando estilos compartilhados da R1 e medir até ficar abaixo do mesmo limite, antes de retomar o Playwright.

## CSS removido

A busca em `src/**/*.ts` e `src/**/*.tsx` incluiu os trechos das classes construídas em template strings. Nas regras agrupadas, os seletores em uso foram preservados. As regras da Evolução, dos editores, das folhas de anilhas e das demais telas que a rodada não refez foram preservadas.

| Arquivo fonte | Regras removidas | Gzip antes | Gzip depois |
| --- | ---: | ---: | ---: |
| `src/features/treino/treino.css` | 189 regras de seletor e 3 animações sem referência | 7.842 B | 5.422 B |
| `src/ui/styles.css` | 0 regras inteiras e 3 seletores retirados de regras agrupadas | 10.918 B | 10.903 B |

### CSS final do build por arquivo

| Arquivo em `dist/assets` | Gzip |
| --- | ---: |
| `index-C25B20e1.css` | 20.346 B |
| `evolucao-DhYaMxkW.css` | 2.740 B |
| `execucao-D1DoWx-P.css` | 2.267 B |
| `Perfil-BV9-Whz1.css` | 2.090 B |
| `Assistente-BFZB-6vo.css` | 1.327 B |
| `Concluido-Dpmt6l4Y.css` | 747 B |
| `ResumoSemana-B4VMj59Y.css` | 826 B |
| `ManualPlan-Ddi8Njvv.css` | 817 B |
| `Compartilhar-DKniyaXj.css` | 692 B |
| `ComoFazer-DjkrqkVY.css` | 551 B |
| `motion-Bm7nzXVk.css` | 378 B |
| **Total** | **32.781 B** |

## Decidi sozinho

- `ondas-hevy.spec.ts`, resumo de recordes. O cartão de recorde recebe o nome acessível “Recordes de hoje” com os valores da sessão. Isso preserva a informação quando só há um recorde e o desenho mostra apenas o cartão. A adaptação e a execução desse teste estão pendentes.
- `rascunho-executar.spec.ts`, recarregar um rascunho. Abrir a tela e digitar continuam sem criar registro no IndexedDB. Ao minimizar, o app guarda apenas os metadados da sessão parcial para a barra de retomada. Os valores digitados seguem no rascunho. A execução do teste está pendente.

## Verificações

- `npm.cmd run check` passou em configuração (21 testes), TypeScript e Vitest (1.477 testes). O teste conhecido de observabilidade do Worker falhou por CRLF. Os outros sete testes do Worker passaram.
- `npm.cmd run build` separado compilou e falhou no orçamento. Gzip inicial de 165,1/205 KB de JS e 20,2/26 KB de CSS. Total de 287,3/300 KB de JS e 32.781/32.768 B de CSS.
- Ficaram pendentes os e2e antigos solicitados (`entrega-a-treino`, `entrega-a-editor`, `hoje-livre-atalhos`, `rascunho-executar` e `ondas-hevy`), os testes novos e a conferência visual. A pausa ocorreu logo após a nova medição do orçamento.

## Para o dono apagar

Nenhum arquivo da R1 nesta etapa.
