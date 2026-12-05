# Prompt para o Claude Code (Opus): redesenho v2, rodada T1

Abra o Claude Code em `C:\Projeto-Treino` (C maiúsculo) e cole tudo abaixo da linha.

---

Você vai refazer o redesenho do Fitnez do jeito certo, **uma rodada por vez**, começando pela T1, que é a mais importante. Fale comigo em português do Brasil, de forma curta. Eu não programo: entregue o resultado e diga como testar.

## Contexto em 3 linhas

- Desenhamos o app novo no Claude Design. As telas aprovadas estão em `docs/redesenho/telas/` (imagens) e em `docs/redesenho/html/` (código com as medidas exatas).
- A primeira tentativa (branch `codex/redesenho`) só pintou as telas antigas e escondeu as minhas divisões de treino. Ficou ruim.
- A base visual e o treino em andamento ficaram bons e estão na tag `redesenho-r1.1-ok`. É dali que você parte.

## Leia antes de qualquer coisa

1. `AGENTS.md`.
2. `docs/redesenho-v2/PLANO.md`: o método (cada tela nasce do HTML do desenho), a conferência visual automática e o ritmo de uma rodada por vez.
3. `docs/redesenho-v2/T1-treinos.md`: a rodada de agora.
4. `docs/redesenho/R0-base-visual.md` (cores, fonte e regras do Frango) e `docs/redesenho/assets/divisoes-padrao.json` (as minhas 6 divisões).
5. Abra **as imagens** das telas da T1 (liste-as no plano) e os HTML correspondentes. Olhe as imagens de verdade antes de escrever código.

## Passo 0

1. `git status`. Os arquivos que só diferem em fim de linha (CRLF) e as imagens soltas em `docs/antes-depois/` não entram em commit.
2. `git switch -c redesenho-v2 redesenho-r1.1-ok`.
3. As especificações antigas R2 a R6, que a v2 usa como referência de comportamento, foram escritas depois da tag. Traga só esses cinco arquivos da outra branch:
   `git checkout codex/redesenho -- docs/redesenho/R2-inicio-e-treino.md docs/redesenho/R3-dieta.md docs/redesenho/R4-evolucao-perfil.md docs/redesenho/R5-montar-treinos.md docs/redesenho/R6-primeiro-acesso.md`
4. Faça o commit desses cinco arquivos e da pasta `docs/redesenho-v2/` (arquivo por arquivo), com a mensagem `docs(redesenho-v2): plano e especificações`.
5. **Antes de codar**, me mostre o seu plano da T1 em até 15 linhas: as telas, os componentes novos, as rotas, as funções de domínio e os testes. Espere o meu "ok".

## Depois do meu ok

- Construa a T1 como está no `T1-treinos.md` e no método do `PLANO.md`.
- O teste visual (`pixelmatch`, no máximo 8% de diferença) e os e2e entram no `npm run check`.
- Rode `npm run check` e `npm run build`.
- Escreva o relatório `docs/handoffs/v2/RELATORIO-T1.md`: a diferença de cada tela, as "Funções sem lugar" e as perguntas.
- Faça os commits pequenos e a tag `v2-t1-ok`.
- **Pare** e me diga:
  - o que ficou pronto;
  - a porcentagem de diferença por tela;
  - as perguntas;
  - como abrir: `npm run build` e depois `npm run preview`.

  O Claude vai revisar no meu navegador antes de seguirmos para a T2.

## Proibido

- `git push`, publicar, fazer merge na `main`, mexer na `main` ou na `codex/redesenho`.
- `git add -A`, `git add .`, `reset --hard`, `clean`, `checkout -- .`.
- Apagar arquivos ou testes. Desligar teste (`.skip`). Aumentar o limite de 8%.
- Partir de uma tela antiga e reestilizar. Pendurar função antiga numa tela nova. Usar `<select>` nativo ou lista com marcadores onde o desenho tem cartões e pílulas.
- Mudar números de treino ou dieta, regras de segurança ou textos de saúde (os números das minhas divisões entram exatamente como estão no JSON).
- Mexer em `legacy/`, `src/app/commitQueue.ts` ou `server/`.

## Nas próximas rodadas

Quando eu aprovar, eu peço "segue para a T2" e você lê `T2-inicio.md`, depois a T3, a T4 e a T5, sempre com o mesmo ritmo: plano curto, meu ok, implementação, teste visual, relatório, tag e parada.
