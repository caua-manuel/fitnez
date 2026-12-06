# Relatório da T3: primeiro acesso (8 perguntas e Plano pronto)

## Resumo para o dono

- **Tags:** `v2-t1.1-ok`, `v2-t2-ok` e `v2-t3-ok`. Parei depois da T3, como pedido (T4 e T5 não começaram). Nada foi enviado ao GitHub (sem push).
- **Diferença de cada tela para o desenho** (limite de 8%):

  | Tela | Diferença |
  |---|---|
  | Pergunta 1, objetivo | 3,9% |
  | Pergunta 2, experiência | 4,1% |
  | Pergunta 3, dias | 2,6% |
  | Pergunta 4, local | 1,7% |
  | Pergunta 5, sobre você | 4,1% |
  | Pergunta 6, saúde | 5,8% |
  | Pergunta 7, dores | 5,6% |
  | Pergunta 8, dieta | 3,9% |
  | Plano pronto | 5,0% |

- **Telas da jornada que ainda são antigas:** só as do treino em andamento e do fim do treino: Execução, Descanso, Concluir e Resultado (capturas 15 a 18, telas da R1). Elas não fazem parte das rodadas T1 a T3. Todas as outras capturas, do app vazio ao Início, já são telas novas.
- **Teste decisivo:** 4 dias com jiu-jitsu → o Plano pronto mostra "Upper / Lower + esporte", e a aba Treino mostra os 4 treinos com os nomes, séries, repetições e RIR do JSON. Passa.
- **Testes:**
  - 1.546 testes de unidade passando;
  - Playwright inteiro passando: antigos, v2 e visuais, com 0 falhando;
  - os 9 testes do "Eu mesmo monto", que só rodavam com `VITE_MANUAL_PLAN=1` e estavam vermelhos nesse modo desde a T1, foram reescritos e agora rodam sempre.
- **Perguntas para o dono:** 15 no total, todas na seção "Perguntas para o dono" abaixo. Para cada uma escolhi o mais fiel ao desenho e às especificações, e nada fica parado esperando resposta. As mais importantes:
  1. **Semana do Plano pronto.** Mantive pernas longe da véspera das atividades (regra de segurança de hoje), mesmo onde o desenho mostra outra semana.
  2. **Nome da divisão.** O cartão diz "Upper / Lower + esporte", como a especificação pede; o desenho diz "Upper / Lower".
  3. **Esportes.** Um esporte por vez (Futebol, Vôlei ou Yoga), como no assistente de hoje.
  4. **Retomar as perguntas.** Ao reabrir o app, ele volta no máximo à pergunta 5, porque saúde, dores e sexo não são guardados.

## Plano da rodada

1. As telas nascem do HTML de `docs/redesenho/html/r6/`: `01-Q1Objetivo` a `08-Q8Dieta` e `09-PlanoPronto`. Código em `src/features/v2/primeiro-acesso/`:
   - `PrimeiroAcesso.tsx`: as 8 perguntas;
   - `PlanoPronto.tsx`: o resultado;
   - `componentes.tsx`: os cartões de escolha;
   - `respostas.ts`: as respostas e o progresso guardado;
   - `primeiro-acesso.css`.
2. A tela antiga sai: o assistente de 10 passos, o resumo "Seu plano", o "plano de exemplo" e o assistente manual saíram de `Assistente.tsx`. Ficam só a tela de instalar e as Boas-vindas da T2, que levam às perguntas novas. Os arquivos antigos que não são mais usados (`AssistantFields.tsx`) ficaram no lugar, porque apagar arquivos é proibido.
3. Regras novas no domínio, com testes de unidade: `src/domain/primeiroAcesso.ts`. Ele decide de onde sai o plano, monta a semana com as atividades e troca os aparelhos evitados. A decisão está registrada na ADR 023.
4. Teste visual das 9 telas (máximo de 8%) e testes de ponta a ponta (`tests/e2e/v2-t3.spec.ts`), os dois dentro de `npm run test:v2`.
5. Reescrita dos testes antigos que passavam pelo assistente antigo (tabela abaixo).
6. Jornada completa do app vazio, com as 8 perguntas (4 dias com jiu-jitsu, academia, "Nenhuma dessas"), em `docs/handoffs/v2/jornada-t3/`.

Textos de saúde, avisos, bloqueios, números de treino e de dieta: os mesmos de hoje. Saem de `assistantText.ts`, `food.ts`, do motor de plano e das metas de dieta. Nada foi reescrito.

