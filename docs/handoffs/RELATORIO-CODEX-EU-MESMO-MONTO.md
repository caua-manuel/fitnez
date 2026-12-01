# Entrega do plano manual

30/11/2026. Branch `codex/eu-mesmo-monto`, a partir de `ponto-seguro-manual` (`59a97a1`). A Parte A está em `codex/melhorias-troca-e-bundle`. O ADR 018 registra a decisão e a seção 7 da especificação registra a liberação da tarefa de segurança.

| Fase | Status | Commit / tag | Pendências |
| --- | --- | --- | --- |
| B1 · Rascunho | Concluída | `cc945db` · `codex-manual-m1-ok` | — |
| B2 · Feedback | Concluída | `23471c5` · `codex-manual-m2-ok` | Revisão profissional dos textos e faixas. |
| B3 · Segurança | Concluída | `2749a80` · `codex-manual-m3-ok` | Revisão profissional do uso em perfis com início leve. |
| B4 · Entrada e dias | Concluída | `6a4604d` · `codex-manual-m4-ok` | Chave de produção fica com o dono. |
| B5 · Exercícios e ordem | Concluída | `e32014e` · `codex-manual-m5-ok` | — |
| B6 · Revisão, aplicação e desfazer | Concluída | `ff6b0bf` · `codex-manual-m6-ok` | — |

## Decisões e lacunas

- A comparação de volume usa séries do primeiro bloco. A estimativa de duração usa o bloco mais pesado e as séries editadas, com o mesmo cálculo de tempo do assistente. Os sete modelos de aviso são comparados com a seção 3 da especificação.
- O fluxo usa o local já respondido no assistente, ou academia na primeira abertura. A nova rotina distribui os treinos escolhidos e pode ser editada depois. A data de início atual é confirmada ao aplicar. Desfazer recupera a rotina e a confirmação anteriores.
- Cada ocorrência ganha um ID próprio. Isso permite prescrever séries diferentes e evita misturar registros. O treino com histórico continua acessível pelo ID anterior. Perfis com início leve usam a elegibilidade do catálogo conhecido do assistente.
- O bloqueio por idade depende da idade informada, como no assistente. Pular as metas conserva a idade já digitada para a triagem. Os avisos de IMC seguem as condições em que o cálculo existente os emite. A revisão profissional continua pendente.
- Pular o objetivo da dieta preserva as metas. Se a pessoa pedir e houver dados válidos, a nova versão das metas usa o cálculo existente. As respostas sensíveis da triagem e o aceite de liberação ficam em memória.

## Verificação

| Build | JS inicial gzip | JS total gzip | Chunk manual gzip |
| --- | ---: | ---: | ---: |
| Antes da Parte A | 194,3 KB | 262,1 KB | — |
| Fim da Parte A | 186,4 KB | 264,6 KB | — |
| Fim da Parte B, padrão | 186,5 KB | 274,8 KB | 9,62 KB |
| Fim da Parte B, chave ligada | 186,5 KB | 275,0 KB | 9,62 KB |

O acréscimo inicial da Parte B ficou em cerca de 0,1 KB gzip, dentro do limite de 0,5 KB. O chunk manual fica fora dos scripts iniciais e abaixo de 20 KB. O artefato padrão mantém o chunk separado no precache offline e a opção oculta.

```text
npm run check
Configuração: 20 testes passaram.
TypeScript e build: passaram.
Vitest: 64 arquivos, 1.451 testes passaram.
Carga inicial (gzip): JavaScript 186,5 KB de 205 KB, CSS 22,9 KB de 26 KB.
Total (gzip): JavaScript 274,8 KB de 300 KB, CSS 29,7 KB de 32 KB.
Maior chunk sob demanda (gzip): JavaScript 12,1 KB de 20 KB, CSS 2,7 KB de 4 KB.
```

No Chromium, 19 casos passaram na rodada conjunta do assistente, treino e plano manual. Na rodada final do plano manual, 8 casos passaram com a chave ligada e 1 caso à parte confirmou a ausência da opção no build padrão. As 34 capturas locais de 390 × 844 estão em `capturas/eu-mesmo-monto/`. A Parte A tem 4 capturas em `capturas/troca/`. A regeneração dos GIFs ficou pendente por falta do script reproduzível.

