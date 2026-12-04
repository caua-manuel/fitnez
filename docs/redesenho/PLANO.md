# Redesenho do Fitnez (v2): plano geral

Este é o mapa do redesenho. Cada rodada tem a sua especificação nesta pasta. O Codex implementa **uma rodada por vez**, na ordem abaixo. Só começa a rodada seguinte quando o dono aprovar a anterior.

## De onde vem o desenho

| O quê | Onde |
|---|---|
| Telas aprovadas (imagens 390×844, em 2x) | `docs/redesenho/telas/r1` … `telas/r6` |
| Protótipo clicável (para o dono; o Codex não acessa) | https://claude.ai/artifact/SU1AWWoVCk9ttwkErmTtWM |
| Design system (para o dono) | https://claude.ai/artifact/LwZWEvRoRVK259TL6EGkVz |
| Cores, fonte, raios e sombras | `R0-base-visual.md` (é a cópia oficial para o código) |
| Frango (24 poses em WebP), logo e ícones | `docs/redesenho/assets/` |
| Divisões de treino padrão (dados) | `docs/redesenho/assets/divisoes-padrao.json` |

| Código HTML de cada tela (medidas exatas) | `docs/redesenho/html/r1` … `html/r6` (abre direto no navegador) |

## Fidelidade ao desenho (obrigatório)

O dono quer as telas **iguais** ao Claude Design. Por isso:

1. **As medidas vêm do HTML, não da imagem.** Para cada tela, abra o arquivo de `html/rN/` e copie os valores exatos: `padding`, `gap`, `margin`, `width`, `height`, `font-size`, `font-weight`, `line-height`, `border-radius`, `box-shadow` e cores. Não arredonde e não "ajuste para parecer melhor".
2. Transforme os estilos do HTML em classes CSS do app, usando as variáveis do R0 no lugar das cores escritas à mão. O resultado visual tem que ser o mesmo.
3. Se um componente antigo do app impõe outra medida (botão, cartão, folha), **não use o antigo nessa tela**. Crie o componente novo com as medidas do HTML.
4. Os textos são os do HTML, letra por letra, a não ser que o `.md` da rodada diga outra coisa. Os números de exemplo ("22,5 kg", "Pernas A") são dados de mentira: no app, eles vêm dos dados reais.
5. **Conferência lado a lado:** para cada tela, tire uma captura do app em 390×844 (escala 2) com dados parecidos com os do desenho e junte com a imagem de `telas/rN/` numa imagem só (desenho à esquerda, app à direita). Salve em `docs/handoffs/capturas-redesenho/rN/`. Use o Playwright, com um script em `scripts/` que dê para rodar de novo.
6. Olhe cada par e corrija as diferenças. No relatório, liste o que **ainda** ficou diferente e por quê (por exemplo, "o nome do exercício real é maior e quebra em duas linhas").
7. Tema escuro: o desenho só tem o tema claro. No escuro, use as mesmas medidas e as cores escuras do R0.

As imagens mostram o **visual**. Os arquivos `R*.md` mostram o **comportamento**. Se os dois discordarem, vale o `.md`, e o Codex registra a diferença no relatório.

## Ordem das rodadas

| Rodada | Conteúdo | Especificação |
|---|---|---|
| R0 | Base visual: cores, fonte Nunito, raios, sombras, logo, ícone do app, componente do Frango | `R0-base-visual.md` |
| R1 | Treino em andamento: execução, descanso, lista do treino, concluir, concluído, barra de treino aberto | `R1-treino-em-andamento.md` |
| R2 | Início e aba Treino, faixa "Atualização disponível", ofensiva | a escrever depois de R1 |
| R5 | Montar treinos: divisões padrão, criar divisão própria, semana, revisão | a escrever |
| R6 | Primeiro acesso: perguntas | a escrever |
| R3 | Dieta | a escrever |
| R4 | Evolução e Perfil | a escrever |

A rodada "Assistente com IA" ficou fora: o MVP não tem IA.

## Regras de trabalho (valem para todas as rodadas)

1. **Branch única do redesenho:** `codex/redesenho`, criada a partir da `main`. A `main` não recebe nada até o dono mandar.
2. **Antes de começar:** crie a tag `ponto-seguro-antes-redesenho` no commit atual da `main`. Para voltar ao app de hoje: `git switch main`.
3. **Ao fim de cada rodada:** `npm run check` passando, commit e tag `redesenho-rN-ok` (ex.: `redesenho-r0-ok`). Cada tag é um ponto de retorno.
4. **Sem push, sem publicar, sem merge na `main`.** Quem decide é o dono.
5. **Nunca use** `git add -A`, `git add .`, `reset --hard`, `clean` ou `checkout -- .`. Adicione arquivo por arquivo.
6. **Nunca apague arquivos.** Arquivo que deixou de ser usado fica onde está e entra na lista "Para o dono apagar" do relatório.
7. **Fins de linha:** hoje o `git status` mostra cerca de 80 arquivos modificados que só diferem em fim de linha (CRLF). Confira com `git diff --ignore-cr-at-eol --stat`. **Não faça commit desses arquivos** e não os "conserte".
8. Terminal em `C:\Projeto-Treino` com **C maiúsculo** (por causa do Vitest).
9. Siga o `AGENTS.md`: plano de 5 linhas antes de editar, teste vermelho antes do verde, regra de negócio em `src/domain/` com teste de unidade.
10. **Relatório por rodada:** `docs/handoffs/RELATORIO-CODEX-REDESENHO-RN.md` com o que mudou, a saída resumida do `npm run check`, o `git diff --stat`, capturas 390×844 nos temas claro e escuro ao lado das imagens de `telas/`, as diferenças de visual e os itens pendentes.
11. **CSS substituído:** retire na mesma rodada as regras da tela redesenhada cujos seletores deixaram de aparecer no `src`. Confira também classes montadas em template strings e preserve regras compartilhadas ou de uso incerto.

## Decisões já tomadas pelo dono (não precisa perguntar)

- Identidade v2: as cores, a fonte (Nunito), os raios e as sombras do `R0-base-visual.md`.
- Mascote Frango com as regras do `R0-base-visual.md`.
- Comportamento e textos do treino em andamento escritos no `R1-treino-em-andamento.md`, incluindo os campos novos de dados da ADR 019.
- As divisões de `divisoes-padrao.json` (números enviados pelo dono em 04/12/2026). Elas entram só na R5.

## Pare e pergunte (além da lista do AGENTS.md)

- O orçamento de peso (`npm run build`) estoura.
- Um teste de contraste falha com as cores novas.
- Para fazer a rodada seria preciso apagar ou desligar um teste existente. Ajustar seletor ou texto é permitido; tirar cobertura não é.
- Um comportamento atual do app que funciona some no desenho novo e o `.md` não diz o que fazer.
