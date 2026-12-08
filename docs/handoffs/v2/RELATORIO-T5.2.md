# Relatório da T5.2 (rodada corretiva)

Branch `redesenho-v2`, a partir da tag `v2-t5.1-ok`. Tag desta rodada: `v2-t5.2-ok`, só neste computador. Nada foi enviado: sem push, sem publicação, sem merge na `main`.

## Resumo

Os 8 itens estão feitos, e cada correção tem teste.

| Verificação | Resultado |
|---|---|
| Unidade | 1.601 passam |
| Playwright inteiro (ponta a ponta e visual) | 345 passam, 3 pulados (os mesmos de antes: lembretes) |
| `npm run test:v2` | 88 passam |
| Diferença visual | As 31 telas abaixo de 8%, com os mesmos números da T5.1. A maior é a Refeição, com 6,4% |
| Peso do app | Todos dentro do limite (tabela abaixo). Nenhum limite mudou |

## O que mudou, item por item

| Item | Causa | Correção | Teste |
|---|---|---|---|
| 1. Divisão x dia da semana | Duas causas. (a) A regra de segurança "perna nunca no dia nem na véspera de atividade" (ADR 012) jogava o Lower A para segunda, porque terça é véspera do jiu-jitsu. (b) A jornada abria o primeiro cartão da aba Treino (Upper A), não o treino do dia | Uma fonte só em `src/domain/divisoes.ts`. `treinoDaRotina` diz o treino de cada dia; `treinoDoDia` acrescenta a troca gravada e o treino feito. `semanaNaOrdem` monta a semana começando pelo treino A. Plano pronto, Início, aba Treino e Dieta leem dela. A regra de perna continua valendo | `t52Correcoes.test.ts` (1), inclusive todas as divisões de 2 a 6 dias, com e sem atividades; `v2-t5-2.spec.ts` (1, 2 e 3) |
| 2. Dica da refeição | O tipo do dia da Dieta só olhava a rotina e a troca do dia. Se a pessoa fazia outro treino, a dica continuava a do treino da rotina | O tipo do dia segue o treino do dia (`treinoDoDia`): se a pessoa fez Upper num dia de perna, não é dia de perna e a dica some | `t52Correcoes.test.ts` (2); `v2-t5-2.spec.ts` |
| 3. Ofensiva | Treino concluído antes da data de início do plano não contava (a jornada treina antes do início, segunda 14/12) | Treino concluído conta na hora, mesmo antes do início. Antes do início, dia sem treino não quebra nem gasta escudo. O Início e a Evolução usam a mesma regra | `t52Correcoes.test.ts` (3); `v2-t5-2.spec.ts` |
| 4. Uma opção só | O cardápio gerado tem uma opção por tipo de dia | Plano pronto: "4 refeições por dia" (sem "A, B e C"). Dieta: o título é o nome do prato, tirado dos 2 alimentos principais (ex.: "Sardinha com aveia"), e some o "1 opção". Refeição: sem o seletor; "Comi esta opção" já vale para a única opção. "Opção A/B/C" só com mais de uma | `t52Correcoes.test.ts` (4); `v2-t5-2.spec.ts` (4 e 5) |
| 5. Porções | O texto juntava o nome do alimento (com a medida) e a quantidade | "Sardinha em lata drenada: 1 lata (85 g)", "Aveia em flocos: 2 col. sopa (20 g)", "Leite desnatado: 200 ml". Quando a medida caseira não dá número redondo, fica só "130 g". Só o texto muda: os números e o que está gravado ficam iguais | `t52Correcoes.test.ts` (5); `v2-t5-2.spec.ts` (4 e 5) |
| 6. Espaço embaixo | O espaço era fixo (120 px) | O espaço embaixo agora é a distância da barra ao fim da tela + a altura da barra + um respiro: 24 + 72 + 32 px, mais a área segura do celular. Conferido nas 7 telas com barra de abas: o fim do texto fica pelo menos 24 px acima da barra | `v2-t5-2.spec.ts` (6) |
| 7. Água | O Início usava "0,0 L", a Dieta "0 de 2,5 L" e o Fim do dia "Faltam 2500 ml" | Um formato só (`litrosTexto` em `domain/inicioV2.ts`): "2,5 L", "2 L", "Faltam 2,5 L de água" | `t52Correcoes.test.ts` (7); `v2-t5-2.spec.ts` (7) |
| 8. Telas antigas | — | 20 arquivos apagados num commit separado (lista abaixo). "Compartilhar plano" ficou | Todos os testes passam depois de apagar |

### Um efeito do item 1 que você vai ver

Com jiu-jitsu na quarta e vôlei no sábado, começar pelo Upper A e manter a regra de segurança (perna nunca no dia nem na véspera de atividade) só cabe assim:

| seg | ter | qua | qui | sex | sáb | dom |
|---|---|---|---|---|---|---|
| Upper A | – | Jiu | Lower A | Upper B | Vôlei | Lower B |

Os treinos de perna só podem cair na segunda, na quinta ou no domingo. Por isso, entra treino no domingo e a terça fica livre. Antes, a semana era seg Lower A, ter Upper A, qui Lower B e sex Upper B. Sem atividades, a semana continua a do JSON (segunda Upper A, terça Lower A). Veja a pergunta 1.

## Item 8: telas antigas apagadas

Conferi o caminho dos imports a partir de `src/main.tsx` (importações normais e as carregadas sob demanda). Nenhuma rota chega a estes arquivos. São 20 arquivos e 2.411 linhas:

- **Início antigo** (`src/features/inicio/`):
  - `Inicio.tsx`, `DietaResumo.tsx`, `InstalarInicio.tsx`, `ObservacaoAula.tsx`, `TerceiraAula.tsx`, `inicio.css`.
  - Ficam `SemanaFaixa.tsx` e `semana.ts`, que as telas novas usam.
- **Dieta antiga** (`src/features/dieta/`):
  - `Dieta.tsx`, `Refeicao.tsx`, `GerenciarOpcoes.tsx`, `MetaDieta.tsx`, `MetasSheet.tsx`, `MetasSheetLazy.tsx`, `parts.tsx`, `dieta.css`, `metas.css`.
  - Ficam `dietData.ts`, `useDietDay.ts` e `metasActions.ts`, que a Dieta v2 usa.
- **Assistente manual antigo** (`src/features/assistente/`):
  - `AssistantFields.tsx`, `manual/ManualPlan.tsx`, `manual/ManualExercises.tsx`, `manual/ManualReview.tsx`, `manual/manual.css`.

**Não apaguei** o que nenhuma rota usa mas não é tela:
- `src/ui/tokens.ts`, `src/ui/motion/index.ts` e `src/ui/illustrations.tsx` (com o `.css`), que têm testes próprios;
- `src/app/features.ts`;
- `src/pwa/build.ts`, que o `vite.config.ts` usa;
- `formatarRepeticoes.test.ts`, que é um teste.

**Compartilhar plano** ficou para a próxima rodada.

O peso do app não mudou, porque esses arquivos já não entravam no app publicado.

Um teste lia o código do Início antigo (`escala-como-terminou.test.ts`, item e). Ele passou a ler o Início v2, com a mesma conferência.

## Testes antigos reescritos (regra d)

Mesma verificação, com o texto novo. Nenhum teste apagado, desligado ou com `.skip`.

| Teste | Antes | Agora |
|---|---|---|
| `t51Correcoes.test.ts` | "Opção A" e "1 opção · cerca de 510 kcal" com uma opção | Nome do prato ("Ovo com pão francês") e "cerca de 510 kcal". "Opção A/B/C" conferido com 2 ou 3 opções |
| `dietaV2.test.ts` | "1 opção · cerca de 330 kcal" | "cerca de 330 kcal" |
| `inicioV2.test.ts` | `litros(2)` = "2,0 L" | "2 L" |
| `ofensiva.test.ts` | Treino antes do início não contava | Conta. Sem ele, os dias antes do início continuam sem contar e sem quebrar |
| `escala-como-terminou.test.ts` (e) | Lia o Início antigo | Lê o Início v2 |
| `v2-t5-1.spec.ts` (a) | "Opção A" e o seletor com uma opção | Nome do prato, sem seletor, mesmos números |
| `cardapio-assistente.spec.ts` | "4 refeições, A, B e C" e o seletor com "Opção A" | "4 refeições por dia" e a opção aberta, com o nome do prato |
| `v2-t3.spec.ts` | "4 refeições, A, B e C" | "4 refeições por dia" |
| `v2-t2.spec.ts` | Água "2,0 L" | "2 L" |
| `dieta-confirma-troca.spec.ts` | Abria a opção pelo seletor | Com uma opção só, ela já vem aberta |
| `v2-jornada.spec.ts` | Abria o primeiro cartão da aba Treino e escolhia a opção B do lanche | Abre o cartão "Hoje" e registra a opção do lanche (B só se houver). Ganhou a foto da Dieta rolada até o fim |

**Um erro que os testes pegaram nesta rodada.** Num dia já registrado, a Dieta passou a mostrar o nome atual da opção em vez do que foi comido. Corrigi: o dia registrado mostra o que foi comido. Há um teste de unidade novo para isso.

## Diferença visual (limite 8%)

Iguais aos da T5.1:

