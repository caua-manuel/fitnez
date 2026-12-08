# 018. Plano manual no assistente

30/11/2026. Implementado para testes locais. A ativação em produção e a revisão profissional ficam com o dono.

## Decisões

- O assistente oferece **Eu mesmo monto** quando `MANUAL_PLAN` está ativa. A opção abre o fluxo por `import()`. A chave é ativa no desenvolvimento ou num build com `VITE_MANUAL_PLAN=1`. O build padrão oculta a opção.
- `src/domain/manualPlan.ts` mantém o rascunho e converte a prescrição. `manualFeedback.ts` usa as faixas existentes e os sete textos da especificação. `manualSafety.ts` reaproveita bloqueios, avisos, liberação médica, experiência efetiva e tetos do assistente.
- Em perfis com início leve, a seleção usa os exercícios elegíveis do catálogo do assistente. A idade informada, o objetivo da dieta e as marcações passam pelas regras existentes. O fluxo bloqueado mostra a orientação do assistente.
- `src/application/manualPlan.ts` aplica o plano e a rotina em uma gravação. A rotina usa o distribuidor existente. O rascunho e a confirmação de liberação ficam em memória. A revisão dos dados antes da gravação impede substituir alterações feitas em outra aba.
- São usados `Plan`, `sess`, `order`, `sched` e `StoredAnswers` atuais. Cada ocorrência recebe ID próprio para permitir séries distintas, preservando a referência de ilustrações e guias quando o ID de origem permite. Os treinos registrados continuam associados aos IDs anteriores. O mesmo desfazer do assistente restaura plano, rotina e metas.
- A dieta usa o cálculo existente se a pessoa pedir metas e fornecer os dados necessários. Pular essa opção preserva as metas gravadas. O cardápio permanece disponível.
- O JS inicial ficou em 186,5 KB gzip e o chunk manual em 9,62 KB gzip. O chunk fica fora da lista de scripts iniciais nos dois builds. O precache segue a política offline do app.

## Pendências do dono

- Revisão profissional dos avisos, faixas e uso em perfis com início leve.
- Decisão sobre ativar `VITE_MANUAL_PLAN=1` em produção após a revisão.

## Revisão da T1 do redesenho v2 (05/12/2026)

- O botão **Eu mesmo monto** do assistente agora fecha o assistente e abre a tela Divisão (`#treino/divisoes`). O fluxo antigo (perguntas de nível, dias e dados em `src/features/assistente/manual/`) deixou de ser usado; os arquivos ficam no repositório até o dono autorizar a remoção.
- A chave `MANUAL_PLAN` continua com a mesma regra de ativação e passa a controlar só esse botão. As telas novas (Divisão, Prévia, Criar, Montar, Biblioteca, Semana e Revisão) ficam na aba Treino para todos.
- A gravação segue o mesmo caminho: `applyManualPlan`, com a folha de segurança (mesmas opções e textos do assistente) e o mesmo desfazer. A dieta não é recalculada nesse caminho (`dietRequested: false`).

## Revisão da T2 do redesenho v2 (05/12/2026)

- A chave `MANUAL_PLAN` passa a ser ligada sempre (decisão do dono, R2 seção 4). O `VITE_MANUAL_PLAN` do build deixa de mudar o app; o workflow de publicação pode continuar com ele sem efeito.
- A tela Boas-vindas nova (html/r2/03) mostra **Eu mesmo monto** como cartão de opção, ao lado de **Montar meu plano** e **Ver plano de exemplo**. Ele fecha o assistente e abre `#treino/divisoes`.
