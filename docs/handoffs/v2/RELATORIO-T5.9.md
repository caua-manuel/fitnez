# Relatório T5.9: testes que mediam antes de a tela nova aparecer

Execução 48852378974 do GitHub Actions (commit 7df55e2): `tests/e2e/v2-t3-1.spec.ts` › "b) botões fixos de rodapé na coluna do app" falhou em 390, 768 e 1366 px com `TypeError: Cannot read properties of null (reading 'x')`.

O trace mostra a sequência:

1. O teste toca em "Usar" em Divisões, e a URL vira `#treino/montar/0`.
2. Ele confere que `.v2-rodape` está visível, e passa. Mas esse ainda é o rodapé de **Divisões**.
3. Três milissegundos depois, pede a posição dele e recebe `null`. A tela de Montar estava carregando ("Abrindo…"), e o rodapé antigo já tinha saído.

O app não estava quebrado: era o teste que media cedo demais. A correção ficou só nos testes. App e workflow não mudaram.

## O padrão procurado

Leituras que não esperam a tela, feitas logo depois de navegar (`goto`) ou de tocar num botão que troca de tela ou abre uma folha:

- `boundingBox()`, `count()`, `isVisible()`, `textContent()`, `allTextContents()`, `getAttribute()`;
- `evaluate` com `getBoundingClientRect` ou `scrollHeight`;
- localizadores que valem para a tela anterior também ("o primeiro h1", "o último botão de main", `.v2-rodape`, `.dv2-op`).

A correção em todos os casos: antes de ler, esperar um elemento que **só existe na tela nova**, como o título dela ou um botão próprio. Quando a medida é de algo que entra animado (folha, menu, descanso), esperar também a animação terminar.

## Testes que mudaram

| Arquivo | Teste | O que espera agora |
| --- | --- | --- |
| `v2-t3-1.spec.ts` | b) botões fixos de rodapé (390, 768, 1366) | `naColuna` ganhou o parâmetro `tela`. Antes de cada medida, espera o título da pergunta 1, de "Seu plano está pronto!", de "Como você quer dividir seus treinos?" e de "Adicionar ao …", ou o link "+ Adicionar exercício" em Montar. |
| `v2-t3-1.spec.ts` | a) calorias (`metasDoDia`) | Espera a página do Início antes de contar o cartão de calorias, e o título "Dieta" antes de ler o anel. Antes, "um h1 qualquer" podia ser o da tela anterior, e o `count()` dava 0 sem falhar. |
| `v2-t2.spec.ts` | 1. com treino aberto, o último elemento de cada aba pode ser tocado | Espera o título de cada aba antes de procurar "o último botão de main". **Falhava na simulação lenta.** |
| `v2-t2.spec.ts` | Barra de abas flutuante em todas as abas | Espera o título de cada aba antes de medir a barra. |
| `v2-t2.spec.ts` | Frango sem internet | Só desliga a internet depois de o app estar guardado para uso offline: "Disponível offline", service worker pronto e a página sob ele. **Falhava na simulação lenta**: o código da aba Treino ainda não estava guardado. |
| `v2-t5-1.spec.ts` | e) todas as telas com barra de abas terminam acima dela | Espera o título próprio de cada uma das 7 telas, ou a página do Início, em vez de "o primeiro h1". |
| `v2-t5-2.spec.ts` | 1, 2 e 3) todas as telas dizem o mesmo treino do dia | Espera a folha "Começar o plano nesta semana?" **ou** a execução aparecerem antes de decidir. O `isVisible()` logo depois do toque podia não ver a folha ainda. |
| `v2-t5-2.spec.ts` | 4 e 5) cardápio gerado de verdade | Espera o título da refeição aberta (Café da manhã, Almoço…) antes de ler os itens. Antes, o `.dv2-op` podia ser o da refeição anterior. |
| `v2-t5-3.spec.ts` | acabamentos: foto que combina com o prato | A mesma espera pelo título da refeição. |
| `v2-t5-5.spec.ts` | 10. 375 × 667 › execução, descanso e folhas | Novo auxiliar `semAnimacao`, que espera as animações com fim. É usado no `alcancavel` (folhas "Trocar só hoje" e "Lista do treino"), no menu "Opções da série 1" e no descanso ("Começar série 2 agora"). Antes, as medidas podiam sair no meio da entrada animada, como aconteceu na folha "Concluir o treino?" na T5.8. |

Conferidos e mantidos como estavam, porque já esperavam a própria tela:
- `t1.spec.ts` (visual): cada tela tem `pronta`.
- `v2-t1.spec.ts`.
- `v2-t2` "4. Concluir série" (`expect.poll`) e "Boas-vindas".
- `v2-t5-1` b), com `avisoEFundo` depois de um elemento da tela, e c).
- `v2-t5-3` 1, 2 e 4.
- `v2-t5-4`.
- `v2-t5-5`, as contagens da carga, que já esperam "Série 1 concluída" desde a T5.6.

## Simulação de máquina lenta

Feita fora do Git, com arquivos temporários apagados no fim:

- **Proxy local:** atrasa em 400 ms cada arquivo `.js` e `.css`. É isso que deixa lentas as telas carregadas sob demanda, como no GitHub.
- **Um núcleo só:** o Node e o Chromium do teste ficam restritos a um núcleo do processador.
- **Configurações do GitHub:** `VITE_BASE_PATH=/fitnez/`, `VITE_MANUAL_PLAN=1` e a configuração de push. As repetições automáticas ficam desligadas (`--retries=0`), para nenhuma falha passar escondida.

Antes das correções, `test:v2` uma vez: **2 falhas** (`v2-t2` "1. com treino aberto…" e "Frango sem internet") e 110 aprovados.

Depois das correções:

- **`test:v2` na simulação lenta, `--repeat-each=3 --workers=1`, um núcleo, `--retries=0`: 336 aprovados, 0 falhas** (50,2 min).
  - Na primeira tentativa, o "Frango sem internet" ainda falhava. Ele esperava o texto "Disponível offline", que não existe no Início v2. Troquei pela espera do service worker pronto e controlando a página, a mesma do `v2-t4`. Só o `v2-t2`, 3 vezes, passou em 39 de 39. A rodada completa acima veio depois dessa troca.
- **Suíte inteira uma vez, com as configurações do GitHub:**
  - `typecheck` e build (base `/fitnez/`): passaram.
  - `npm test`: 1629 de 1629.
  - `test:config`: 21 de 21.
  - `npm run test:e2e` (e2e e visual): **368 aprovados, 0 falhas, 0 repetições**. Os 4 pulados são os de `lembretes-push`, que dependem da configuração de push.
  - Na primeira vez, o `npm test` falhou com "Vitest failed to find the current suite". Ele foi chamado enquanto a rodada lenta ainda encerrava, e passou inteiro quando rodou sozinho. Nenhum teste de unidade foi alterado.
