# ADR 019 · Estados da sessão de treino

## Decisão

O backup v3 aceita três campos opcionais em `WorkoutMeta` e um campo opcional nas séries do dia. Registros anteriores continuam válidos com os campos ausentes.

| Local | Campo | Valor |
| --- | --- | --- |
| `DayRecord.log[exId][i]` | `skip` | `true` em uma série que ainda não está feita |
| `WorkoutMeta` | `skipped` | IDs dos exercícios pulados |
| `WorkoutMeta` | `later` | IDs dos exercícios adiados, na ordem do adiamento |
| `WorkoutMeta` | `feel` | `leve`, `medida` ou `pesado` |

`DayRecord.feel` guarda a sensação do jiu-jitsu. Os campos novos valem só para a sessão e o dia registrados. As trocas do dia já existentes continuam definindo quais IDs aparecem na sessão.

As listas respeitam o tamanho da sessão e o limite existente de exercícios por sessão. O registro de séries comprova os exercícios de treinos livres e permite ler o histórico após mudanças no plano. O CSV mantém as colunas existentes e registra a série pulada como não concluída. A contagem, o volume e os recordes continuam considerando séries concluídas.
