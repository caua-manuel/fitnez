# R2 · Início, aba Treino e ofensiva

Pré-requisito: tag `redesenho-r1.1-ok`.

| Imagem e HTML (`telas/r2/`, `html/r2/`) | Tela |
|---|---|
| `01-Inicio` | Início, dia de treino |
| `02-InicioDescanso` | Início, dia de descanso |
| `03-BoasVindas` | Primeira vez (porta de entrada do primeiro acesso, R6) |
| `04-MeusTreinos` | Aba Treino |
| `05-DetalheTreino` | Detalhe do treino |
| `06-EditarTreino` | Editar treino |

Siga a "Fidelidade ao desenho" e a "Regra das funções" do `PLANO.md`.

## 0. Correções da R1 encontradas no navegador do dono (fazer primeiro)

1. **A barra do treino aberto cobre o conteúdo.** No Início, o botão "Continuar treino" fica atrás dela; na aba Treino, o fim da lista também. Toda página com barra de abas precisa de espaço embaixo igual à altura da barra de abas, mais a altura da barra do treino quando ela aparece. Teste e2e: com treino aberto, o último elemento de cada aba pode ser tocado.
2. **Início e barra se contradizem.** Com treino aberto, o Início dizia "1º exercício: Puxada" e a barra dizia "exercício 2 de 11". No Início novo (seção 2), o cartão "Hoje" usa a mesma fonte de dados da barra (`sessionFlow`): mostra o exercício atual e "Continuar treino".
3. **Textos que saíram do desenho na Execução:** retire "Os números em cinza são a sugestão…" (a explicação passa para a folha "Como fazer", seção nova "Como registrar") e o link "Dicas do exercício" (as dicas já estão em "Como fazer").
4. **O botão "Concluir série" rola com a página.** No desenho ele fica preso no rodapé, sempre visível, com o conteúdo rolando por trás (sem cobrir: deixe espaço embaixo do conteúdo).

## 1. Ofensiva (domínio novo, com teste)

Crie `src/domain/ofensiva.ts` e `tests/unit/ofensiva.test.ts`. Nada é guardado: tudo é calculado do histórico.

- **Dia planejado:** dia em que a rotina (`settings.sched`) tem treino de academia ou atividade fixa (jiu-jitsu, vôlei, corrida, outro esporte), a partir da data de início do plano.
- **Dia cumprido:** o treino daquele dia com `status: 'done'`, ou a atividade marcada (`acts`). Um treino feito num dia sem plano também conta como cumprido (e soma).
- **Dia livre ou de descanso:** não conta e não quebra.
- **Ofensiva atual:** quantos dias cumpridos seguidos, contando para trás a partir de hoje. Hoje ainda não cumprido não quebra.
- **Escudo:** cada semana (segunda a domingo) tem 1 escudo. O primeiro dia planejado não cumprido da semana gasta o escudo e não quebra a ofensiva (também não soma). O segundo quebra (volta a 0).
- **Maior ofensiva:** o maior valor já alcançado, calculado do histórico.
- Funções: `ofensiva(input) → { atual, maior, escudoDisponivel, hojeConta: boolean, semana: EstadoDia[7] }`, em que `EstadoDia` é `feito | hoje | planejado | livre | protegido | perdido`.
- Testes: semana perfeita; descanso no meio; uma falta (escudo); duas faltas; treino extra num dia livre; virada de semana; início do plano no meio da semana; atividade fixa feita.

## 2. Início, dia de treino (`01-Inicio`)

De cima para baixo, como no HTML:
- Data ("Quinta, 4 de dezembro"), saudação "Bora, <nome>" (nome do Perfil; sem nome: "Bora!") e a pílula da ofensiva (chama `flame-ink` + número). Tocar na pílula abre Evolução do Frango (R4; até lá, Evolução).
- **Faixa "Atualização disponível"** (quando `usePwa().updateAvailable`): texto "Leva 2 segundos. Seus dados ficam." e o botão "Atualizar" (`applyUpdate`). Fica visível enquanto houver atualização: o dono pediu que não suma. Tire o "Agora não" da faixa do Início.
- Semana em bolinhas, com os estados da ofensiva: feito (cheio `brand`), hoje (contorno `flame-ink`), planejado (contorno), livre (tracejado), protegido (ícone de escudo pequeno), perdido (contorno `ink-muted`).
- **Cartão "Hoje"**: nome do treino, "6 exercícios · cerca de 50 min", grupos trabalhados, miniaturas dos 3 primeiros exercícios e o botão "Começar treino" (ou "Continuar treino" com o exercício atual, item 0.2). Em dia de atividade fixa, o cartão mostra a atividade e a ação que já existe ("Fiz a aula"), com a sensação do jiu-jitsu que já existe. Dois treinos no dia: os dois, um abaixo do outro, como hoje.
- **Três cartões de resumo:** Peso (última medida e minigráfico das últimas; toque abre Evolução), Água (litros do dia de X L e botão "+" que soma 500 ml, a unidade que o app já guarda; o texto mostra "+ 500 ml" onde o desenho diz 250) e Calorias (anel, "1.180 de 2.300" e "Faltam o lanche e o jantar"; toque abre a Dieta).
- Barra de abas flutuante do desenho (cartão branco com raio de 32px e item ativo em `brand-soft`), com os ícones novos. Ela vale para o app inteiro.
- O que existe hoje no Início e não aparece no desenho continua, abaixo dos cartões: instalar o app, observação da aula, aviso de sono e afins (Regra das funções).

