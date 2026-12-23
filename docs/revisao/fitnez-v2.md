# Fitnez V2: a semana no centro (Fase 4)

**Aprovada pelo dono em 22/12/2026**: as duas entregas, no máximo 1 atividade por dia na meta e três dados novos, só no aparelho. As fatias 1 a 14 são as issues #22 a #35, na mesma ordem. Base: [auditoria](fitnez-auditoria.md) e [diagnóstico](fitnez-diagnostico.md).

## Promessa

**Abra, veja o que cabe hoje e feche sua semana.**

## Ritual diário

| Momento | O que você faz | Tempo |
| --- | --- | --- |
| Uma vez por dia | Responde "E hoje?" | 5 segundos |
| Antes do treino | Aceita a sugestão ou troca | 10 segundos |
| Durante | 1 toque por exercício | 1 minuto no total |
| Depois | Lê uma frase com o que mudou | 10 segundos |
| Antes de comer | Olha as opções da próxima refeição | 10 segundos |

Os tempos são metas a conferir no teste, não medições.

## Tela principal (ux-architect)

Responde a uma pergunta: **o que faço agora?**

```
 Terça, 22 de dezembro
 Sua semana            3 de 5
 [halter][kimono][halter][ ][ ]

 ┌────────────────────────────┐
 │ E hoje?                    │
 │ Lower                      │
 │ Parado há 8 dias.          │
 │ ( Começar treino )         │
 │ Trocar          Hoje não   │
 └────────────────────────────┘
 Fiz outra coisa:
 [Jiu-jitsu] [Vôlei] [Ontem…]
 Amanhã:
 [Academia] [Jiu-jitsu] [Não]

 ┌────────────────────────────┐
 │ Próxima: Almoço            │
 │ [Arroz, feijão e frango]   │
 │ [Macarrão com carne]       │
 │ [Comi fora]                │
 └────────────────────────────┘
```

**Ordem fixa.** Treino aberto vem primeiro ("Continuar treino"). Depois "E hoje?". Depois a próxima refeição. Com o dia respondido, o cartão encolhe e a refeição sobe.

### Estados do "E hoje?"

| Estado | O que aparece | O que grava | Como desfaz |
| --- | --- | --- | --- |
| Sem resposta | Sugestão, "Começar treino", "Trocar", "Hoje não" | Nada | |
| Em andamento | "Continuar treino" | O treino aberto, como hoje | Cancelar treino |
| Fiz | Cartão pequeno: "Lower feito" | Treino concluído ou atividade marcada | Desmarcar |
| Hoje não | Cartão pequeno: "Fechado. Até amanhã." | Resposta do dia | Tocar no cartão |

**"Vou fazer" é a resposta de amanhã.** Quem escolhe na véspera vê a atividade no lugar da sugestão: "Hoje: jiu-jitsu", com o botão "Fiz". "Amanhã" é o que atende o dia em casa, o ponto fraco do diagnóstico.

### Como a semana conta

- Vale treino concluído (inclusive livre), jiu-jitsu, vôlei ou outro esporte. Treino só aberto não vale.
- **No máximo 1 por dia** para a meta. As duas atividades ficam registradas.
- A semana vai de segunda a domingo. Mudar a meta não altera semanas passadas.

### Como o app escolhe o treino

1. Começa pelo treino do plano **concluído** há mais tempo.
2. Aplica a regra de pernas que já existe: nunca em dias seguidos nem na véspera de outra atividade.
3. Mostra **uma** sugestão com o motivo.

| Caso | O que faz |
| --- | --- |
| Nenhum treino feito ainda | Segue a ordem do plano |
| Empate | Segue a ordem do plano |
| A regra tira todos | Não sugere academia; oferece as outras atividades e "Hoje não" |
| Sem plano | Mostra as atividades e "Montar um treino" |

As séries e cargas continuam vindo da semana do plano em que você está, como hoje.

**Tempo e cansaço: o dono decidiu não fazer (23/12/2026).** Cortar sempre pelo fim da lista faria os últimos exercícios nunca acontecerem. A regra precisa de quem cuida do conteúdo de treino. "Trocar" e "Terminar" resolvem.

**Tocar numa refeição** registra e é opcional. Nada diz "falta".

**Sai do Início:** ofensiva, calorias, peso e água. Continuam em Evolução e Dieta, menos a ofensiva.

## Modo academia

```
 Lower                    12:40
 ┌────────────────────────────┐
 │ Agachamento      40 kg     │
 │ 3 × 8              ( ✓ )   │
 ├────────────────────────────┤
 │ Stiff            30 kg     │
 │ 3 × 10             ( ✓ )   │
 └────────────────────────────┘
 [ Descanso ]     [ Terminar ]
```

