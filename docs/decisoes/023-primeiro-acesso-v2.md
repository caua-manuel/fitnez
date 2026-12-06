# 023. Primeiro acesso v2: as 8 perguntas e de onde sai o Plano pronto

06/12/2026. Branch `redesenho-v2`, rodada T3.

## Decisão

- As perguntas antigas do assistente (passos numerados, resumo, exemplo, "Eu mesmo monto" dentro do assistente) saem. No lugar ficam as 8 perguntas e o Plano pronto de `docs/redesenho/html/r6/` (Q1 a Q8 e 09), em `src/features/v2/primeiro-acesso/`. A Boas-vindas da T2 e a tela de instalar continuam.
- O Plano pronto tem dois caminhos (`caminhoDoPlano`, em `src/domain/primeiroAcesso.ts`):
  - **Divisão do dono:** academia, "Nenhuma dessas" na saúde, de 14 a 59 anos, plano não bloqueado. Sai a divisão recomendada da T1 (`recomendarDivisao`), com séries, repetições e RIR do JSON. O plano é gravado pelo mesmo caminho do "Eu mesmo monto" (`applyManualPlan`), com a data de início, as atividades fixas na semana e as respostas guardadas.
  - **Motor de hoje:** qualquer outro caso (casa, qualquer marcação de saúde, menor de 18, 60 anos ou mais). Sai o plano do motor atual (`applyOnboarding`), com os mesmos avisos, a mesma confirmação de liberação médica e os mesmos bloqueios de hoje.
- Na divisão do dono, os treinos entram nos dias livres pelo mesmo distribuidor do motor (`distributeTrainingWeek`): pernas longe da véspera das atividades fixas (regra de segurança da ADR 012, mantida mesmo onde o desenho mostra outra semana).
- Aparelhos marcados para evitar (Q4) e dores (Q7) trocam o exercício pela primeira alternativa do JSON e, sem ela, pela primeira troca que o app já conhece (`swap.ts`). A prescrição fica a mesma. Sem troca possível, o exercício fica e o Plano pronto avisa "Não achei troca para X.". No motor, as dores já são tratadas como hoje e os aparelhos evitados só geram o aviso.
- Aparelhos evitados, dores, marcações de saúde e sexo ficam só em memória. O progresso das perguntas (para retomar ao reabrir o app) guarda as outras respostas em `treino12:primeiro-acesso`, e "Apagar tudo" também o apaga. Ao retomar, o app volta no máximo à pergunta 5.
- Textos de saúde, avisos, números de treino e de dieta: os mesmos de hoje (`assistantText.ts`, `onboarding.ts`, `nutrition`).

## Alternativas

- Mandar todo mundo para o motor de hoje: o Plano pronto do desenho mostra a divisão do dono ("Upper / Lower + esporte"), e a especificação da T3 pede essa divisão para 4 dias com jiu-jitsu.
- Mandar todo mundo para a divisão do dono: as divisões não têm as regras de saúde, idade e casa que o motor tem. Esses casos ficam no motor.