## O que ficou pronto

- **Pergunta 1, objetivo:** 4 cartões com ícone (Perder gordura, Ganhar massa, Recomposição, Saúde e disposição) e o Frango acenando.
- **Pergunta 2, experiência:** 3 níveis, a nota "Na dúvida, escolha o nível abaixo" e o Frango.
- **Pergunta 3, tempo:**
  - dias de 2 a 6 e tempo por treino;
  - as outras atividades: Jiu-jitsu, Corrida, Futebol, Vôlei, Yoga ou "Nenhuma";
  - cada atividade marcada ganha uma linha com os 7 dias. Um dia já usado por outra atividade fica apagado.
- **Pergunta 4, local:**
  - Academia, Em casa com equipamento, Em casa sem nada;
  - na academia, "evitar algum aparelho?" (Barra fixa, Leg press, Polia, Smith ou Nenhum);
  - em casa com equipamento, o que você tem.
- **Pergunta 5, sobre você:**
  - idade, peso e altura (em metros, "1,78");
  - sexo numa folha (opcional, não é guardado);
  - quanto se movimenta no dia a dia.
- **Pergunta 6, saúde:** as mesmas 6 opções de hoje, em cartões, com o mesmo texto de ajuda. "Nenhuma dessas" desmarca as outras.
- **Pergunta 7, dores:** as 5 regiões com o texto do desenho, ou "Não sinto dor". Tem "Pular".
- **Pergunta 8, dieta:**
  - "Quero um cardápio pronto" (liga e desliga);
  - como come, refeições por dia, "Não come" (Lactose, Glúten, Ovo, Peixe, Amendoim, Soja);
  - "Mais detalhes" com os alimentos que não come e o whey;
  - "Pular".
- **Barra de progresso, Voltar e Escape:**
  - a barra tem 8 partes;
  - "Voltar", o voltar do celular e o Escape recuam uma pergunta;
  - na pergunta 1, eles voltam às Boas-vindas;
  - "Continuar" fica apagado até haver resposta; tocado assim mesmo, diz o que falta.
- **Retomar:** fechar o app no meio e abrir de novo volta à pergunta onde parou, com as respostas.
- **Plano pronto:**
  - Frango comemorando e brilho, só quando não há aviso;
  - o cartão da divisão: nome, "N treinos · tempo", a semana com os 7 dias coloridos (treino, pernas, atividade, livre) e "Jiu-jitsu e vôlei entram na semana e contam para a ofensiva.";
  - calorias e proteína, com "4 refeições, A, B e C" quando há cardápio;
  - "Começa em Segunda, dd/mm" com "Mudar";
  - os avisos de hoje;
  - "Começar" (vai ao Início) e "Ajustar a divisão" (vai às Divisões prontas). Os dois gravam o plano e mostram "Plano pronto. Bom treino." com Desfazer.

### De onde sai o plano (ADR 023)

- **Academia, "Nenhuma dessas", 14 a 59 anos:** a divisão do dono que combina com as respostas (T1). Por exemplo, 4 dias com jiu-jitsu dão "Upper / Lower + esporte"; 3 dias dão "Full body"; 6 dias dão "Push / Pull / Legs". Séries, repetições e RIR vêm do JSON. Aparelhos evitados e dores trocam o exercício pela alternativa do JSON, com a mesma prescrição. Sem troca possível, o exercício fica e aparece o aviso "Não achei troca para X.".
- **Todos os outros casos:** o motor de plano de hoje, com os mesmos avisos, bloqueios e a mesma confirmação de liberação médica. Os outros casos são casa, qualquer marcação de saúde, menos de 18 anos e 60 anos ou mais.

## Funções sem lugar

| Função antiga | O que aconteceu |
|---|---|
| "Usar o plano padrão" no resumo | Saiu. O plano padrão já está no Início desde a T2 |
| "Alterar" em cada parte do resumo ("Alterar dados da dieta", "Voltar ao resumo") | Saiu. Volta-se pelas perguntas (Voltar ou Escape) |
| "Eu mesmo monto" no passo 1 do refazer | Saiu do refazer. Continua nas Boas-vindas e na aba Treino (Divisões prontas, Criar minha divisão) |
| Assistente manual antigo (segurança, dados, nível, dias, nomes, exercícios, séries, ordem, revisão) | Saiu do código. As telas da T1 já faziam tudo isso: Criar, Montar, Biblioteca, Semana, Revisão e a folha de segurança |
| Passo "Começar quando?" | Virou o cartão "Começa em" no Plano pronto, com a folha "Começar quando?" (mesmas opções e regras: manter, nesta segunda, na próxima, outra data) |
| Escolha de tempo e nível no "Eu mesmo monto" | Não há no desenho da T1. O nível e o tempo vêm das respostas do primeiro acesso |

