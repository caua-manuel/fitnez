# Relatório T5.10: o Frango de volta ao Início e também sem internet

O dono abriu o app publicado no celular e disse: "ainda não tá igual às telas que definimos, quase não aparece o mascote, o ícone também não é o Frango".

## O que foi conferido

Comparei, lado a lado, cada tela do desenho (`docs/redesenho/telas/r1` a `r6`) com a captura do app no mesmo tamanho (390 × 844):

- as 30 telas cobertas pelos testes visuais (r2 a r6);
- as telas do treino em andamento (r1), capturadas à parte porque nenhum teste visual as cobre.

## Causas encontradas

1. **Cartão "Hoje" do Início, no dia de treino, sem o Frango.**
   - O desenho r2/01 tem o Frango de faixa e halteres (`frango-estagio-2`) no quadro bege.
   - O app mostrava três miniaturas de exercícios. Isso era a pergunta 1 do RELATORIO-T2 ("Arte do cartão Hoje"), que ficou sem resposta.
   - É a tela que o dono mais vê, então dava a impressão de que o mascote tinha sumido.
2. **Frango fora do cache offline.**
   - As 24 poses não entravam no precache, e o componente `Frango` escondia a imagem quando o aparelho estava sem internet.
   - Com sinal fraco ou sem rede (na academia, por exemplo), o mascote sumia de **todas** as telas.
3. **Frango esticado.**
   - As 24 poses não são quadradas: vão de 213 × 320 a 320 × 286 px.
   - O componente desenhava todas num quadrado. Nas telas sem uma regra própria, o mascote ficava esticado; no Fim do dia, por exemplo.
4. **Botão "Editar" do Detalhe do treino** preto, quando no desenho é roxo. É um detalhe pequeno.

As outras telas com o Frango já seguiam o desenho:
- Boas-vindas, descanso entre séries, dia de descanso, refeição, Fim do dia, Evolução, Evolução do Frango, Recordes, Perfil, as 8 perguntas e Plano pronto.

As diferenças que sobram são de dados de exemplo ou foram decisões anteriores, e ficaram como estavam:
- os avisos de segurança;
- "Alongar 10 min", que seria conteúdo novo de treino e fica para o dono decidir;
- o texto do dia de descanso, escrito pelo dono.

## O que mudou

| Arquivo | Mudança |
|---|---|
| `src/features/v2/inicio/InicioV2.tsx` | O cartão "Hoje" mostra o Frango do estágio atual, o mesmo do Perfil e da Evolução (`progressoDoFrango`), no lugar das miniaturas. |
| `src/features/v2/inicio/inicio-v2.css` | Sai a regra `.ini-miniaturas`, que não é mais usada. No cartão "Hoje", a imagem tem 124 px de largura e altura automática, como no desenho (124 × 116,6 px, cortando 3 px de cada lado do quadro de 118 px). |
| `src/pwa/build.ts` | As poses do Frango entram no precache: 24 arquivos, cerca de 560 KB. O precache vai a cerca de 2,0 MB em 124 arquivos. |
| `scripts/verify-build.ts` | A verificação do build passa a exigir as poses do Frango no precache. |
| `src/ui/Frango.tsx` | Não esconde mais a imagem sem internet. Ela só some se falhar de fato, sem ícone quebrado. Passa a usar `object-fit: contain`: o quadrado reserva o espaço e o desenho não estica. |
| `src/features/v2/treino/treino-v2.css` | O "Editar" do Detalhe do treino fica roxo (`--fz-brand`), como no desenho. |
| `tests/e2e/v2-t2.spec.ts` | "Início, dia de treino" exige uma única imagem no cartão "Hoje", o `frango-estagio-2`, carregada. "Frango sem internet" foi reescrito: sem internet, o Frango continua visível, vindo do cache, e nada vai para o console. |

Isso muda o que o R0 (`docs/redesenho/R0-base-visual.md`) e o RELATORIO-T2 diziam ("Frango fora do precache"). A troca veio do pedido do dono para o mascote aparecer.

## O ícone do app

Os ícones publicados (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` e `apple-touch-icon.png`) já são o Frango desde a publicação de 11/12.

O ícone da tela de início é copiado uma vez, quando o app é adicionado ao celular:
- no iPhone, ele não muda com uma atualização;
- no Android, o Chrome pode levar alguns dias para trocar.

Para ver o Frango no iPhone:
1. Faça um backup em Perfil › Fazer backup.
2. Remova o app da tela de início e adicione de novo pelo Safari.
3. Restaure em Boas-vindas › "Já tenho um backup".

Remover o app sem o backup apaga os dados.

## Verificação

Rodado com as configurações do GitHub (`/fitnez/`, plano manual, push):

- `npm run typecheck`: sem erros.
- `npm test`: 1629 de 1629 testes de unidade.
- `npm run test:config`: 21 de 21.
- `npm run build` com a verificação do build: o precache tem 1.998.682 bytes em 124 URLs, com as poses do Frango.
- `npm run test:v2`: 112 de 112.
- `npm run test:e2e` (e2e e testes visuais): 368 aprovados e 4 pulados, os de lembretes, pulados também no GitHub.

Diferença para o desenho, no teste visual (`docs/handoffs/v2/diff/`, limite de 8%, que não mudou):

| Tela | Antes | Depois |
|---|---|---|
| Início (r2/01) | 2,7% | 2,1% |
| Fim do dia (r3/05) | 5,3% | 4,5% |

As outras telas não mudaram.

![Desenho à esquerda, app à direita](t5.10/inicio-desenho-x-app.png)

