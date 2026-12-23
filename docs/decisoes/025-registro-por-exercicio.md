# ADR 025 — Registro por exercício

Data: 23/12/2026. Status: aprovada pelo dono em 22/12/2026. Issues: #27 e #28.

## Contexto

Um treino completo pediu 70 toques, e 33 deles só serviam para sair do descanso. O limite aceito pelo dono é 1 toque por exercício.

## Decisão

- O treino abre em **lista**: nome, séries, carga sugerida e um ✓ de 64 px por exercício.
- ✓ significa "fiz como sugerido". Cada série recebe o mesmo valor que o ✓ daquela série já gravaria (`src/domain/registroRapido.ts`). Aquecimento não entra.
- Tocar de novo no ✓ desfaz o exercício. O último ✓ não encerra o treino; quem encerra é "Terminar".
- Sem histórico, o ✓ abre o ajuste. O app nunca grava valor inventado.
- Descanso só quando a pessoa pede, numa faixa que não cobre a lista.
- "Série por série" continua no menu do treino e fica lembrado no aparelho, fora do backup. O treino livre usa sempre série por série.
- As duas telas gravam pelo mesmo código (`src/features/treino/execucao/registro.ts`).

## Consequências

- O formato guardado não muda.
- Com 9 exercícios de carga conhecida, o treino custa 11 toques, conferido em teste.
- Aceitar sempre a sugestão nunca chega ao topo da faixa, então a carga não sobe sozinha. "Fiz mais" (issue #28) resolve isso.
