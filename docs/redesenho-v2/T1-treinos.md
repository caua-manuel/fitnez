# T1 · Treinos com autonomia e as 6 divisões do dono

**É a rodada mais importante.** O dono pediu duas coisas, com estas palavras:
1. "ter um treino padrão UPPER, LOWER, FULLBODY, PUSH, PULL, LEGS e a pessoa CONSEGUIR CRIAR A DIVISÃO DE TREINO PRÓPRIA, ESSAS SEREM APENAS SUGESTÕES";
2. as 6 divisões que ele mandou, com os números dele.

Na primeira tentativa, as divisões ficaram escondidas e a montagem virou uma lista sem graça. Agora as divisões são **a porta de entrada da aba Treino**, e a pessoa tem **controle total** do próprio treino, sem passar por questionário.

Telas (`docs/redesenho/telas/` e `html/`): `r2/04-MeusTreinos`, `r2/05-DetalheTreino`, `r2/06-EditarTreino`, `r5/01-Divisao`, `r5/02-PreviaDivisao`, `r5/03-CriarDivisao`, `r5/04-MontarTreino`, `r5/05-Biblioteca`, `r5/06-Semana` e `r5/07-RevisaoPlano`. Siga o método do `PLANO.md`: cada tela nasce do HTML.

## 1. O que a pessoa consegue fazer (autonomia), sempre pela aba Treino

| A pessoa quer… | Como faz | Tela |
|---|---|---|
| ver as divisões prontas | cartão "Divisões prontas" na aba Treino (seção 3) | Divisão |
| ver todos os exercícios de uma divisão antes de escolher | "Ver os treinos" | Prévia |
| usar uma divisão pronta | "Usar <divisão>", depois ajustar se quiser | Montar → Semana → Revisão |
| montar a própria divisão do zero | "Criar minha divisão" | Criar |
| começar a própria divisão a partir de pedaços prontos | chips "+ Upper", "+ Lower", "+ Push"… | Criar |
| renomear um treino | "Renomear" (Montar) ou nome no Editar | Montar / Editar |
| adicionar exercício | "+ Adicionar exercício" → Biblioteca (busca, filtro, vários de uma vez) | Biblioteca |
| criar exercício que não existe | "Criar exercício" na Biblioteca (nome e grupo; sem foto, mostra a inicial) | Biblioteca |
| tirar exercício | menu do exercício → Remover | Montar / Editar |
| mudar a ordem | arrastar pela alça (e, para acessibilidade, "Mover para cima/baixo" no menu) | Montar / Editar |
| mudar séries e repetições | pílula "2 × 5–8" (Montar) ou "−  N  +" (Editar) | Montar / Editar |
| mudar o RIR de um exercício | no mesmo ajuste das séries: RIR 0–1, 1, 1–2, 2, 2–3, 3, ou "do plano" | Montar / Editar |
| trocar um exercício de vez | menu → Trocar (as alternativas do JSON primeiro, depois as do app) | Montar / Editar |
| duplicar um treino | menu do treino → Duplicar ("Upper A (cópia)") | Aba Treino / Criar |
| apagar um treino | menu do treino → Apagar, com confirmação (o histórico fica) | Aba Treino / Criar |
| criar um treino novo dentro do plano | "+ Novo treino" na aba Treino | Montar |
| escolher os dias | Semana: toque no dia, escolha o treino ou Livre | Semana |
| desfazer | "Desfazer" depois de salvar (o que já existe) | — |
| editar tudo depois | Detalhe → "Editar", a qualquer hora | Editar |

Nada disso pede de novo objetivo, experiência, dias ou dados do corpo. Esses dados vêm do primeiro acesso, se existirem, e a falta deles não bloqueia nada.

**Segurança no "Salvar plano":** as respostas de segurança não são guardadas (privacidade, como hoje). Então, ao salvar um plano montado ou escolhido, abre **uma** folha curta com as mesmas opções e os mesmos textos de segurança de hoje ("Alguma destas situações vale para você?"). Ela aplica as regras atuais (`manualSafety.ts`): bloqueio, avisos e tetos. Com "Nenhuma dessas", salva direto. É uma folha só, não um fluxo de perguntas.

## 2. As 6 divisões (dados do dono, sem mudar nada)

Fonte: `docs/redesenho/assets/divisoes-padrao.json`. Copie para `src/data/divisoes-padrao.json`.

