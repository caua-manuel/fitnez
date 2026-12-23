# ADR 028 — Primeiro acesso em duas telas

Data: 23/12/2026. Status: implementada. Altera as ADRs 008 e 023. Issue: #34.

## Contexto

Chegar ao Início custava 27 toques e 3 campos digitados. Um amigo precisa ver valor antes de responder a um questionário.

## Decisão

- As Boas-vindas começam por duas escolhas: o que a pessoa faz na semana e quantas vezes está bom para ela. São 5 toques, sem digitar.
- **O app funciona sem plano.** Início marca atividades; Treino e Dieta convidam a montar, sem mostrar nada de exemplo.
- As 8 perguntas aparecem quando a pessoa pede treino ou cardápio. **As de segurança continuam obrigatórias antes de gerar qualquer plano**; nada nelas mudou.
- "Montar meu plano", "Eu mesmo monto", o plano de exemplo e "Já tenho um backup" continuam nas Boas-vindas.
- Quem já usa o app não vê o primeiro acesso e fica com a meta 5.

## Dados

Campo opcional `settings.semana`: `{ metas: [{ de, n }], atividades, esporte? }`.

- Cada meta vale a partir de uma segunda-feira, de 1 a 7. Mudar a meta não altera semanas passadas.
- `atividades` diz quais botões aparecem. As da rotina do plano continuam aparecendo.
- Sem plano, os treinos de exemplo e a rotina saem do estado; o catálogo de exercícios fica, para o treino livre.
- "Academia" sem plano é guardada como treino livre feito, sem séries.
- A versão do estado continua 3. Backup sem o campo importa igual.
