# ADR 026 — Resposta do dia, escolha de amanhã e dias de abertura

Data: 22/12/2026. Status: dados aprovados pelo dono. Issues: #25 e #26.

## Contexto

O hábito da V2 é responder "E hoje?" todo dia, inclusive sem treino. Isso pede guardar respostas que não são treino.

## Decisão

Campos novos, todos opcionais. A versão do estado continua 3 e backups antigos importam sem conversão.

| Local | Campo | Valor |
| --- | --- | --- |
| `DayRecord` | `resp` | `nao` ("Hoje não") ou `vou` (dia reaberto) |
| `DayRecord` | `amanha` | `academia`, `bjj`, `volei`, `esporte` ou `nao` |

- `amanha` fica no registro do dia em que a pessoa escolheu. Assim o histórico nunca tem dia no futuro.
- O que foi feito ou aberto no dia vale mais do que a resposta.
- A escolha de amanhã vale mais do que a rotina: define o cartão do dia seguinte e entra na regra de pernas.
- Um dia só com resposta não conta como atividade, treino nem falta. Não cumprir o combinado não gera aviso.

Os dias de abertura (issue #26) ficam descritos aqui quando a issue for entregue.
