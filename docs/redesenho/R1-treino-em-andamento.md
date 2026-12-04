# R1 · Treino em andamento

**O problema (teste real do dono):** durante o treino não dá para pular uma série nem um exercício e seguir em frente. Também não existe um menu do treino que mostre onde a pessoa está e deixe ir para qualquer exercício. Esta rodada refaz o fluxo inteiro de execução.

Pré-requisito: R0 concluída (tag `redesenho-r0-ok`).

Imagens: `docs/redesenho/telas/r1/`. Código com as medidas exatas: `docs/redesenho/html/r1/` (mesmos nomes). Siga a seção "Fidelidade ao desenho" do `PLANO.md`: as medidas vêm do HTML, e a conferência lado a lado é obrigatória para as 6 telas.

| Imagem | Tela |
|---|---|
| `01-Main.webp` | Execução (a série atual) |
| `02-Descanso.webp` | Descanso |
| `03-ListaTreino.webp` | Lista do treino (folha que sobe de baixo) |
| `04-ConcluirTreino.webp` | Concluir com pendências (folha) |
| `05-Concluido.webp` | Treino concluído |
| `06-BarraAndamento.webp` | Barra de treino aberto, por cima da barra de abas |

Arquivos de hoje: `src/features/treino/Executar.tsx` (596 linhas), `Concluido.tsx`, `src/features/inicio/Inicio.tsx`, `src/app/App.tsx`, `src/domain/workout.ts`, `workoutRecord.ts`, `restTimer.ts`. Divida o `Executar.tsx` em componentes menores numa pasta `src/features/treino/execucao/`, um por tela ou folha.

**O que já existe e continua igual:** sugestão de carga, "Última vez", aquecimento, anilhas, Como fazer, Trocar só hoje, descanso por carimbo de horário (`restTimer.ts`), aviso de fim do descanso, vibração, tela sempre acesa, rascunho, treino livre, vários treinos no mesmo dia, recordes. **Nenhum número de treino muda.**

---

## 1. Regras do fluxo (domínio, com teste de unidade)

Crie `src/domain/sessionFlow.ts` com funções puras e o teste `tests/unit/session-flow.test.ts`. As telas só chamam essas funções.

**Estados de uma série:** `feita` (`done: true`), `pulada` (`skip: true`), `pendente` (nenhum dos dois). Aquecimento (`kind: 'warm'`) segue a regra de hoje.

**Estados de um exercício**, nesta ordem de prioridade:
1. `pulado`: está em `skipped` do treino.
2. `feito`: todas as séries de trabalho estão feitas ou puladas, e pelo menos uma está feita.
3. `depois`: está em `later` do treino e ainda tem série pendente.
4. `em andamento`: tem pelo menos uma série feita e ainda tem série pendente.
5. `pendente`: nenhuma série feita.

**Fila do treino** (`queue`): a ordem do plano, com os exercícios em `later` movidos para o fim, na ordem em que foram mandados para lá.

| Função | Faz |
|---|---|
| `currentSetIndex(rows)` | índice da primeira série pendente, ou `null` |
| `exerciseStatus(rows, exId, meta)` | o estado do exercício (lista acima) |
| `queue(exIds, meta)` | a fila |
| `nextPending(exIds, rows, meta, fromExId)` | próximo exercício da fila, depois de `fromExId`, que não está feito nem pulado; dá a volta no começo da fila; `null` se não sobrar nenhum |
| `skipSet(rows, i)` / `unskipSet(rows, i)` | marca ou desmarca a série como pulada (nunca numa série feita) |
| `skipExercise(meta, exId)` / `unskipExercise(meta, exId)` | põe ou tira de `skipped` (e tira de `later`) |
| `moveLater(meta, exId)` | põe no fim de `later` (e tira de `skipped`) |
| `pending(exIds, rows, meta)` | lista para a folha "Concluir": exercício e motivo (`faltam N séries`, `não feito`, `ficou para depois`, `pulado`) |
| `canFinish(rows)` | `true` se existe pelo menos uma série de trabalho feita (regra de hoje) |
| `progress(exIds, rows, meta)` | `{ done, total }` de exercícios (feito ou pulado contam como resolvidos para o "exercício 3 de 6"; "2 de 6 feitos" conta só os feitos) |