## Perguntas para o dono

Em todas segui o mais fiel ao desenho e às especificações, e continuei.

1. **Semana do Plano pronto:** o desenho põe pernas na véspera do jiu-jitsu. Mantive a regra de segurança de hoje (ADR 012): pernas longe da véspera das atividades. A semana fica Lower A, Upper A, Jiu, Lower B, Upper B, Vôlei, livre.
2. **Nome:** o desenho diz "Upper / Lower"; a especificação da T3 pede "Upper / Lower + esporte", que é o nome do JSON. Ficou o do JSON.
3. **Esportes:** Futebol, Vôlei e Yoga são "esporte com nome", e dá para marcar um por vez (como no assistente de hoje). Jiu-jitsu e Corrida podem ir junto com um esporte.
4. **Pergunta 5:** idade, peso e altura são obrigatórios (não há "Pular", como no desenho). Sexo é opcional, numa folha. A altura é em metros, como no desenho ("1,78").
5. **Frango:** aparece nas perguntas 1, 2 e 8, como no HTML. Não aparece na 3, 5, 6 e 7 (saúde e dores, regra do Frango).
6. **Pergunta 6:** o texto de cada condição é o de hoje, inteiro. O que está entre parênteses virou a linha de baixo do cartão.
7. **Pergunta 6, nota:** usei o texto de ajuda de hoje ("Marque todas as que valerem…"), não um texto novo.
8. **Equipamento em casa:** o desenho não mostra; pus os chips (Halteres, Elástico, Barra fixa, Banco) na pergunta 4, porque o motor precisa dessa resposta.
9. **Aparelhos evitados no motor de hoje** (casa ou com marcação de saúde): o motor não sabe trocar por aparelho. O Plano pronto avisa "Não achei troca para X." para cada um que ficou.
10. **Retomar:** volta no máximo à pergunta 5, porque saúde, dores, aparelhos e sexo não são guardados (privacidade).
11. **Bloqueio** (gravidez, menos de 14 anos): aparece depois da pergunta 8, como hoje, com "Voltar" e "Explorar o app".
12. **Notas fixas:** o aviso de dor forte, "As metas são estimativas…" e a nota do cardápio ficam em letra pequena no fim do Plano pronto. Quando há dor marcada, o aviso de dor sobe para os avisos e o Frango some.
13. **Data de início:** o desenho só mostra o botão "Começar". Pus o cartão "Começa em Segunda, dd/mm" com "Mudar", para não perder a escolha de hoje. O padrão é a próxima segunda.
14. **Refazer pela divisão:** se a pessoa tinha um cardápio gerado e refaz sem pedir cardápio, o cardápio antigo fica (só um cardápio novo o substitui).
15. **Semana na aba Treino:** os dias de jiu-jitsu e vôlei aparecem como "–" na faixa da semana da aba Treino, porque desde a T1.1 essa aba não mostra atividades. No Início e no Plano pronto elas aparecem.

## Testes antigos: o que aconteceu com cada um

Regra do dono: cada teste antigo foi reescrito para as telas novas, com a mesma verificação. Nenhum teste foi apagado, desligado ou ficou vermelho. As ações das perguntas novas ficam em `tests/e2e/acoes-primeiro-acesso.ts`.

### `assistente-inicio.spec.ts` (3)

| Teste antigo | Como ficou |
|---|---|
| Montar o plano grava, mostra o esporte e permite desfazer | Título focado na pergunta 1; na pergunta 6 nada pré-marcado, Continuar apagado e "Marque uma opção para continuar."; Plano pronto com "Calorias por dia" e "sábado: Futebol"; Escape volta à pergunta 8; Começar grava (`onboarding.v` 1, data confirmada, Futebol na rotina, sem sexo guardado); Semana do montar mostra Futebol; "Voltar ao plano anterior" tira o esporte |
| Segurança: sem metas e aviso no resumo | Transtorno alimentar: o aviso "O app não vai calcular calorias…" nos avisos, sem cartão de calorias; grava `hideDietNumbers`; a Dieta mostra "sem números de metas" |
| Refazer abre preenchido, nunca sozinho, e o toast desfaz | Nova sessão não abre as perguntas; Perfil → Refazer: pergunta 1 com o objetivo marcado, perguntas 1 a 5 preenchidas, saúde vazia; data "Manter a data atual" marcada; nota do refazer; Começar grava e Desfazer volta |