| Divisão | Dias | Treinos |
|---|---|---|
| Upper / Lower + esporte | 4 | Upper A (Força), Lower A (Quadríceps), Upper B (Hipertrofia), Lower B (Posterior) |
| Upper / Lower | 4 | Upper A, Lower A, Upper B, Lower B |
| Full body | 3 ou 4 | Full body A, Full body B |
| Push / Pull / Legs | 5 ou 6 | Push, Pull, Legs (rotativo) |
| Tronco / Membros | 4 + 1 opcional | Tronco A, Membros A, Tronco B, Membros B, Braços e ombros (opcional) |
| Por grupos (A, B, C, D) | 3 ou 4 | Peito e braços, Costas e ombro, Perna e core, Ombro e braço (opcional) |

`src/domain/divisoes.ts` (com teste), que transforma uma divisão em plano editável:
- **Nome → catálogo:** tabela fixa `NOME_PARA_ID`. Quando o exercício não existe no catálogo, crie a entrada (nome, grupo, `kg`, descanso pela regra `restFor`) e ligue a ilustração mais próxima (`exerciseImages.ts`). O teste garante que todos os nomes do JSON resolvem e que cada um tem ilustração ou a inicial.
- **"1–2" séries:** o plano guarda 2 e o exercício ganha a nota "Pode parar em 1 série se estiver cansado.". A interface mostra "1–2 ×".
- **RIR por exercício:** campo opcional `Exercise.rir` (ADR 021). A Execução, o Detalhe e o Montar mostram esse RIR no lugar do RIR da semana.
- **Alternativas:** a primeira aparece no Montar ("ou supino máquina"); no "Trocar" (de vez ou só hoje), as do JSON vêm primeiro.
- **Notas** ("em amplitude sem dor", "só se o joelho estiver confortável") aparecem embaixo do nome na Execução e no Detalhe, em `on-warning-soft`.
- **Semana sugerida:** o campo `semana`. **Treino opcional:** "· opcional".
- **Ciclo de 12 semanas:** o mesmo do app, sem regra nova.
- **Testes contra o JSON:** Upper / Lower + esporte tem 31 exercícios e Upper A tem 16 séries; Peito soma 6 séries no mínimo; Full body B tem 10 exercícios; todo número de séries, repetições e RIR do JSON aparece igual no plano gerado.

Para gravar, use `src/application/manualPlan.ts` (o mesmo caminho do "Eu mesmo monto", com o desfazer). Se a assinatura dele não servir para planos com RIR por exercício, estenda-a com teste. Não crie um segundo caminho de gravação.

## 3. Aba Treino (`r2/04-MeusTreinos`), a casa da autonomia

Do HTML, de cima para baixo:
1. Título "Treino" e segmentado "Meu plano | Biblioteca".
2. **"Sua semana · N treinos"**: os 7 dias em pílulas iguais às do HTML, com o nome curto ("Sup A", "Pern B") ou "–". Nada de nome quebrado em duas linhas: use abreviações com no máximo 6 letras (regra com teste: "Upper A" → "Up A", "Full body B" → "FB B", "Peito e braços" → "Peito").
3. **Um cartão por treino**: nome, quando foi feito ("Hoje", "há 3 dias", "ainda não feito"), **as 3 primeiras ilustrações reais dos exercícios** (não ícone de haltere) e "N exercícios · N min". Menu "⋮" com Editar, Duplicar e Apagar.
4. **Cartão "Divisões prontas"** (não existe no HTML; faça no estilo dos cartões da tela): título "Divisões prontas", subtítulo "Upper/Lower, Full body, PPL e mais", miniaturas de 3 chips com nomes de divisões e uma seta. Abre a tela Divisão. **Este cartão é o caminho principal até as divisões.**
5. Linha "+ Novo treino" (cria um treino vazio no plano e abre o Montar).
6. Linha "Treino livre" (o que já existe).
7. Link "Criar minha divisão" (abre Criar).

O que a aba Treino antiga tinha (a linha das 12 semanas e os detalhes por dia) **sai**. Liste em "Funções sem lugar" e pergunte ao dono.

## 4. Divisão, Prévia, Criar, Montar, Biblioteca, Semana e Revisão