Casos que o teste precisa cobrir: pular a série do meio e concluir a seguinte; pular a última série de um exercício e avançar; pular um exercício que já tem séries feitas (as que faltam aparecem como "faltam N séries" na folha); mandar dois exercícios para depois e conferir a ordem; desfazer cada ação; treino com um exercício só; treino livre; troca do dia (`swaps`) junto com pulo; tudo pulado (não deixa concluir).

## 2. Dados novos (ADR 019)

Escreva `docs/decisoes/019-redesenho-v2-treino-em-andamento.md` com estes campos. Todos são **opcionais**, então os dados antigos continuam válidos sem migração.

| Onde | Campo | Tipo |
|---|---|---|
| série (`DayRecord.log[exId][i]`) | `skip` | `true` (ausente = não pulada) |
| `WorkoutMeta` | `skipped` | `string[]` (ids de exercício) |
| `WorkoutMeta` | `later` | `string[]` (ids, na ordem) |
| `WorkoutMeta` | `feel` | `'leve' \| 'medida' \| 'pesado'` |

- **Não use `DayRecord.feel`.** Ele é a sensação do jiu-jitsu (1 a 5) e seria sobrescrito.
- `src/data/validation.ts`: aceite os campos novos, rejeite valores fora do tipo, limite `skipped` e `later` ao número de exercícios da sessão. Uma série com `skip` e `done` juntos é inválida.
- Testes: os dados antigos sem os campos passam; o backup com os campos faz ida e volta igual; o CSV não muda (série pulada = não feita); `sessionVolume`, `countDoneSets` e os recordes ignoram as séries puladas (já ignoram, porque `done` é falso; o teste prova isso).

## 3. Tela de Execução (`01-Main.webp`)

De cima para baixo:

1. **Topo:** botão redondo com a seta para baixo, à esquerda (`aria-label="Minimizar treino e voltar ao Início"`). No centro, o nome do treino e, embaixo, "24:10 · exercício 3 de 6" (tempo de treino e posição na fila). À direita, o botão da lista (`aria-label="Ver lista do treino"`).
2. **Barra de progresso em segmentos:** um segmento por exercício, na ordem da fila. Cheio (`brand`): feito. Claro (`lavender`): atual. Vazio (`field`): o resto. Pulado: vazio com contorno tracejado.
3. **Ilustração** do exercício em cartão `peach` com raio de 24px e, sobre ela, a pílula "Como fazer" (abre a folha que já existe).
4. **Nome do exercício** (título grande) e a linha "Grupo · N séries · faixa de repetições".
5. **Tabela de séries:** colunas Série, kg, Reps e o botão de marcar.
   - Série feita: linha `lime-soft`, números em `on-lime-soft`, botão `lime` com a marca.
   - Série atual: linha `brand-soft`, campos brancos editáveis (o de kg com contorno `brand` quando está em foco) e botão vazio com contorno.
   - Série pendente: números claros (é o que o app sugere), botão vazio.
   - Série pulada: número riscado, o texto "pulada" no lugar dos valores, sem botão de marcar.
   - Tocar no **número da série** abre o menu da série (seção 4).
   - Tocar numa série feita reabre essa série para editar (a regra de hoje).
6. **Linha "Última vez"**, centralizada e discreta. Exemplo: "Última vez: 20 kg × 10 · Hoje: manter 20 kg". Se a frase precisar de mais espaço, a linha quebra e empurra as ações para baixo.
7. **Dois botões em contorno, lado a lado:** "Pular exercício" e "Trocar só hoje". O "Trocar só hoje" só aparece quando a regra de hoje permite, ou seja, antes da primeira série feita. Quando não aparece, "Pular exercício" ocupa a largura toda.
8. **Botão principal**, abaixo das ações em contorno no fluxo rolável, `lime` com texto `on-lime`, 56px de altura: "✓ Concluir série 3".
   - Grava a série com os valores digitados ou, se os campos estiverem vazios, com o valor sugerido (a regra de hoje, `confirmSet`).
   - Depois inicia o descanso (o tempo do exercício ou 90 s) e abre a tela de Descanso.
   - Na última série pendente do último exercício pendente, o botão passa a ser "✓ Concluir série 4 e terminar". Ele grava a série e abre o fluxo de concluir (seção 7), sem descanso.
   - Quando o exercício não tem mais série pendente (porque a pessoa pulou), o botão vira "Próximo: <exercício>".