## 3. Início, dia de descanso (`02-InicioDescanso`)

- Saudação "Dia de recarregar", pílula da ofensiva e semana.
- Cartão com o Frango `descansando`, "Hoje é dia de descanso" e "O músculo cresce no descanso. Sua ofensiva continua."
- Botões: "Treinar hoje" (abre a escolha de treino que já existe: um do plano ou treino livre). O botão "Alongar 10 min" do desenho **não entra**: o app não tem rotina de alongamento. Registre no relatório.
- Cartão "próximo treino": dia da semana, nome e número de exercícios.

## 4. Boas-vindas (`03-BoasVindas`)

Substitui a tela de boas-vindas do assistente. Frango `acenando`, "Oi! Eu sou o Frango.", o texto do desenho e três opções:
- "Montar meu plano" → primeiro acesso (R6; até a R6, o assistente atual);
- "Eu mesmo monto" → Escolher a divisão (R5; até a R5, o fluxo manual atual). **A chave `MANUAL_PLAN` passa a ser ligada sempre** (decisão do dono). Atualize a ADR 018;
- "Ver plano de exemplo" → a demonstração que já existe.
A tela de instalar antes do assistente (iPhone) continua antes desta, como hoje.

## 5. Aba Treino (`04-MeusTreinos`)

- Título "Treino" e segmentado "Meu plano | Biblioteca" (a Biblioteca já existe).
- Cartão "Sua semana · N treinos": dias com o nome curto do treino ("Sup A", "Pern B") ou "–".
- Um cartão por treino do plano: nome, quando foi feito por último ("Hoje", "há 3 dias", "sexta passada"; nunca feito: "ainda não feito"), três miniaturas e "6 exercícios · 50 min". Toque abre o Detalhe.
- No fim: "Treino livre" e "Eu mesmo monto" (→ Escolher a divisão, R5).
- O que existe hoje (linha do tempo das 12 semanas, novo treino, status por dia) continua acessível: a lista por semana vai para um link "Ver as 12 semanas" no fim da aba.

## 6. Detalhe do treino (`05-DetalheTreino`)

Voltar, "Editar" no canto, nome, chips "6 exercícios", "cerca de 50 min" e "semana 3 de 12". Lista numerada com miniatura, nome, "4 × 6 a 8" e, à direita, a carga sugerida para hoje (a sugestão que o app já calcula; sem histórico: "–"). Texto "A carga ao lado é a sugestão para hoje." e o botão fixo "Começar treino". O RIR da semana entra na linha dos chips ("parar com 3 sobrando").

## 7. Editar treino (`06-EditarTreino`)

Campo do nome. Um cartão por exercício com miniatura, nome, alça de arrastar, botão de mais opções (trocar, remover: as funções que já existem) e dois controles "−  N  +" para Séries e Reps. As reps andam pelas faixas que o editor já usa. "+ Adicionar exercício" abre a Biblioteca (R5). "Avançado: descanso e semanas" abre o que o editor atual tem de descanso e de séries por bloco. Rodapé: "Cancelar" no topo e "Salvar" fixo embaixo. As regras e os limites do editor atual continuam valendo.

## 8. Testes

- Unidade: `ofensiva.ts` (seção 1) e a frase "há N dias".
- e2e: `redesenho-r2.spec.ts`: faixa de atualização aparece e chama a atualização; dia de treino × descanso; "+" da água soma e aparece na Dieta; cartão Hoje continua o treino aberto; barra não cobre nada; aba Treino abre o Detalhe, o Editar salva e o Detalhe mostra a mudança.
- Conferência lado a lado das 6 telas, nos dois temas.

Tag: `redesenho-r2-ok`.
