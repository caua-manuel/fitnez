# R3 · Dieta

Pré-requisito: tag `redesenho-r6-ok`.

A dieta de hoje já tem quase tudo: refeições com opções, troca de alimento, opções editadas protegidas (confirmação antes de refazer), metas editáveis por dia de treino e de descanso, água e lembrete das 20h30. Esta rodada troca as telas. **Números, metas e regras de cálculo não mudam.**

| Imagem e HTML (`telas/r3/`, `html/r3/`) | Tela |
|---|---|
| `01-DietaDia` | Dieta do dia |
| `02-Refeicao` | Refeição, com as opções A, B e C |
| `03-GerenciarOpcoes` | Editar opção |
| `04-Metas` | Metas de dieta |
| `05-FimDoDia` | Fim do dia (aberto pelo lembrete) |

## Dieta do dia (`01-DietaDia`)

- Título "Dieta" e link "Metas". A linha "Hoje · dia de treino" (ou de descanso), com setas para o dia anterior e o seguinte, que já existem.
- Anel de calorias e três barras de macros (proteína, carboidrato e gordura: "92 g / 150 g").
- Cartão de água: "1,4 de 2,5 L" e "+ 500 ml". O app guarda copos de 500 ml; não mude a unidade.
- Uma linha por refeição: nome, horário de referência (Café 7h, Almoço 12h, Lanche 16h, Pós-treino logo depois do treino, Jantar 20h; é só um rótulo, não um dado), a opção escolhida ou "Opção do dia ainda não escolhida", "kcal · proteína" ou "N opções · cerca de N kcal", e à direita o ✓ (comida registrada) ou o botão "Registrar".
- Sem cardápio (a pessoa só quis metas): a lista mostra as refeições com "Registrar", como hoje.

## Refeição (`02-Refeicao`)

- Voltar, "Gerenciar opções", horário e kcal, título e ilustração da refeição (as fotos que já existem em `public/img/meal/`).
- "Escolha uma opção": as opções A, B e C da refeição, como cartões de rádio. A opção marcada se abre, com macros e itens, cada item com "Trocar" (a troca que já existe, com a confirmação de opção editada). As outras ficam fechadas, com nome e kcal.
- Botão principal "✓ Comi esta opção" e secundário "Comi outra coisa" (o registro livre que já existe; se não existir, uma folha com nome e kcal opcional, guardada no mesmo formato de registro da dieta).

## Editar opção (`03-GerenciarOpcoes`)

Nome, itens (um por linha), kcal, proteína, carboidrato e gordura, a nota de opção editada e os botões Salvar, Duplicar e Excluir (os que já existem; Duplicar é novo e copia a opção com " (cópia)" no nome, respeitando o limite de opções por refeição).

## Metas (`04-Metas`)

Segmentado "Dia de treino | Dia de descanso", controles "−  valor  +" para calorias, proteína, carboidrato e gordura (com "kcal · %" calculados) e água. A linha "Calculado pelo assistente: N kcal", quando houver. O texto "As mudanças valem a partir de hoje. Os dias anteriores não mudam." e o botão "Salvar metas". Os passos e os limites dos controles são os da tela de metas de hoje.

## Fim do dia (`05-FimDoDia`)

- Nova rota `#dieta/fim-do-dia`. A notificação das 20h30 abre aqui. Hoje ela abre a Dieta: ajuste o service worker. Isso muda o service worker, então registre no relatório.
- Frango `refeicao` (pequeno), "Faltam N refeições" e "Toque no que você comeu. Leva 10 segundos."
- Para cada refeição sem registro: chips com as opções e "Outra coisa". Um toque registra.
- Cartão de água com o que falta e "+ 500 ml".
- "Fechar o dia" volta para a Dieta.

## Testes

- e2e `redesenho-r3.spec.ts`: escolher a opção B do lanche e registrar; trocar um alimento numa opção editada pede confirmação (o teste de hoje); editar metas do dia de descanso; água soma; Fim do dia registra o jantar com um toque; a rota abre pela notificação (simule o clique na notificação como os testes do push já fazem).
- Os testes atuais da dieta continuam passando (ajuste só seletores).
- Conferência lado a lado das 5 telas.

Tag: `redesenho-r3-ok`.