O que sai da tela de hoje: as setas de anterior e próximo (a navegação passa a ser a lista e o avanço automático), o botão "Concluir treino" no rodapé (vai para a lista) e o botão de pausa (vai para a lista). "Adicionar série" e os itens do menu "⋯" de hoje (Últimas sessões, Ver exercício, Calcular anilhas e, no treino livre, mover e remover) passam para o menu da série e para o botão de mais opções da lista.

**Sem Frango nesta tela.**

## 4. Menu da série (toque no número)

| Item | Quando aparece | Faz |
|---|---|---|
| Pular esta série | série pendente | `skipSet`; a próxima pendente vira a atual; aviso "Série pulada." com "Desfazer" |
| Desfazer pulo | série pulada | `unskipSet` |
| Adicionar série | sempre | regra de hoje |
| Apagar série | série que não está feita, e o exercício tem mais de uma série | regra de hoje |
| Marcar como aquecimento | regra de hoje | regra de hoje |

## 5. Pular exercício e fazer depois

- **Pular exercício:** `skipExercise`, aviso "Exercício pulado." com "Desfazer", e vai para `nextPending`. Se não sobrar nenhum, abre o fluxo de concluir.
- **Fazer depois** (só na lista, seção 6): `moveLater`, aviso "Vai para o fim do treino.", e vai para `nextPending`.
- **Próximo exercício preparado:** quando a última série pendente de um exercício é concluída, o Descanso mostra como "Próxima" a primeira série do `nextPending`. Ao tocar em "Começar série agora", a Execução abre nesse exercício.
- Nada disso muda o plano. Vale só para o treino deste dia.

## 6. Lista do treino (`03-ListaTreino.webp`)

Folha que sobe de baixo, com raio de 32px e fundo escurecido atrás. Abre pelo botão da lista na Execução e no Descanso.

- **Cabeçalho:** nome do treino, "2 de 6 feitos · 24 min", botão "Fechar" (`aria-label="Fechar lista e voltar ao exercício"`) e um botão de mais opções com "Pausar cronômetro" ou "Retomar cronômetro", "Últimas sessões", "Calcular anilhas" (se tiver barra) e "Cancelar treino de hoje" (seção 8).
- **Um cartão por exercício**, na ordem da fila, com miniatura, nome e uma linha de resumo:
  - feito: "4 de 4 séries · 60 kg" (maior carga feita), pílula `lime` "Feito";
  - atual: contorno `brand` de 2px, "2 de 4 séries", pílula `brand` "Agora" e, embaixo, três botões: **Pular**, **Fazer depois**, **Trocar só hoje** (este último só quando a regra permite);
  - pendente: "4 séries · 6 a 10" e uma seta;
  - depois: cartão com contorno tracejado `lavender`, "Ficou para o fim", pílula "Depois";
  - pulado: nome em `ink-muted`, "Pulado", e o botão "Desfazer".
- Tocar em qualquer cartão vai para esse exercício na Execução e fecha a folha. Dá para ir em qualquer ordem.
- **Rodapé:** botão em contorno "Concluir treino", desabilitado enquanto `canFinish` for falso, com o texto de ajuda de hoje.

## 7. Concluir (`04-ConcluirTreino.webp`)

