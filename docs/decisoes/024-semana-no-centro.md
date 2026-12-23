# ADR 024 — A semana no centro, no lugar da ofensiva

Data: 22/12/2026. Status: aprovada pelo dono. Issue: #22.

## Contexto

A ofensiva contava dias planejados e zerava na segunda falta da semana. Ela só aceitava a atividade agendada para aquele dia, então jiu-jitsu fora da agenda não valia. O Treino concluído e a Evolução mostravam outra conta, "semanas seguidas", que também zerava e só via academia.

## Decisão

- Uma conta só, em `src/domain/semanaAtividades.ts`: dias com atividade, de segunda a domingo.
- Vale treino concluído (do plano ou livre), jiu-jitsu, vôlei e outro esporte, em qualquer dia. Treino só aberto não vale.
- No máximo 1 por dia para a meta. As demais atividades do dia continuam registradas.
- Meta de 5, igual para todos por enquanto.
- Nada zera e nada fala de falta. Ao chegar a 5, aparece "Semana feita."; passar disso não gera número maior.
- A mesma conta aparece no Início, no Treino concluído, na Evolução do Frango e no Perfil.

## Consequências

- Saem a ofensiva, o escudo, a maior ofensiva e as "semanas seguidas", com o código que só servia a eles.
- **O formato guardado não muda.** A conta sai de `workouts` e `acts`; backups antigos funcionam.
- **Frango (issue #33, 23/12/2026):** cresce com as semanas em que a meta foi alcançada. Semanas anteriores a 28/12/2026 valem pela regra antiga ou pela nova, então nenhum estágio diminui na troca. Os limites continuam 2, 6 e 12 semanas, **pendentes da aprovação do dono**.
- O fim das 12 semanas do plano não diz mais que a pessoa "completou" algo: mostra quantas semanas ela alcançou.
- A escolha da meta por pessoa fica para a issue #34.