- **✓ grande, de 64 px:** "fiz como sugerido". Grava todas as séries do exercício.
- **Tocar no nome** abre − e + para carga e repetições, sem teclado.
- **"Fiz mais"** fica no exercício até o treino terminar e soma 1 repetição por série, até o topo da faixa. Sem isso a carga nunca sobe.
- **Aquecimento** não é gravado pelo ✓; só séries de trabalho.
- **O último ✓ não encerra o treino.** Quem encerra é "Terminar", para dar tempo de corrigir.
- **Descanso só quando você pede.** Fica numa faixa, não toma a tela.
- **Sem internet, tela acesa e retomada:** reaproveita o que já funciona.
- **Série por série** continua disponível, no menu do treino.

**Toques num treino de 9 exercícios:** hoje, 70 (medido). Na V2, de 11 a 20 (projetado): começar, 9 exercícios e terminar, mais 1 por exercício em que você fez mais. Trocar a carga soma cerca de 3.

Na primeira vez de um exercício não há carga sugerida: o ✓ abre o ajuste.

## Aparência e personalidade (ui-designer e whimsy-injector)

- Usa os tokens de `DESIGN.md`: azul só na ação principal, lima para "feito", contraste AA e alvo mínimo de 48 px.
- **5 marcas com ícone e texto**, para não depender de cor.
- **O Frango reage, nunca cobra.** Ele cresce com semanas alcançadas e nunca encolhe.

| Momento | Frase |
| --- | --- |
| Hoje não | "Fechado. Até amanhã." |
| Quinta marca | "Semana feita." |
| Semana de 2 | "2 nesta semana. Segunda começa outra." |
| Volta após sumir | "Bom te ver. O último foi Upper A. Quer retomar por ele?" |
| Exercício mais pesado que da última vez | "Stiff: 2,5 kg a mais que da última vez." |

Proibido: "falta só 1", "não perca", "você sumiu", mascote triste por ausência.

## Primeiro dia

1. **Tela 1:** "O que você faz na semana?" Academia, jiu-jitsu, vôlei, corrida, outro.
2. **Tela 2:** "Quantas vezes por semana está bom para você?" Cada amigo escolhe o próprio número.
3. **Semana pronta para usar.** Já dá para marcar o que fez.

São cerca de 5 toques (projetado), contra 27 hoje. As perguntas de treino e dieta só aparecem quando a pessoa pede um treino ou um cardápio. **As perguntas de segurança continuam obrigatórias antes de gerar qualquer plano.**

O Início continua personalizável: esconder comida, trocar as atividades e mudar a meta.

## Lembretes

| Lembrete | Quando | Exemplo |
| --- | --- | --- |
| Treino | No horário escolhido; se for à noite, fala de amanhã | "Lower está parado há 8 dias. A lista já está pronta." |
| Comida | No horário escolhido | "Almoço: arroz com frango ou macarrão com carne?" |
| Semana | 1 vez por semana | "2 academias, 1 jiu-jitsu e 1 vôlei. Lower ficou para a próxima." |

- **Todos desligados no começo.** Primeiro só o de treino; os outros depois do teste.
- **Máximo de 2 por dia**, mais o semanal.
- **Respondeu "fiz" ou "hoje não"?** O aviso de treino daquele dia não chega, desde que o app tenha tido internet para avisar o servidor.
- **Uma semana sem abrir o app?** Os avisos pausam sozinhos. Na volta, o app pergunta se quer retomar.
- **Desligar:** Perfil, 1 toque por lembrete.

### Privacidade (privacy-engineer)

O Worker `fitnez-push` já é separado do Capi, com chaves VAPID e armazenamento próprios. Muda isto no servidor:

| Dado no servidor | Hoje | V2 |
| --- | --- | --- |
| Endereço de notificação, fuso e horários | Sim | Igual |
| Tipo de lembrete | Treino e comida | Mais o semanal |
| "Sem avisos até tal data" | Não | **Novo.** Só a data, sem o motivo |
| Última atualização | Só ao mudar a configuração | A cada dia em que o app abre com lembrete ligado |

- Os textos continuam sendo montados no aparelho. Treino e comida não saem dele.
- As duas mudanças permitem ao servidor saber em que dias o app foi aberto. É pouco, mas é novo: o texto do Perfil precisa dizer isso, com a aprovação do dono.
- Desligar o último lembrete apaga a inscrição. Sem atualização por 60 dias, ela também some.
- **Atenção:** o endereço público do Worker mostra o nome da conta Cloudflare, que cita o outro projeto. Dados e chaves são separados; o nome, não.

## Métricas só suas (product-manager)

Ficam no aparelho, em Evolução, e entram no seu backup.

| Métrica | Para quê |
| --- | --- |
| **Semanas alcançadas nas últimas 12** | O resultado de 90 dias: 9 de 12 |
| Dias em que abriu, e se veio de aviso | Responde "abri sem lembrar?" |
| Treinos concluídos por mês | Contexto |