- Sem pendências: conclui direto e abre a tela Concluído.
- Com pendências: abre a folha "Concluir o treino?" com o texto "Você fez 2 de 6 exercícios. O que faltou fica registrado como pulado; o seu plano não muda." e a lista de `pending()` (nome e motivo).
  - Botões: "Voltar e terminar" (principal, cheio em `brand`, recebe o foco inicial e fecha a folha) e "Concluir assim mesmo" (secundário, com contorno). O motivo "ficou para depois" usa `on-brand-soft`.
  - Ao concluir assim mesmo, as séries pendentes viram `skip: true`. Os exercícios sem nenhuma série feita entram em `skipped`. Depois disso o fluxo de hoje continua (`status: 'done'`, `finishedAt`, `acts.gym`).

## 8. Cancelar treino de hoje

Item de mais opções da lista. Só aparece quando **nenhuma série de trabalho foi feita**. Pede confirmação ("Cancelar o treino de hoje? Os valores digitados serão descartados." com os botões "Continuar treinando" e "Cancelar treino") e remove o registro parcial deste treino neste dia, sem tocar em outro treino do dia. Volta ao Início. Teste de unidade da função de remover e teste de ponta a ponta.

## 9. Descanso (`02-Descanso.webp`)

Passa a ser uma **tela inteira**, não mais a faixa no rodapé.

- **Topo:** seta para minimizar, "Descanso" e, embaixo, "Agachamento búlgaro · série 3 feita", e o botão da lista.
- **Anel grande** (`brand` sobre `lavender`) com o tempo restante em número enorme e "de 1:30" embaixo. `role="timer"` e `aria-label` com o tempo por extenso, atualizado no máximo a cada 15 s para o leitor de tela.
- **Frango** `cronometro`, pequeno (cerca de 96px), apoiado na borda do anel. Com `prefers-reduced-motion`, continua aparecendo, só sem animação.
- **Três botões:** "−15 s", "+15 s" e "Pular" (este com fundo `brand-soft`).
- **Exercício sem duração definida:** o descanso começa com 90 s. Tocar em "de 1:30" abre o campo de segundos com "Salvar" e "Cancelar". Salvar reinicia o anel com o tempo escolhido. Como hoje, o valor digitado fica disponível durante a execução aberta e não é gravado no plano. O teste edita para 120 s e confere o reinício.
- **Cartão "Próxima":** miniatura, "Série 4 de 4", nome do exercício e a carga e as repetições sugeridas ("22,5 kg × 8"). Embaixo, uma linha "Depois: Stiff com barra · 4 séries" e o link "Ver treino" (abre a lista).
- **Botão principal:** "Começar série 4 agora". Encerra o descanso e volta para a Execução.
- **Quando o tempo acaba:** o anel fica cheio, o número vira "0:00", o título vira "Bora para a série 4" e o resto continua igual. O aviso, a vibração e a notificação são os de hoje. A tela **não** volta sozinha para a Execução, para não mudar a tela na mão da pessoa.
- Se a pessoa minimiza durante o descanso, o descanso continua correndo (carimbo de horário, como hoje).

## 10. Minimizar e a barra do treino aberto (`06-BarraAndamento.webp`)

