# 021. Divisões do dono e RIR por exercício (redesenho v2, T1)

05/12/2026. Implementado na branch `redesenho-v2` (rodada T1). Publicação com o dono.

## Decisões

- As 6 divisões do dono ficam em `src/data/divisoes-padrao.json`, cópia exata de `docs/redesenho/assets/divisoes-padrao.json` (um teste confere a igualdade). As telas carregam o arquivo por `import()`.
- `src/domain/divisoes.ts` liga cada nome do JSON a um id do catálogo (`NOME_PARA_ID`). Os nomes que não existiam em `data/plan.json` ganham uma entrada em `EXERCICIOS_NOVOS` (nome, grupo, medida). O descanso vem da regra existente (`restFor`). A ilustração vem da tabela `IMAGEM_PROXIMA` (`exerciseImages.ts`); sem ilustração parecida, a interface mostra a inicial. Essa tabela muda só a ilustração (`ilustracaoId`), não a identidade do exercício (`exerciseImageId`), para não confundir "exercício repetido" nem a lista de trocas.
- **Campos novos e opcionais em `Exercise`** (os dados antigos continuam válidos, sem migração):

| Campo | Tipo | Uso |
|---|---|---|
| `rir` | texto (até 100) | RIR do exercício. A Execução, o Detalhe e o Montar mostram esse RIR no lugar do RIR da semana. |
| `smin` | inteiro | Mínimo de séries quando o JSON diz "1–2". O plano guarda o maior (`s`), e o texto `Pode parar em 1 série se estiver cansado.` entra em `t`. A interface mostra "1–2 ×". |
| `nota` | texto (até 600) | Nota de cuidado do dono ("em amplitude sem dor"). Aparece embaixo do nome em `on-warning-soft`. |
| `alt` | lista de ids do plano | Alternativas do JSON. Entram no plano com a mesma prescrição e aparecem primeiro no "Trocar". |

- `src/data/validation.ts` valida os quatro campos no estado e no backup.
- **Gravação:** o mesmo caminho do "Eu mesmo monto" (`applyManualPlanToState`), estendido. Com `draft.week` (a semana escolhida), os números vêm prontos e não se conferem nível, tempo e quantidade de treinos. O teto de dias de segurança (`manualSafety.maxDays`) vale para os dias de treino. As respostas guardadas do primeiro acesso não são sobrescritas. O desfazer é o mesmo.
- **Segurança acima do RIR do exercício:** com liberação médica, 60 anos ou mais e menor de 18, o RIR do exercício é retirado e vale o RIR do plano (o conservador ou o de iniciante, como hoje).
- **Limites (decisão do dono, 05/12/2026):** as divisões prontas mantêm até 10 exercícios por treino e de 2 a 6 treinos. As divisões criadas pela pessoa (`draft.free`) não têm teto próprio. Valem só os tetos técnicos de `limits.ts` (200 exercícios por treino, 500 treinos).

## Pendências do dono

- Revisar as ligações de nome → exercício e as ilustrações mais próximas (lista no relatório da T1).