| Rodada | Telas |
|---|---|
| T1 | Meus treinos 1,6%, Detalhe 1,6%, Editar 3,4%, Divisão 1,7%, Prévia 1,6%, Criar divisão 1,4%, Montar 3,7%, Biblioteca 4,8%, Semana 1,3%, Revisão 0,8% |
| T2 | Início 2,7%, Início (descanso) 2,2%, Boas-vindas 1,7% |
| T3 | Perguntas 1 a 8: 3,9%, 4,1%, 2,6%, 1,7%, 4,1%, 5,8%, 5,6% e 3,9%; Plano pronto 5,0% |
| T4 | Dieta do dia 1,3%, Refeição 6,4%, Gerenciar opções 5,9%, Metas 3,8%, Fim do dia 5,3% |
| T5 | Evolução 4,0%, Evolução do Frango 1,6%, Recordes 1,6%, Perfil 5,9% |

## Peso do app (gzip)

| Medida | Agora | Limite |
|---|---|---|
| Carga inicial, JS | 165,3 KB | 205 KB |
| Carga inicial, CSS | 16,7 KB | 26 KB |
| Total, JS | 321,1 KB | 340 KB |
| Total, CSS | 38,4 KB | 40 KB |
| Maior pedaço sob demanda | JS 15,3 KB, CSS 3,0 KB | JS 20 KB, CSS 4 KB |

**`npm run check`:** passa na configuração, nos tipos e nos testes de unidade. Para no teste do `server/` ("Worker sem console, logs ou traces"), o mesmo problema de fim de linha do Windows das rodadas anteriores (o `server/` não pode ser mexido). Rodei o build e o `test:v2` à parte, e os dois passaram.

## Jornada do app vazio (`jornada-t5.2/`, 33 fotos)

Mesmo caminho da T5.1, com duas mudanças:
- A jornada abre o treino do dia (cartão "Hoje"): Plano pronto, Início, aba Treino e Treino concluído dizem "Upper A" na segunda.
- Foto nova, `20-dieta-fim.png`: a Dieta rolada até o fim, com o texto acima da barra.

Telas para conferir:

| Foto | O que mostra |
|---|---|
| `10-plano-pronto.png` | A semana nova e "4 refeições por dia" |
| `18-treino-concluido.png` | "Upper A · segunda" |
| `19-dieta.png` e `20-dieta-fim.png` | Nomes dos pratos e "cerca de … kcal" |
| `21-refeicao-lanche.png` | "Sardinha com aveia", sem seletor, "1 lata (85 g)" e "2 col. sopa (20 g)", sem dica de perna |
| `25-fim-do-dia.png` | Nomes dos pratos |
| `29-evolucao-do-frango.png` | 1 dia de ofensiva e maior ofensiva 1 |

## Perguntas para o dono

1. **Domingo na semana do Upper/Lower + esporte.** Para começar pelo Upper A sem perna na véspera do jiu-jitsu e do vôlei, o Lower B foi para o domingo. Fica assim? A outra saída é voltar a começar pelo Lower A, como antes.
2. **Treino diferente do da rotina muda a meta do dia.** Se a pessoa faz Upper A num dia de perna, a Dieta passa a usar a meta e a dica do dia de academia (as calorias também mudam, porque perna e academia têm metas diferentes). Era o que você queria?
3. **Pergunta 8 do primeiro acesso.** Ela ainda diz "Opções A, B e C para cada refeição", mas o cardápio gerado tem uma opção por refeição. Troco o texto (por exemplo "Um prato pronto para cada refeição") ou o assistente passa a gerar mais opções?
4. **Data de início.** Na jornada (segunda, 07/12), o Plano pronto propõe começar na segunda seguinte (14/12). Prefere que, numa segunda, o plano comece no mesmo dia?

## Como testar

1. `npm run build` e `npm run preview`. Abra o endereço numa janela anônima estreita ou no celular.
2. Responda as perguntas com 4 dias, jiu-jitsu na quarta e vôlei no sábado.
3. No Plano pronto, confira:
   - a segunda é "Upper A";
   - o Upper A vem antes do Lower A;
   - aparece "4 refeições por dia".
4. Toque em "Começar". Numa segunda, o Início e a aba Treino mostram o Upper A como "Hoje". Faça uma série e conclua: o Treino concluído diz "Upper A · segunda".
5. Na Dieta:
   - os títulos são nomes de pratos, sem "1 opção";
   - o lanche abre sem seletor, com "1 lata (85 g)" e sem a dica de perna;
   - role até o fim: o texto fica acima da barra.
6. No Fim do dia, a água aparece como "Faltam 2,5 L de água".
7. Na Evolução, abra o Frango: 1 dia de ofensiva e maior ofensiva 1.