Para abrir o fluxo localmente, rode `npm.cmd run dev` e toque em **Eu mesmo monto** na abertura do assistente. Quem já usa o app encontra a entrada em **Perfil → Refazer meu plano**.

## Diff até a tag B6

```text
> git diff --stat main...codex/melhorias-troca-e-bundle
 docs/handoffs/RELATORIO-CODEX-MELHORIAS.md |  43 ++++++
 scripts/verify-build.ts                    |   2 +
 src/application/onboarding.ts              |  53 +------
 src/application/onboardingUndo.ts          |  56 +++++++
 src/application/repository.ts              |   2 +-
 src/data/validation.ts                     |   2 +-
 src/domain/onboarding.ts                   | 225 +++--------------------------
 src/domain/onboardingAnswers.ts            | 201 ++++++++++++++++++++++++++
 src/domain/swap.ts                         |  30 +++-
 src/features/assistente/undo.ts            |   2 +-
 src/features/perfil/Perfil.tsx             |   2 +-
 src/features/treino/Executar.tsx           |  15 +-
 src/features/treino/TrocarExercicio.tsx    |  42 ++++++
 tests/e2e/ondas-hevy.spec.ts               |  46 ++++++
 tests/unit/swap-adr012.test.ts             |  44 +++++-
 15 files changed, 498 insertions(+), 267 deletions(-)
```

```text
> git diff --stat main...codex/eu-mesmo-monto
 docs/handoffs/RELATORIO-CODEX-MELHORIAS.md         |  43 +++
 scripts/verify-build.ts                            |   2 +
 src/app/features.ts                                |   1 +
 src/application/manualPlan.ts                      |  97 +++++++
 src/application/onboarding.ts                      |  53 +---
 src/application/onboardingUndo.ts                  |  56 ++++
 src/application/repository.ts                      |   2 +-
 src/data/validation.ts                             |   2 +-
 src/domain/exerciseDraft.ts                        |  21 +-
 src/domain/exerciseImages.ts                       |  10 +-
 src/domain/exerciseNotes.ts                        |   4 +-
 src/domain/manualFeedback.ts                       |  95 +++++++
 src/domain/manualPlan.ts                           | 198 +++++++++++++
 src/domain/manualSafety.ts                         |  42 +++
 src/domain/muscleGroups.ts                         |   4 +
 src/domain/onboarding.ts                           | 316 +++++----------------
 src/domain/onboardingAnswers.ts                    | 201 +++++++++++++
 src/domain/planEngine.ts                           |   9 +-
 src/domain/swap.ts                                 |  34 ++-
 src/features/assistente/AssistantFields.tsx        |  38 +++
 src/features/assistente/Assistente.tsx             |  85 ++----
 src/features/assistente/assistantText.ts           |  26 ++
 src/features/assistente/manual/ManualExercises.tsx | 193 +++++++++++++
 src/features/assistente/manual/ManualPlan.tsx      | 230 +++++++++++++++
 src/features/assistente/manual/ManualReview.tsx    |  42 +++
 src/features/assistente/manual/manual.css          |  30 ++
 src/features/assistente/undo.ts                    |   2 +-
 src/features/perfil/Perfil.tsx                     |   2 +-
 src/features/treino/Executar.tsx                   |  18 +-
 src/features/treino/TrocarExercicio.tsx            |  42 +++
 src/features/treino/util.ts                        |   5 +-
 tests/e2e/ondas-hevy.spec.ts                       |  46 +++
 tests/e2e/plano-manual.spec.ts                     | 227 +++++++++++++++
 tests/integration/manual-plan.test.ts              |  81 ++++++
 tests/unit/manualFeedback.test.ts                  |  67 +++++
 tests/unit/manualPlan.test.ts                      |  53 ++++
 tests/unit/manualSafety.test.ts                    |  34 +++
 tests/unit/swap-adr012.test.ts                     |  44 ++-
 38 files changed, 2069 insertions(+), 386 deletions(-)
```

## Comandos de retorno

```powershell
git switch --detach ponto-seguro-melhorias
git switch --detach ponto-seguro-manual
git switch codex/melhorias-troca-e-bundle
git switch codex/eu-mesmo-monto
```
