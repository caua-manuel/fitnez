# Prompt para o Codex: redesenho, rodadas R0 e R1

Cole tudo abaixo da linha no Codex (VS Code), com o terminal aberto em `C:\Projeto-Treino` (C maiúsculo).

---

Você vai implementar as duas primeiras rodadas do redesenho do Fitnez: **R0 (base visual)** e **R1 (treino em andamento)**. Trabalhe sozinho até o fim, seguindo os passos abaixo na ordem. Responda em português do Brasil.

## Leia antes de tudo

1. `AGENTS.md` e `docs/handoffs/PARA-O-CODEX.md`.
2. `docs/redesenho/PLANO.md`: regras de trabalho do redesenho. Elas valem por cima de qualquer hábito seu.
3. `docs/redesenho/R0-base-visual.md` e `docs/redesenho/R1-treino-em-andamento.md`: o que fazer.
4. Abra as imagens de `docs/redesenho/telas/r1/` e os arquivos de `docs/redesenho/html/r1/`. As imagens mostram o visual que a R1 tem que alcançar. O HTML traz as medidas exatas, que você copia. **As telas precisam ficar iguais ao desenho**: siga a seção "Fidelidade ao desenho" do `PLANO.md`.

## Passo 0: preparar o ponto de retorno

1. `git status`. Vão aparecer cerca de 80 arquivos modificados só por fim de linha (CRLF), além das pastas novas `docs/redesenho/` e do arquivo deste prompt.
   - Confira com `git diff --ignore-cr-at-eol --stat`. Deve mostrar no máximo 1 ou 2 arquivos com mudança real.
   - Isso **não bloqueia**. Não faça commit desses arquivos e não os altere.
2. `git switch main`.
3. `git tag ponto-seguro-antes-redesenho`. Se a tag já existir, não recrie: siga em frente.
4. `git switch -c codex/redesenho`. Se a branch já existir, use `git switch codex/redesenho`.
5. Faça commit **só** dos arquivos do redesenho (a pasta inclui `docs/redesenho/html/`), com `git add docs/redesenho` e `git add docs/handoffs/PROMPT-CODEX-REDESENHO-R0-R1.md`. Mensagem: `docs(redesenho): plano, especificações R0 e R1, telas e imagens`.

## Passo 1: R0, base visual

1. Escreva o plano de 5 linhas.
2. Faça tudo o que está em `R0-base-visual.md`: cores, fonte, formas, logo, ícones, componente `Frango`, `DESIGN.md` e os testes.
3. Rode `npm run check`.
4. Commits pequenos, no formato `tipo(área): resumo`.
5. Escreva `docs/handoffs/RELATORIO-CODEX-REDESENHO-R0.md`.
6. `git tag redesenho-r0-ok`.

## Passo 2: R1, treino em andamento

1. Escreva o plano de 5 linhas.
2. Comece pelo domínio: `src/domain/sessionFlow.ts`, com os testes primeiro (vermelho, depois verde).
3. Depois os dados novos (ADR 019, `validation.ts`, testes).
4. Depois as telas, na ordem: Execução, menu da série, Lista do treino, Descanso, Concluir, Cancelar, Concluído e a barra do treino aberto.
5. Escreva `tests/e2e/redesenho-r1.spec.ts` e ajuste os testes antigos sem tirar nenhuma verificação.
6. Faça a conferência lado a lado das 6 telas (seção "Fidelidade ao desenho" do `PLANO.md`), corrija as diferenças e salve os pares em `docs/handoffs/capturas-redesenho/r1/`. Confira também o tema escuro.
7. Rode `npm run check`.
8. Escreva `docs/handoffs/RELATORIO-CODEX-REDESENHO-R1.md`.
9. `git tag redesenho-r1-ok`.

## Proibido

- `git push`, publicar, fazer merge na `main` ou mexer na `main`.
- `git add -A`, `git add .`, `git reset --hard`, `git clean`, `git checkout -- .`.
- Apagar arquivos. O que deixar de ser usado entra na lista "Para o dono apagar" do relatório.
- Mudar números de treino ou dieta, regras de volume, regras de segurança ou textos de saúde.
- Mexer em `legacy/`, em `src/app/commitQueue.ts` ou em `server/`.
- Desligar, pular (`.skip`) ou apagar teste.

## Quando parar e me esperar

Pare, escreva no relatório o motivo, a sua recomendação e uma pergunta curta de sim ou não, nestes casos:

- o orçamento de peso estoura;
- o teste de contraste falha;
- uma verificação de teste antigo não faz mais sentido no desenho novo;
- as especificações não dizem o que fazer com algo que existe hoje;
- qualquer item de "Não decidir sozinho" do `AGENTS.md`.

Se parar na R1 por um desses motivos, a R0 tem que estar concluída e com a tag.

## No fim, me responda curto

- O que ficou pronto (R0 e R1).
- O resumo do `npm run check` (testes e orçamento).
- O `git diff --stat main..codex/redesenho`.
- O que ficou diferente do desenho, e por quê (com o caminho das imagens lado a lado).
- A lista "Para o dono apagar".
- Como eu testo no celular: `npm run dev` e o endereço da rede local.
