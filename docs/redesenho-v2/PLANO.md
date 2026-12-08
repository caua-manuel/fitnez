# Redesenho v2 do Fitnez: plano (refazendo do jeito certo)

> Este plano **substitui** `docs/redesenho/PLANO.md` a partir da R2. As seções "Regra das funções", "Decida sozinho" e "Modo contínuo" do plano antigo **não valem mais**.

## O que deu errado na primeira tentativa (não repetir)

Em 05/12/2026 o dono abriu o app e encontrou as telas antigas pintadas com as cores novas e o Frango colado por cima:
- o primeiro acesso continuava sendo o assistente antigo;
- as 6 divisões do dono ficaram escondidas a quatro perguntas de distância, dentro do "Eu mesmo monto";
- "Montar treino" virou uma lista com marcadores e um `<select>`;
- o fluxo travava a navegação;
- o Início misturava o desenho novo com o antigo, com coisas repetidas.

Três causas:
1. Partir do código antigo e "adaptar".
2. Conferir o próprio trabalho sem um critério objetivo.
3. Trabalhar várias rodadas sem o dono ver.

## Ponto de partida

- Crie a branch `redesenho-v2` a partir da tag `redesenho-r1.1-ok`: `git switch -c redesenho-v2 redesenho-r1.1-ok`. Essa tag tem a base visual (R0) e o treino em andamento (R1), que estão aprovados.
- A branch `codex/redesenho` fica **intocada**, como registro. Dela você pode **consultar** as funções de domínio (`git show codex/redesenho:src/domain/ofensiva.ts`, `divisoes.ts`, `frango.ts`). Se aproveitar alguma, releia linha por linha, confira contra estas especificações e escreva os testes de novo. **Nenhuma tela ou CSS de lá** entra.
- Os documentos de `docs/redesenho/` (telas, HTML, imagens, JSON das divisões, R0 e R1) continuam valendo. Os novos ficam em `docs/redesenho-v2/`.

## Como construir cada tela (o método)

1. **Comece do HTML do desenho, não da tela antiga.** Abra `docs/redesenho/html/rN/<tela>.html`, copie a marcação para um componente React novo e transforme cada `style="…"` numa classe CSS com os **mesmos valores** (espaçamentos, tamanhos, pesos, raios, sombras), trocando só as cores pelas variáveis do R0.
2. **Depois ligue os dados reais.** Troque os textos de exemplo pelos dados do app, mantendo a estrutura.
3. **A tela antiga sai.** Ela não pode continuar embaixo nem do lado da nova. Se a tela antiga tinha uma função que o desenho não tem, **não pendure em lugar nenhum**: anote na lista "Funções sem lugar" do relatório e pergunte ao dono no fim da rodada.
4. **Pastas novas:** `src/features/v2/<area>/`. Componentes visuais reutilizáveis (cartão, pílula, segmentado, linha de exercício, folha) em `src/ui/v2/`. Nada de importar componentes visuais antigos nas telas novas, a não ser os que a R1 já refez.
5. **Navegação:** cada tela é uma rota com hash (`#treino/divisoes`, `#treino/montar/<id>` etc.), para que "voltar" do navegador e as abas funcionem. **Proibido** fluxo em camada por cima que prenda a navegação.

## Conferência objetiva (obrigatória e automática)

1. **Dados de teste iguais aos do desenho.** Crie `tests/fixtures/desenho/<rodada>.ts` com um estado do app que reproduz os dados de exemplo de cada tela: "Pernas A", 6 exercícios, ofensiva 12, as divisões etc.
2. **Tamanho das referências:** as imagens de `telas/` estão em escala 2, então a altura de cada tela é a altura da imagem dividida por 2. Exemplos: Divisão tem 1640, Perfil tem 1230 e a maioria tem 844.
3. **Teste de comparação visual:** `tests/visual/<rodada>.spec.ts` (Playwright, 390×844, escala 2, tema claro, Nunito carregada). Para cada tela:
   - abre a rota com o estado de teste;
   - tira a captura;
   - compara com `docs/redesenho/telas/rN/<tela>.webp` usando `pixelmatch` (dependência só de teste; registre na ADR 022) e salva a imagem de diferença em `docs/handoffs/v2/diff/`;
   - **falha** se a diferença passar de **8% dos pixels**.
4. O teste visual entra no `npm run check`.
5. Diferença que não dá para eliminar (por exemplo, a foto real do exercício é outra): explique no relatório e peça ao dono para aceitar aquela tela. Não aumente o limite.

## Ritmo: uma rodada por vez, com o dono

- Ao terminar uma rodada:
  - `npm run check` verde, com o teste visual;
  - relatório `docs/handoffs/v2/RELATORIO-TN.md`: o que mudou, a porcentagem de diferença de cada tela, as perguntas e as "Funções sem lugar";
  - commit e tag `v2-tN-ok`;
  - depois, **pare e espere o dono**. Ele abre o app (o Claude revisa no navegador dele) e diz "ok" ou o que corrigir.
- Sem modo contínuo, sem pular rodada.

## Ordem das rodadas

| Rodada | Conteúdo | Especificação |
|---|---|---|
| T1 | **Treinos com autonomia e as 6 divisões do dono** (a mais importante) | `T1-treinos.md` |
| T2 | Início e correções da R1 | `T2-inicio.md` |
| T3 | Primeiro acesso (8 perguntas) e plano pronto com as divisões | `T3-primeiro-acesso.md` |
| T4 | Dieta | `T4-dieta.md` |
| T5 | Evolução, Frango, Recordes e Perfil | `T5-evolucao-perfil.md` |

## Regras que continuam valendo

- `AGENTS.md`: teste antes, regra de negócio em `src/domain/` com teste, português simples.
- Sem push, sem publicar, sem merge na `main`. Nunca `git add -A`, `reset --hard`, `clean` ou `checkout -- .`. Nunca apagar arquivo nem teste.
- Não mudar números de treino ou dieta, regras de segurança ou textos de saúde. Exceção: os números das divisões do dono, que entram como ele escreveu.
- **Frango:** nunca durante a série; nunca perto de aviso de saúde, dor, segurança ou erro; no máximo um por tela.
- **Orçamento:** o JS e o CSS **iniciais** não sobem (205 KB e 26 KB). As telas novas entram por `import()` por aba. Os limites totais podem ir até JS 340 KB e CSS 40 KB, com registro na ADR 020.
- Os arquivos que só diferem em fim de linha (CRLF) e as imagens soltas em `docs/antes-depois/` não entram em commit.
- Terminal em `C:\Projeto-Treino` (C maiúsculo).
