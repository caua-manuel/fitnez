# R6 · Primeiro acesso (as perguntas)

Pré-requisito: tag `redesenho-r5-ok`.

O assistente de hoje (`src/features/assistente/`) já faz as perguntas e monta o plano com regras de segurança. Esta rodada **troca as telas, não as regras**: as respostas continuam sendo o mesmo `OnboardingAnswers`, a geração e os bloqueios continuam os mesmos, e os textos de saúde e segurança são os que o app já usa.

| Imagem e HTML (`telas/r6/`, `html/r6/`) | Pergunta | Campo |
|---|---|---|
| `01-Q1Objetivo` | Objetivo | `goal` |
| `02-Q2Experiencia` | Há quanto tempo treina | `experience` |
| `03-Q3Dias` | Dias, tempo e outras atividades | `daysPerWeek`, `duration`, `activities` |
| `04-Q4Local` | Onde treina e aparelhos a evitar | `place`, `equipment` (casa) e `evitar` (novo, só em memória) |
| `05-Q5Corpo` | Idade, peso, altura, sexo e rotina | `body` |
| `06-Q6Saude` | Segurança (sem Frango) | `safety` |
| `07-Q7Dores` | Dores (sem Frango, com Pular) | `pains` |
| `08-Q8Dieta` | Dieta (com Pular) | `food` |
| `09-PlanoPronto` | Plano pronto | resultado |

## Regras gerais

- Barra de progresso "N de 8" em segmentos. Voltar no topo. O botão "Continuar" só habilita quando a pergunta obrigatória tem resposta. Q7 e Q8 têm "Pular".
- **Frango:** aparece em Q1, Q2, Q5 e Q8, pequeno, como no HTML. **Nunca** em Q6 e Q7.
- Respostas guardadas como hoje (o assistente atual já guarda o progresso). Fechar o app no meio e voltar retoma na mesma pergunta.

## Por pergunta

- **Q3:** os chips de atividade são Jiu-jitsu (`luta`), Corrida (`corrida`), Futebol, Vôlei e Yoga (`esporte`, com `label`), além de Nenhuma. Ao marcar uma atividade, aparece logo abaixo dela a escolha de dias (S T Q Q S S D), porque o distribuidor de dias precisa disso. O desenho não mostra essa parte: use o estilo das pílulas de dias da própria tela. Use a nota do desenho.
- **Q4:** academia, em casa com equipamento (abre a escolha de equipamento que já existe) e em casa sem nada. "Evitar algum aparelho" só aparece para academia: Barra fixa, Leg press, Polia, Smith, Nenhum. Isso vira `evitar` (só em memória, como `pains`). Ao montar o plano, cada exercício que usa um aparelho evitado é trocado pela primeira alternativa possível (alternativas do JSON da R5 ou as trocas que o app já conhece). Sem alternativa, o exercício fica e a revisão avisa: "Não achei troca para <exercício>." Isso precisa de teste.
- **Q5:** campos numéricos com teclado numérico e as validações que já existem. Sexo: Masculino, Feminino ou Prefiro não informar. O texto de privacidade do desenho continua.
- **Q6:** as cinco opções e "Nenhuma dessas" (exclusiva). O que acontece depois de cada marcação (plano mais cuidadoso, bloqueio, orientação) é **exatamente o fluxo de hoje**, com os mesmos textos e as mesmas telas de bloqueio, só com o visual novo. Não use o texto de exemplo do desenho ("Os textos finais desta tela…"): use o aviso que o assistente já mostra.
- **Q7:** as regiões do desenho e o texto de cada uma. Use as regiões que já existem em `PainRegion`. Se o desenho tiver uma região que não existe ou faltar alguma que existe, vale a lista de `PainRegion`, com o texto do desenho onde ele existir. "Não sinto dor" é exclusiva.
- **Q8:** "Quero um cardápio pronto" (liga e desliga o bloco), como você come, refeições por dia e restrições. As perguntas de alimentos de que não gosta e de whey, que já existem, ficam numa seção "Mais detalhes (opcional)" abaixo, recolhida. "Montar meu plano" gera.

## Plano pronto (`09-PlanoPronto`)

- **Que plano sai:**
  - pessoa que treina na academia, **sem nenhuma marcação** em Q6 e com 14 anos ou mais: a divisão recomendada pela regra da R5 (`recomendarDivisao`), montada pelo caminho da R5 (com segurança, desfazer e semana com as atividades);
  - todos os outros casos (casa, qualquer marcação de segurança, 60 anos ou mais, perfis com início leve): o motor de plano de hoje, sem mudança.
  - Registre essa decisão na ADR 021.
- A tela: Frango `comemorando`, "Seu plano está pronto!", cartão com o nome da divisão, "N treinos · tempo", a semana com os treinos e as atividades ("Jiu", "Vôlei"), a nota das atividades e o cartão de calorias e proteína (do cálculo de hoje; sem dados: as metas de exemplo, como hoje) com "N refeições, A, B e C" quando houver cardápio.
- Os avisos e orientações que o assistente mostra hoje no resumo continuam, abaixo, **sem Frango por perto** (regra do Frango). Neste caso o Frango sai do topo.
- Botões: "Começar" (vai ao Início) e "Ajustar a divisão" (abre a R5 com a divisão escolhida).

## Testes

- e2e `redesenho-r6.spec.ts`: o caminho completo com 4 dias + jiu-jitsu sai como Upper / Lower + esporte; 3 dias sai como Full body; marcar "condição de saúde" usa o motor de hoje e mostra os avisos de hoje; "menor de 18" e gestação seguem bloqueados como hoje; Pular em Q7 e Q8; retomar no meio; "evitar Leg press" troca o leg press.
- Os testes atuais do assistente continuam passando (ajuste só seletores).
- Conferência lado a lado das 9 telas.

Tag: `redesenho-r6-ok`.
