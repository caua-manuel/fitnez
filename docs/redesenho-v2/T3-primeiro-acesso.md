# T3 · Primeiro acesso e plano pronto com as divisões

Pré-requisito: `v2-t2-ok` aprovado pelo dono.

Telas: `r6/01-Q1Objetivo` a `r6/09-PlanoPronto`. **Nove telas novas a partir do HTML.** O assistente antigo (`src/features/assistente/`) **deixa de ser a interface**: as telas novas guardam as respostas no mesmo `OnboardingAnswers` e chamam as mesmas funções de validação, segurança e geração. Não é para reestilizar o assistente antigo.

## Comportamento

Siga `docs/redesenho/R6-primeiro-acesso.md` (regras gerais e regras por pergunta), **com estas mudanças**:
- **Visual:** cada pergunta usa os **cartões com ícone, título e subtítulo** do HTML (Q1, Q2, Q4), as **pílulas** (Q3, Q5, Q8) e a barra de progresso "N de 8". Nada de lista de bolinhas e quadradinhos.
- **Q3:** além dos dias, do tempo e das atividades, as pílulas de dias aparecem logo abaixo de cada atividade marcada.
- **Q6 e Q7:** sem Frango, com os textos de segurança de hoje.

## Plano pronto: as divisões do dono

Este é o ponto que falhou na primeira tentativa. Respondendo **4 dias + jiu-jitsu**, o resultado precisa ser **Upper / Lower + esporte**.

- **Academia, nenhuma marcação em Q6 e 14 anos ou mais:** a divisão de `recomendarDivisao` (T1), gravada pelo mesmo caminho da T1, com as atividades fixas na semana.
- **Os outros casos** (casa, alguma marcação de segurança, 60 anos ou mais): o motor de plano de hoje, sem mudança.
- A tela é igual ao HTML:
  - Frango comemorando;
  - "Seu plano está pronto!";
  - cartão com o nome da divisão, "N treinos · tempo", a semana com treinos e atividades e a nota das atividades;
  - cartão de calorias e proteína;
  - "Começar" e "Ajustar a divisão" (→ `#treino/divisoes`).
- **Avisos de saúde, de dor e da dieta de exemplo:** ficam numa seção separada embaixo, **sem o Frango na tela**. Quando houver aviso, o Frango do topo não aparece.
- A data de início continua editável. Use um cartão no estilo da tela (não há no HTML) e liste-o em "Funções sem lugar" para o dono confirmar.

## Dados de teste e conferência

Use `tests/fixtures/desenho/t3.ts` com as respostas dos exemplos do HTML (Recomposição, Intermediário, 4 dias, 45–60 min, jiu-jitsu e vôlei, academia, 27 anos, 71,2 kg, 1,78 m). Rode o teste visual das 9 telas.

## e2e (`v2-t3.spec.ts`)

Siga os testes da R6. O primeiro é: **4 dias + jiu-jitsu → "Upper / Lower + esporte"**, e a aba Treino mostra os treinos dessa divisão com os números do JSON.

Tag: `v2-t3-ok`. **Pare e espere o dono.**
