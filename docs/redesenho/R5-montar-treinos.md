# R5 · Montar treinos com as divisões do dono

Pré-requisito: tag `redesenho-r2-ok`.

**É a rodada mais importante para o dono.** As seis divisões dele precisam aparecer no app exatamente como ele escreveu.

| Imagem e HTML (`telas/r5/`, `html/r5/`) | Tela |
|---|---|
| `01-Divisao` | Escolher a divisão (6 sugestões + criar a própria) |
| `02-PreviaDivisao` | Ver os treinos de uma sugestão |
| `03-CriarDivisao` | Criar minha divisão |
| `04-MontarTreino` | Montar cada treino |
| `05-Biblioteca` | Biblioteca (adicionar exercícios) |
| `06-Semana` | Escolher os dias |
| `07-RevisaoPlano` | Revisar e salvar |

## 1. Os dados: `divisoes-padrao.json`

Fonte: `docs/redesenho/assets/divisoes-padrao.json` (6 divisões, enviadas pelo dono em 04/12/2026). Copie para `src/data/divisoes-padrao.json` e carregue sob demanda (`import()`), como o motor de plano.

- Cada exercício tem `nome`, `alternativas`, `grupo`, `series` ("2" ou "1–2"), `reps` ("5–8", "8–12 por perna" ou `null` para "2 séries" sem repetições), `rir` ("1–2" ou `null`) e `nota`.
- **Os números não mudam.** Não arredonde, não "melhore" e não troque exercício.
- Divisões com treino opcional (`opcional: true`) mostram "· opcional" no nome.

### Ligação com o catálogo de exercícios

Escreva `src/domain/divisoes.ts`, com teste, que transforma uma divisão em rascunho de plano:

1. **Nome → exercício do catálogo.** Crie uma tabela fixa `NOME_PARA_ID` (nome do JSON → id do catálogo que já existe). Exemplos: "Supino reto" → `supino`, "Rosca Scott" → o id da rosca que usa a ilustração `rosca_a`. Quando não houver exercício equivalente no catálogo, crie a entrada nova no catálogo (nome, grupo, medida `kg`, descanso pela regra que já existe, `restFor`) e ligue a ilustração mais próxima pela tabela de imagens que já existe (`exerciseImages.ts`). Sem ilustração parecida, use a miniatura com a inicial (já existe). O teste garante que **todos** os nomes do JSON resolvem para um exercício.
2. **Séries "1–2":** o plano guarda o número maior (2) e o exercício ganha a nota "Pode parar em 1 série se estiver cansado." O texto "1–2 ×" continua aparecendo na prévia, no Montar e no Detalhe.
3. **RIR por exercício:** acrescente o campo opcional `rir?: string` em `Exercise` (registre na ADR 021, que esta rodada cria). Quando existir, a Execução, o Detalhe e o Montar mostram esse RIR no lugar do RIR da semana.
4. **Alternativas:** o primeiro item de `alternativas` aparece no Montar ("ou supino máquina"). No "Trocar só hoje" da Execução, as alternativas do JSON aparecem **primeiro** na lista, antes das sugestões do app.
5. **Notas** ("em amplitude sem dor", "só se o joelho estiver confortável") aparecem embaixo do nome do exercício na Execução, em `on-warning-soft` quando falam de joelho e dor. Esses são textos do dono, aprovados.
6. **Semana sugerida:** o campo `semana` do JSON.
7. **Ciclo de 12 semanas:** os planos montados por aqui seguem o mesmo ciclo do app (blocos e semanas leves), como o "Eu mesmo monto" já faz. Não crie regra nova de ciclo.

Para gravar, use o caminho do "Eu mesmo monto" que já existe (`src/application/manualPlan.ts` e `manualSafety.ts`). Assim os bloqueios, avisos e tetos de segurança continuam valendo, e o "desfazer" também.

## 2. Escolher a divisão (`01-Divisao`)

- Abre por "Eu mesmo monto" (aba Treino e Boas-vindas), por "Ajustar a divisão" (Plano pronto, R6) e por "Refazer meu plano" (Perfil).
- **Recomendada** ("Combina com suas respostas"): escolhida por `recomendarDivisao(respostas)`, com teste:
  - 2 ou 3 dias → Full body;
  - 4 dias com atividade fixa (luta ou esporte) **ou** dor no joelho → Upper / Lower + esporte;
  - 4 dias nos outros casos → Upper / Lower;
  - 5 ou 6 dias → Push / Pull / Legs;
  - sem respostas → nenhuma recomendada, e a lista começa direto em "Sugestões".