### `cardapio-assistente.spec.ts` (5)

| Teste antigo | Como ficou |
|---|---|
| Onívoro, 4 refeições, massa (claro e escuro) | Pergunta 3 com "Tempo por treino", pergunta 4 só do local, pergunta 8 com o título focado e "Refeições por dia"; Plano pronto com "4 refeições, A, B e C" e "Confira os rótulos."; depois tudo igual (Dieta com 4 refeições, troca de alimento com Desfazer, um desfazer só para plano e cardápio) |
| Vegetariana, 3 refeições | "3 refeições, A, B e C"; Dieta com 3 refeições, sem carne nem peixe |
| Menor de 18: sem cardápio | O aviso "Para o seu caso, o ideal é montar a alimentação com nutricionista ou médico."; a dieta de exemplo continua; a Dieta não tem "Trocar este alimento" |
| Só bater a proteína | "Quero um cardápio pronto" desligado: "Coma do seu jeito." e o cartão "Proteína"; grava `dedication: proteina` e não muda a dieta |

### `plano-manual.spec.ts` (9)

Antes estes testes só rodavam com `VITE_MANUAL_PLAN=1`, que é o modo do GitHub Actions. Nesse modo estavam vermelhos desde a T1, porque procuravam o assistente manual antigo, que a T1 trocou pelas telas das Divisões. Agora rodam em qualquer build.

| Teste antigo | Como ficou |
|---|---|
| Entrada, segurança e rascunho (claro e escuro) | "Eu mesmo monto" nas Boas-vindas leva às Divisões; o nome do treino fica ao sair do Montar e voltar; a folha de segurança abre sem nada marcado e só salva depois de marcar; as metas da dieta não mudam (era o "Manter as metas atuais") |
| Gestação e transtorno (claro e escuro) | Gravidez: "Ainda não dá para montar seu plano", "Na gravidez, o treino muda…", sem links, Salvar apagado; transtorno: o aviso de hoje e o limite de 4 dias ("Escolha até 4 dias de treino por semana." com "Mudar os dias") |
| Busca, edição e ordem | Busca sem resultado: "Nenhum exercício encontrado."; filtro Peito; treino vazio barra o salvar ("Treino B ainda não tem exercícios."); séries vão de 1 a 12 (o botão para no 12); repetições mudam na pílula; ordem por "Mover para baixo" e pela alça de arrastar; sair e voltar mantém tudo |
| Aplica três dias e desfaz (claro e escuro) | 3 treinos com nomes próprios, exercícios em cada um, Revisão com "Séries por semana", salvar com "Nenhuma dessas": 3 treinos na ordem, 3 dias de academia; Desfazer devolve plano, rotina, metas e histórico |
| Idade abaixo de 14 bloqueia | A idade é a pergunta 5: 13 anos → "Ainda não dá para montar seu plano", "Abaixo dos 14 anos", sem links e sem Começar; nada gravado |
| Produção padrão: Eu mesmo monto leva às Divisões | Igual, agora sem condição de build |

### Outros specs

| Spec | Teste | Como ficou |
|---|---|---|
| `hoje-livre-atalhos` | O voltar do celular recua um passo, sem guardar a saúde | Na pergunta 6, "Nenhuma dessas" → pergunta 7 → voltar: pergunta 6, ainda marcada; nada de saúde no histórico nem no armazenamento; voltar até a pergunta 1 e mais uma vez: Boas-vindas |
| `hoje-livre-atalhos` | Assistente offline, do precache | Igual, abrindo a pergunta 1 nova sem internet |
| `instalar-primeiro` | "Continuar no navegador" → Boas-vindas | Igual; a ida e volta passa pelas perguntas novas |
| `v2-t2` | "Montar meu plano" abre as perguntas e "Voltar" volta | Igual, com "Pergunta 1 de 8" |
| `v2-jornada` | Jornada completa | Agora com as 8 perguntas e o Plano pronto |

Coberto também por `tests/e2e/v2-t3.spec.ts`: o bloqueio por gravidez e por 13 anos (teste 4), o retomar (teste 6), o "Pular" das perguntas 7 e 8 (teste 5) e o caminho do motor com liberação médica (teste 3).