- A seta para baixo (na Execução e no Descanso) volta para o Início **sem encerrar** o treino. O cronômetro, o descanso e o rascunho continuam.
- Enquanto houver um treino de **hoje** com `status: 'partial'` aberto nesta sessão do app, aparece uma barra flutuante logo acima da barra de abas, **em todas as abas** (Início, Treino, Dieta, Evolução, Perfil):
  - cartão com fundo `brand` (#6155F5 no claro, #8F86FF no escuro) e textos `on-brand` (brancos no claro, escuros no escuro), raio de 24px, `shadow-float`;
  - linha 1: "Pernas A · exercício 3 de 6";
  - linha 2: "Agachamento búlgaro · descanso" ou "Agachamento búlgaro · série 3";
  - à direita, o tempo do descanso (quando houver) ou o tempo de treino em uma pílula `lime` com texto `on-lime`;
  - embaixo, a barra de progresso em segmentos;
  - o cartão inteiro é um link de volta para a Execução ou para o Descanso, com `aria-label` por extenso, como no desenho.
- "Aberto nesta sessão do app" vale para o que foi aberto desde que o app foi aberto (estado em memória ou `sessionStorage`, como o cursor de hoje). Um treino parcial de outro dia **não** mostra a barra.
- Hoje a barra de abas some durante a execução (`App.tsx`, `executing`). Continua assim: na Execução e no Descanso não há barra de abas nem barra do treino.

## 11. Treino concluído (`05-Concluido.webp`)

- **Frango** `comemorando` no topo (ou `recorde`, se houve recorde hoje), cerca de 140px.
- "Treino concluído!" e "Pernas A · quinta, 4 de dezembro".
- **Quatro cartões em grade 2×2:** Tempo, Séries ("20 de 22": feitas de previstas), Volume e, se houver, "Recorde · Leg press 140 kg" em cartão `lime`. Sem recorde, o quarto cartão mostra "Exercícios" com "5 de 6".
- **Cartão da semana:** chama com `flame`, um título e as bolinhas da semana (o componente de semana que já existe no Início).
  - O título usa o que já existe hoje (`weekStreak`): "Semana 3 seguida" quando `show` for verdadeiro; se não, "Esta semana: 3 de 4 treinos".
  - **A ofensiva diária do desenho ("Ofensiva de 13 dias") é da R2.** Não crie a regra nesta rodada.
- **"Como foi o treino?":** segmentado com Leve, Na medida e Pesado. Grava `WorkoutMeta.feel` na hora. Tocar de novo na opção marcada desmarca.
- Os recordes de hoje (texto atual) continuam, abaixo da grade, se houver mais de um.
- **Botões:** "Compartilhar" (contorno) e "Pronto" (principal, vai para o Início).
  - "Compartilhar" usa a Web Share API com um texto curto: "Treino concluído no Fitnez: Pernas A, 48 min, 20 séries." Se o navegador não tiver a Web Share API, o botão não aparece.

## 12. Acessibilidade e movimento

- Todo alvo de toque com pelo menos 48×48.
- A ordem do foco segue a ordem visual. A folha da lista prende o foco e volta para o botão que a abriu.
- Os avisos de "pulado" e "depois" são anunciados pela região de anúncio que já existe (`announce.ts`).
- Com `prefers-reduced-motion`, nenhuma animação: nem a do anel, nem a da marca, nem a do Frango.
- Tema escuro em todas as telas desta rodada.

## 13. Testes de ponta a ponta

Novo arquivo `tests/e2e/redesenho-r1.spec.ts`, em 390×844:

1. Concluir 2 séries, pular a 3ª, concluir a 4ª: o exercício fica "feito" e o próximo abre depois do descanso.
2. Pular um exercício pela Execução e desfazer pelo aviso.
3. Mandar o exercício 2 para depois pela lista: a fila e a barra de progresso mudam e ele aparece por último.
4. Ir direto ao exercício 5 pela lista e concluir uma série dele.
5. Trocar só hoje continua funcionando (a cobertura de hoje).
6. Minimizar no descanso, ver a barra em Dieta, tocar nela e voltar ao Descanso com o tempo certo.
7. Recarregar a página no meio do treino: volta no mesmo exercício, com pulos, "depois" e descanso preservados.
8. Concluir com pendências: a folha lista os motivos certos, e depois de concluir as séries pendentes estão com `skip`.
9. Concluído: escolher "Pesado" grava `feel` no treino e **não** mexe em `DayRecord.feel`.
10. Cancelar treino de hoje sem séries feitas: o registro some e o outro treino do dia continua intacto.

Ajuste os testes antigos de execução (`entrega-a-executar`, `rascunho-executar`, `ondas-hevy`, `hoje-livre-atalhos` e outros que quebrarem) para os seletores novos, **sem tirar nenhuma verificação**. Se uma verificação não fizer mais sentido no desenho novo, pare e pergunte.

## 14. Entrega

- `npm run check` verde.
- Capturas 390×844, tema claro e escuro, das 6 telas, ao lado das imagens de `telas/r1/`.
- Relatório `docs/handoffs/RELATORIO-CODEX-REDESENHO-R1.md`.
- Tag `redesenho-r1-ok`.