- Os cartões, os chips, "Ver os treinos" e "Criar minha divisão", como no HTML. A seleção é um grupo de rádio. O botão fixo diz "Usar <nome>".
- **Treino em casa** (`place` diferente de academia): as 6 divisões são de academia. Mostre o aviso "Estas sugestões são para academia. Em casa, use Montar meu plano." e deixe "Criar minha divisão" disponível.

## 3. Prévia (`02-PreviaDivisao`)

Como no HTML: resumo, semana sugerida em quadradinhos, um cartão por treino com "nome · séries × reps" e o aviso de cuidado da divisão (`nota`), com `*` nos exercícios que têm nota de joelho. O botão diz "Usar esta divisão".

## 4. Criar minha divisão (`03-CriarDivisao`)

- Lista de treinos com letra (A, B, C…), nome editável ("toque para renomear"), arrastar e remover. Começa com 3 treinos em branco: "Treino A", "Treino B", "Treino C".
- "+ Novo treino em branco" (até 6).
- **"Ou comece de uma sugestão":** cada chip acrescenta um treino já preenchido:

| Chip | Treino |
|---|---|
| Upper | Upper A de "Upper / Lower" |
| Lower | Lower A de "Upper / Lower" |
| Full body | Full body A |
| Push / Pull / Legs | o treino de mesmo nome do PPL |
| Braços | "Braços e ombros" de "Tronco / Membros" |
| Core | Prancha, Pallof press, Abdominal na polia e Dead bug (os 4 com 2 séries; reps "10–15" no Abdominal e no Pallof) |

- O botão fixo diz "Continuar com N treinos" e leva ao Montar.

## 5. Montar cada treino (`04-MontarTreino`)

Como no HTML. Segmentado com os treinos da divisão (rola na horizontal se forem mais de 4). Título "<nome> · <foco>", "N exercícios · N séries · cerca de N min" (o tempo vem da regra que já existe) e "Renomear". A faixa do RIR, a lista com arrastar, miniatura, grupo, RIR, alternativa e a pílula "2 × 5–8", que abre o ajuste de séries e reps (os mesmos limites do editor). "+ Adicionar exercício" abre a Biblioteca. O botão diz "Próximo: <treino seguinte>" e, no último, "Escolher os dias".

## 6. Biblioteca (`05-Biblioteca`)

Folha de tela cheia: busca, filtros por grupo (Todos, Peito, Costas, Ombros, Braços, Pernas, Core), lista com miniatura, os que já estão no treino marcados "No treino", seleção múltipla e o botão "Adicionar N". "Criar exercício" usa o que já existe. A mesma tela serve ao Editar treino (R2).

## 7. Escolher os dias (`06-Semana`)

Uma linha por dia, com o treino ou "Livre". Toque num dia para trocar: os treinos da divisão + Livre. Os dias com atividade fixa (das respostas) mostram também a atividade ("Jiu-jitsu") ao lado. Comece com a semana sugerida da divisão; numa divisão criada, use o distribuidor que já existe. Embaixo: "Seus treinos:" e a nota com o número de treinos e quantas vezes cada parte treina (calcule; não escreva fixo).

## 8. Revisar e salvar (`07-RevisaoPlano`)

Nome da divisão, "N dias por semana · N exercícios", grade com os treinos e o dia, "Séries por semana · contando o mínimo" com os grupos (calcule, contando o número **menor** de "1–2"). Embaixo, os avisos que o "Eu mesmo monto" já gera (`manualFeedback`, os sete textos); sem aviso, nada. "Salvar plano" grava pelo caminho do item 1 e mostra o desfazer que já existe. O texto "Dá para desfazer logo depois. Seu histórico não muda." fica.

## 9. Testes

- Unidade: `divisoes.ts` (todos os nomes resolvem; "1–2" vira 2 com a nota; RIR por exercício; alternativas; semana), `recomendarDivisao` e as contas da revisão. Confira contra o JSON: Upper / Lower + esporte tem 31 exercícios e o Peito tem 6 séries no mínimo.
- e2e `redesenho-r5.spec.ts`: escolher cada uma das 6 divisões e salvar; o Detalhe e a Execução mostram os exercícios e os números do JSON; criar divisão com "+ Upper" e "+ Core"; trocar um dia; desfazer depois de salvar; "Trocar só hoje" mostra a alternativa do JSON primeiro; usuário em casa vê o aviso.
- Conferência lado a lado das 7 telas.

Tag: `redesenho-r5-ok`.