Siga as seções 2 a 8 de `docs/redesenho/R5-montar-treinos.md` (comportamento), **com estas mudanças**:
- **Divisão** (`r5/01`): é uma rota própria (`#treino/divisoes`), acessada pela aba Treino, pelo plano pronto (T3) e pelo Perfil. Os cartões têm **os chips com os nomes dos treinos** e o rádio à direita, como no HTML (não uma lista de bolinhas). A recomendada vem da regra `recomendarDivisao` (R5, seção 2) usando as respostas guardadas; sem respostas, nenhuma é marcada e o título "Combina com suas respostas" não aparece.
- **Montar** (`r5/04`): **igual ao HTML**:
  - segmentado com os treinos (rola na horizontal se forem mais de 4);
  - cabeçalho com nome, foco e "N exercícios · N séries · cerca de N min";
  - "Renomear";
  - faixa do RIR;
  - **linhas com alça de arrastar, ilustração, nome, "Grupo · RIR · ou alternativa" e a pílula "2 × 5–8"**;
  - "+ Adicionar exercício" tracejado;
  - botão fixo "Próximo: <treino>" ou "Escolher os dias".
  
  Tocar na pílula abre uma folha com Séries (−/+), Repetições (as faixas do editor) e RIR. Tocar na linha abre o menu do exercício (Trocar, Mover, Remover). **Nada de `<select>` nativo nem de lista com marcadores.**
- **Biblioteca** (`r5/05`): tela cheia como no HTML. Serve ao Montar e ao Editar.
- **Criar** (`r5/03`): os chips "+ Upper", "+ Lower", "+ Full body", "+ Push", "+ Pull", "+ Legs", "+ Braços" e "+ Core", com o conteúdo da tabela da seção 4 da R5.
- **Semana** e **Revisão**: como na R5. A Revisão abre a folha de segurança (seção 1) ao tocar em "Salvar plano".
- **Detalhe** (`r2/05`) e **Editar** (`r2/06`): siga as seções 6 e 7 de `docs/redesenho/R2-inicio-e-treino.md`. O Editar tem as mesmas ações do Montar (seção 1 desta especificação).
- O fluxo antigo do "Eu mesmo monto" (perguntas de nível, dias e dados) **deixa de ser usado**. A chave `MANUAL_PLAN` fica ligada e aponta para as telas novas. Registre na ADR 018.

## 5. Dados de teste para a conferência visual

`tests/fixtures/desenho/t1.ts`:
- um plano com os 4 treinos do desenho da aba Treino ("Pernas A", "Superior A", "Pernas B", "Superior B"), com as datas de "há 3 dias" etc., para `MeusTreinos`, `DetalheTreino` e `EditarTreino`;
- a divisão "Upper / Lower + esporte" escolhida, com respostas de 4 dias e jiu-jitsu, para `Divisao`, `PreviaDivisao`, `MontarTreino`, `Semana` e `RevisaoPlano`;
- 4 treinos nomeados A–D para `CriarDivisao`, e "Push" com 3 exercícios para `Biblioteca`.

O cartão "Divisões prontas" é novo e não tem referência: compare a aba Treino só até o cartão anterior a ele (recorte a captura) e mostre a tela inteira ao dono no relatório.

## 6. Testes de ponta a ponta (`tests/e2e/v2-t1.spec.ts`)

1. Da aba Treino: Divisões prontas → escolher cada uma das 6 → Usar → Semana → Revisão → Salvar → a aba Treino mostra os treinos certos, e o Detalhe de um treino mostra os números do JSON.
2. Criar minha divisão do zero com 3 treinos, "+ Core", renomear, adicionar 4 exercícios pela Biblioteca, mudar séries e RIR, reordenar, salvar.
3. Editar um treino salvo: trocar um exercício de vez (a alternativa do JSON aparece primeiro), remover outro, salvar, e o Detalhe muda.
4. Duplicar e apagar um treino (o histórico continua).
5. Criar um exercício novo e usá-lo num treino.
6. Folha de segurança: "Nenhuma dessas" salva; "Estou grávida" segue o bloqueio de hoje.
7. Desfazer depois de salvar restaura o plano anterior.
8. "Voltar" do navegador e as abas funcionam em todas as telas desta rodada.
9. Execução de um treino da divisão mostra o RIR do exercício e a nota do joelho.

Tag ao fim: `v2-t1-ok`. **Pare e espere o dono.**
