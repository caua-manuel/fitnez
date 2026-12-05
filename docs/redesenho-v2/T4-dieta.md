# T4 · Dieta

Pré-requisito: `v2-t3-ok` aprovado pelo dono.

Telas: `r3/01-DietaDia`, `r3/02-Refeicao`, `r3/03-GerenciarOpcoes`, `r3/04-Metas` e `r3/05-FimDoDia`. **Cinco telas novas a partir do HTML.** As telas antigas da Dieta saem.

## Comportamento

Siga `docs/redesenho/R3-dieta.md`, com estas mudanças:
- **Dieta do dia:** igual ao HTML. Sem a caixa "Meta de exemplo" no topo: quando a meta for de exemplo, o link "Metas" mostra um ponto de aviso, e a tela de Metas explica isso. Sem a seção "Copos de 500 ml". O dia da semana fica na linha "Hoje · dia de treino", com setas.
- **Refeição:** as opções A, B e C como cartões de rádio, com a escolhida aberta, como no HTML.
- **Fim do dia:** é uma rota própria e abre pela notificação.
- Tudo o que a Dieta antiga tinha e não está no HTML vai para "Funções sem lugar".

## Dados de teste e conferência

Use `tests/fixtures/desenho/t4.ts` com os números do HTML: 92/150 g de proteína, água 1,4 de 2,5 L, Café 480 kcal, Lanche com 2 opções, Jantar com 3 opções etc. Rode o teste visual das 5 telas.

## e2e

Use os testes da R3 antiga, em `v2-t4.spec.ts`.

Tag: `v2-t4-ok`. **Pare e espere o dono.**