## Impacto técnico

**Reaproveita:** registros por dia, carga sugerida, registro com 1 toque por série, modo sem internet, Frango, cardápio, Worker de lembretes e troca de exercício.

**Conta a semana sem mudar dados.** Academia, jiu-jitsu, vôlei e outro esporte já são guardados por dia.

**Campos novos e opcionais**, com validação e teste de backup antigo:
- resposta do dia ("vou" ou "hoje não") e cansaço informado;
- meta semanal e atividades escolhidas;
- dias em que o app abriu.

**"Comi fora" sem calorias** já pode ser reconhecido pelos dados atuais. Muda só como aparece e como soma.

| ADR nova | Decide |
| --- | --- |
| 024 | Semana como centro; aposenta a ofensiva |
| 025 | Registro por exercício e o "Fiz mais" |
| 026 | Campos novos: resposta do dia, meta e aberturas |
| 027 | Lembretes específicos e pausa (altera a 017) |
| 028 | Primeiro acesso em duas telas (altera a 008 e a 023) |

**Peso do app:** o orçamento atual é apertado, principalmente no CSS. Trocar telas em vez de somar.

## Teste de 7 dias

**Critério único: abri sem lembrar?** Passa se, em pelo menos 5 dos 7 dias, você abriu por conta própria. Só conta o dia em que respondeu "E hoje?", inclusive com "hoje não". Abrir para mostrar ou conferir o app não conta.

- Lembretes **desligados** nos 7 dias.
- **Primeiro use uma semana, depois meça a seguinte.** Isso tira o efeito de novidade.
- Sem mudança de tela durante a medição.
- O app registra os dias. Você só confere no fim.

O teste mede se você volta sozinho. Uma semana não prova hábito; quem prova é o 9 de 12.

| Resultado | Próximo passo |
| --- | --- |
| Passou | Seguir a entrega 2 na ordem |
| Falhou fora de casa | Modo academia primeiro |
| Falhou em casa por esquecimento | Lembretes primeiro |
| Falhou em casa por sono ou trabalho | Rever meta e horário, sem programar |

## Entregas (sprint-prioritizer)

Toques contados com o Início aberto. Tamanho: P, M ou G.

### Entrega 1: antes do teste

| Nº | Fatia | Tamanho | Depende | Aceite |
| --- | --- | --- | --- | --- |
| 1 | Sua semana no lugar da ofensiva | M | | Um treino e um vôlei em dias diferentes mostram 2 de 5, com 0 toque |
| 2 | "Fiz outra coisa", hoje ou ontem | M | 1 | Jiu-jitsu de hoje entra em 1 toque; o de ontem, em 2, sem alterar hoje |
| 3 | "E hoje?" com sugestão e motivo | M | | O treino mais parado aparece; começa em 1 toque e troca em 2 |
| 4 | "Hoje não" e "Amanhã" | M | 3 | 1 toque cada; a escolha continua ao reabrir e aparece no dia seguinte |
| 5 | Registrar os dias de abertura | M | 4 | Abrir 2 vezes conta 1 dia; o total aparece em até 2 toques; backup antigo importa |

### Entrega 2: depois do teste

| Nº | Fatia | Tamanho | Depende | Aceite |
| --- | --- | --- | --- | --- |
| 6 | 1 toque por exercício | G | | 9 exercícios com carga conhecida ficam gravados em 11 toques |
| 7 | − e + de carga, e "Fiz mais" | M | 6 | 1 toque soma 1 repetição por série, até o topo da faixa |
| 8 | "Comi fora" sem estimativa | M | | 1 toque na Dieta aberta registra, sem mostrar 0 kcal |
| 9 | Próxima refeição no Início | M | 8 | As opções aparecem com nome de prato em 0 toque; registrar custa 1 |
| 10 | Lembrete que não morre em 60 dias | P | | Abrir o app com lembrete ligado renova a inscrição, em 0 toque |
| 11 | Lembretes específicos, com pausa | G | 4, 10 | "Hoje não" com internet evita o aviso do dia |
| 12 | Frango por semanas alcançadas | M | 1 | Nenhum estágio diminui na troca |
| 13 | Primeiro acesso em duas telas | G | 1 | Semana pronta em cerca de 5 toques |
| 14 | Tempo e cansaço na sugestão | M | 3 | **Não será feita** (decisão do dono, 23/12/2026) |

**O que pesa no código:** `ultimoFeito` conta treino só aberto como feito, e a sugestão não pode herdar isso. `toggle`, em `Executar.tsx`, grava uma série, abre o descanso e encerra o treino na última. Mudar o Início exige novas imagens de referência no teste visual.

## Fora da V2

Lojas, contas, nuvem, ranking entre amigos, contagem automática de calorias, integração com relógio e novas prescrições de treino ou dieta.