## Peso do app

- Carga inicial (gzip): JavaScript 174,1 KB de 205, CSS 20,9 KB de 26. Igual à T2: as perguntas chegam sob demanda.
- Total: JavaScript 313,3 KB de 340, CSS 38,6 KB de 40.
- Maior chunk sob demanda: o do assistente, com 15,1 KB de 20 (JS) e 2,9 KB de 4 (CSS).
- Sem dependências novas.

## Resultado dos testes

- **Unidade:** 1.546 testes passando, entre eles 11 de `primeiroAcesso`:
  - de onde sai o plano;
  - a semana com jiu-jitsu e vôlei;
  - PPL de 6 dias e Full body de 3;
  - a troca do Leg press com a mesma prescrição;
  - "Não achei troca";
  - gravar com data, atividades e perfil.
- **Playwright** (`npx playwright test`: antigos, v2 e visuais): 306 passando, 0 falhando e 3 pulados (309 testes, os mesmos da T2: os 8 do "Eu mesmo monto" que eram pulados agora rodam). Os 3 são de `lembretes-push`, que dependem da configuração do servidor de push e já eram pulados; nenhum novo.
- **`npm run test:v2`:** visuais e e2e da T1, da T2 e da T3, todos passando.
- **Visuais da T1 e da T2:** continuam abaixo de 8%.
- **`npm run check`:** todas as etapas passam neste Windows, menos o teste do `server/`. Ele falha só aqui, por fim de linha CRLF em `server/wrangler.toml`; era assim antes, e `server/` não foi tocado. Como o `check` para nessa etapa, rodei as outras uma a uma.
- **Dois defeitos achados pelos testes antigos e corrigidos:**
  - o título do Plano pronto não recebia o foco depois de "Montando seu plano…";
  - pelo caminho da divisão, idade, altura e peso não iam para o Perfil (pelo motor iam), e o refazer abria sem eles.

## Jornada completa (app vazio)

`JORNADA=t3 npm run test:jornada`. As capturas estão em `docs/handoffs/v2/jornada-t3/`, de 01 a 18. O caminho:

1. Boas-vindas;
2. as 8 perguntas: Recomposição, Intermediário, 4 dias com jiu-jitsu na quarta e vôlei no sábado, academia, 27 anos, "Nenhuma dessas", sem dor, sem lactose;
3. Plano pronto;
4. Começar;
5. Início;
6. aba Treino, Divisões prontas e Detalhe;
7. Começar treino, 1 série, descanso, concluir e resultado.

| Captura | O que é | Quando muda |
|---|---|---|
| 01 Boas-vindas | Tela nova (r2/03) | — |
| 02 a 09 Perguntas 1 a 8 | Telas novas (r6/01 a 08) | — |
| 10 Plano pronto | Tela nova (r6/09): "Upper / Lower + esporte", 4 treinos, jiu-jitsu e vôlei na semana | — |
| 11 Início | Tela nova (r2/01). O plano começa na próxima segunda, então o cartão mostra "Primeiro treino" e "Começar o plano hoje" | — |
| 12 a 14 Aba Treino, Divisões e Detalhe | Telas da T1, com os 4 treinos do JSON | — |
| 15 Execução | Tela da R1, com os ajustes da T2 | — |
| 16 a 18 Descanso, concluir e resultado | Telas da R1 (não fazem parte das rodadas T1 a T3) | Depois |

## Como testar

1. Rode `npm run build` e depois `npm run preview`. Abra `http://127.0.0.1:4173/Projeto-Treino/` no celular ou com a janela estreita, numa janela anônima (app vazio).
2. Toque em "Montar meu plano". Responda: Recomposição, Intermediário, 4 dias, 45–60 min, Jiu-jitsu (quarta) e Vôlei (sábado), Academia, 27 anos, 71,2 kg, 1,78 m, "Nenhuma dessas", "Não sinto dor".
3. O Plano pronto deve dizer "Upper / Lower + esporte", com jiu-jitsu e vôlei na semana. Toque em "Começar".
4. Na aba Treino, os 4 treinos (Upper A, Lower A, Upper B, Lower B) com os números do JSON.
5. Feche o app no meio das perguntas e abra de novo: ele volta onde você parou.
6. Teste também: marque "Tenho uma condição de saúde". Sai o plano leve de hoje, com os avisos e a confirmação do médico.
