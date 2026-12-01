# Melhorias de troca e carga inicial

Base `af1177b` (`ponto-seguro-melhorias`). Branch `codex/melhorias-troca-e-bundle`.

| Tarefa | Status | Commit / tag | Pendências |
| --- | --- | --- | --- |
| A1 · Duplicatas | Concluída | `6c6f4fd` · `codex-t1-ok` | — |
| A2 · Mais opções | Concluída | `ed03571` · `codex-t2-ok` | — |
| A3 · Carga inicial | Concluída | `ecea4b3` · `codex-t3-ok` | — |
| A4 · GIFs | Pulada | — | O roteiro informa que o script de gravação ficou fora do repositório. Há ffmpeg no ambiente, mas os scripts versionados geram capturas estáticas. |

## Opções extras por grupo

Cada célula traz a maior quantidade encontrada para um exercício de origem do grupo no catálogo de fábrica, considerando que só ele está no treino do dia. Treinos com outros exercícios presentes podem apenas reduzir esse máximo. As três contagens por local seguem a ordem Nunca / Iniciante / Intermediário.

| Grupo | Exercícios avaliados | Academia | Casa com equipamento | Casa sem equipamento |
| --- | ---: | --- | --- | --- |
| Peito | 5 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Costas | 6 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Ombro lateral | 3 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Ombro posterior | 4 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Press | 3 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Bíceps | 3 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Tríceps | 3 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Quadríceps | 8 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Posterior e glúteos | 9 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Panturrilha | 3 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| Core | 6 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

Cada exercício próprio do mesmo grupo que passa pelos filtros acrescenta uma opção. A biblioteca não registra procedência. O critério para exercícios próprios é o ID fora do catálogo de fábrica e das listas de troca.

## Verificação

| Build | JS inicial gzip | JS total gzip |
| --- | ---: | ---: |
| Base | 194,3 KB | 262,1 KB |
| Depois de A2, antes de A3 | 195,4 KB | 263,3 KB |
| Fim da Parte A | 186,4 KB | 264,6 KB |
| Limite | 205 KB | 300 KB |

O verificador de build detectou `punho_cotovelo` e `treino_curto` antes da mudança. No build final os dois marcadores ficam no chunk sob demanda do assistente. IDs de exercícios como `lat_elastico` ainda aparecem na carga inicial porque pertencem também ao catálogo e às trocas.

`npm run check` passou com 1.431 testes. O maior chunk JS sob demanda ficou em 11,9 KB gzip (limite de 20 KB). As três verificações de troca no Chromium passaram. Claro e escuro a 390 × 844 cobriram criação, troca, desfazer, tamanho de alvo, foco e Escape. Capturas locais em `capturas/troca/`.
