# Relatório T3.1: correções da revisão do dono

Tag: `v2-t3.1-ok`. Nada foi enviado ao GitHub.

## a) Calorias iguais no Plano pronto, no Início e na Dieta

**Causa.** O cartão "Calorias por dia" do Plano pronto mostrava o **maior** valor da semana inteira, com o rótulo "dia de treino". Esse maior valor quase sempre é o do dia de **jiu-jitsu**, que tem mais calorias que um dia de musculação (por exemplo, 2.300 contra 2.200). Além disso, a semana usada no cálculo era a do motor antigo, e não a semana da divisão que é gravada. O Início e a Dieta calculam a meta pelo tipo do dia de verdade: num dia de musculação, usam a meta de "academia" ou de "perna". Por isso o domingo com Lower B mostrava 2.200 no Início e na Dieta, mas 2.300 no Plano pronto.

**Correção.** O cartão agora usa a mesma regra do Início e da Dieta (`caloriasDoPlano` em `src/domain/primeiroAcesso.ts`):
- olha os dias de treino da semana que vai ser gravada;
- se "perna" e "academia" tiverem a mesma meta, mostra um número só;
- se forem diferentes, mostra a faixa: "2.150–2.200 · dia de treino". O app soma 250 kcal no dia de perna e 200 no de academia; dependendo do arredondamento, os dois podem diferir em 50.
- Com todos os dias iguais, o rótulo vira "todos os dias".

Nenhuma meta mudou: só o número que o cartão escolhe mostrar.

**Testes**
- Unidade (`tests/unit/primeiroAcesso.test.ts`): para cada dia de treino de domingo a domingo, a meta do Início e da Dieta (`dayTargetFor`) fica dentro do número do cartão, e o cartão fica abaixo da meta do jiu-jitsu.
- Ponta a ponta (`tests/e2e/v2-t3-1.spec.ts`, a): começa num domingo antes da data de início e avança o relógio dia a dia por 8 dias. O Início e a Dieta mostram o mesmo número todo dia, e nos 4 dias de treino esse número é o do Plano pronto.

## b) Botões fixos de rodapé na coluna do app

**Antes**
- O rodapé das perguntas e do Plano pronto (`.pa-rodape`: Continuar, Começar, Ajustar a divisão) ocupava a janela inteira.
- O rodapé das telas da aba Treino (`.v2-rodape`: Usar a divisão, Continuar, Salvar plano, Salvar) tinha 480 px, mais largo que a coluna de 430 px.
- A folha da Biblioteca também ocupava a janela inteira.

**Agora:** a partir de 768 px, os três ficam com a largura da coluna (`--sheet-width` menos a borda), centralizados, como a barra de abas.

**Teste** (`v2-t3-1.spec.ts`, b): em 390, 768 e 1366 px, o rodapé de cada tela começa e termina dentro da coluna e fica centralizado. São 6 rodapés: pergunta 1, Plano pronto, Divisões, Montar treino, folha da Biblioteca e rodapé da Biblioteca. A 390 px ele ocupa a largura da tela, como antes. Capturas a 1366 px estão em `docs/handoffs/v2/t3.1/`.

## c) "Sua semana" com as atividades

Os dias com atividade fixa mostram "Jiu", "Vôlei" ou o nome do esporte no lugar de "–", com o mesmo fundo pêssego do Plano pronto. O nome curto vem de uma função só, usada pelas duas telas (`atividadeCurta` em `src/domain/dayActivity.ts`).

**Testes**
- `v2-t3-1.spec.ts` (c): a quarta mostra "Jiu" e o sábado mostra "Vôlei", com a mesma cor do Plano pronto; só o domingo fica com "–".
- O teste antigo `entrega-a-treino` ("Segunda: sem treino") foi atualizado para a regra nova, com a mesma verificação. Agora ele confere "Segunda: Jiu-jitsu", "Sábado: Vôlei" e "Domingo: sem treino".

## Resultado

| Verificação | Resultado |
|---|---|
| Unidade | 1.549 passam |
| Playwright inteiro (uma rodada) | 311 passam, 3 pulados (os de lembretes, que dependem do servidor de lembretes, como antes) |
| Teste da T3 que mudou junto | o `entrega-a-treino` acima, corrigido e passando |
| Diferença visual do Plano pronto | 5,1% (era 5,0%), abaixo de 8% |
| Tamanho (gzip) | JS 313,6 KB de 340; CSS 38,7 KB de 40 |

Dois testes antigos falharam uma vez durante a suíte inteira e passaram ao rodar de novo:
- `entrega-a-inicio`, "Registrar outro dia";
- `escala-instalar`, "instalação recusada".

Os dois esperam o aviso "Salvo neste aparelho", que só fica 3 segundos na tela. Com a máquina carregada, o aviso some antes de o teste olhar.

## Perguntas para o dono

1. **Faixa nas calorias.** Quando perna e academia têm metas diferentes, o cartão mostra "2.150–2.200". O desenho mostra um número só. Se preferir um número, qual: o do dia de perna ou o de academia?

## Erro meu no commit (já corrigido)

O primeiro commit da T3.1 (`4305323`) levou por engano o que você tinha preparado em `docs/handoffs/RELATORIO-CODEX-PUSH.md`. Eu usei `git add` seguido de `commit` sem caminho, e isso leva tudo o que já estava preparado.

Corrigi sem `reset`:
- o commit seguinte devolve o arquivo ao conteúdo de antes;
- a sua cópia de trabalho não foi tocada, e a sua preparação voltou ao índice: o arquivo continua "MM", como antes;
- a tag `v2-t3.1-ok` aponta para depois da correção.

O texto ainda aparece no histórico local desse commit, que nunca foi enviado. Daqui em diante, faço commit só com `git commit -- <caminhos>`, que não leva o que estiver preparado.
