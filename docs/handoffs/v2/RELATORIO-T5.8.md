# Relatório T5.8: as duas falhas do GitHub Actions na execução 48166732781

A execução 48166732781 (commit 36a911c) falhou em dois testes que passavam no Windows:

- `tests/visual/t1.spec.ts` › PreviaDivisao: 10,6% de pixels diferentes (limite 8%).
- `tests/e2e/v2-t5-5.spec.ts` › 375 × 667: "Concluir assim mesmo" terminava em 669 (limite 667).

Os limites dos testes e a referência do desenho (`docs/redesenho/telas/r5/02-PreviaDivisao.webp`) não mudaram.

## 1. PreviaDivisao: o que o GitHub mostrou (antes da correção)

As três imagens têm 780 × 3520 px (390 × 1760 CSS, escala 2):

| GitHub (Linux) | Local (Windows) | Referência (r5/02) |
| --- | --- | --- |
| ![GitHub](t5.8/previa-github-linux.png) | ![Local](t5.8/previa-local-windows.png) | ![Referência](../../redesenho/telas/r5/02-PreviaDivisao.webp) |

Onde estão os pixels diferentes (vermelho):

| GitHub × referência: 10,6% | Local × referência: 1,6% |
| --- | --- |
| ![diff GitHub](t5.8/diff-github-vs-referencia.png) | ![diff local](t5.8/diff-local-vs-referencia.png) |

As três respostas:

- **A fonte é Nunito nas duas?** Sim. O trace do GitHub mostra `GET /fitnez/fonts/nunito-latin-wght-normal.woff2` com status 200 e tipo `font/woff2`. O caminho já tem `/fitnez/`, e o nome do arquivo está todo em minúsculas, igual ao da pasta `public/fonts/`. No Windows, a mesma medição dá `document.fonts`: `Nunito 500 800 loaded`. O `font-display` é `swap`, mas o teste espera `document.fonts.ready` antes de capturar. Não é fonte faltando.
- **Algum texto quebra em mais linhas no Linux?** Sim, em duas linhas que estavam no limite da largura:
  - "Semana sugerida · dias livres para esporte e descanso" (13 px, peso 800) mede 332,1 px no Windows, para 330 px disponíveis, e por isso o "descanso" desce para a 2ª linha, como no desenho. No Linux, o negrito sai cerca de 1,4% mais estreito (cerca de 327,5 px) e cabe numa linha só.
  - O subtítulo (14 px, peso 600) faz o contrário: no Linux ele sai cerca de 1% mais largo, e o "em" de "Foco em" desce para a 2ª linha. No Windows, a 1ª linha mede 354 de 358 px.
- **Onde estão os pixels diferentes?** No GitHub, o cartão "Semana sugerida" fica uma linha mais baixo (26 px na imagem), e tudo o que vem embaixo sobe essa linha: os quatro cartões de treino, a nota e o botão. Por isso o diff mostra cada linha da lista duas vezes, uma na posição da referência e outra na da captura. As letras em si têm a mesma forma nas duas capturas. Não é só suavização de borda.

## 2. Correção da PreviaDivisao (quebra de linha)

A quebra de linha agora não depende do sistema:

- `.pv-rotulo` ganhou `max-width: 300px`. A 1ª linha, até "e", mede cerca de 270 px, e o texto inteiro cerca de 330 px, então a folga é de cerca de 10% para cada lado. O "descanso" vai sempre para a 2ª linha, como no desenho.
- O subtítulo da prévia (`.pv-tela .v2-sub`) ganhou `max-width: 345px`. "…Foco" mede 333 a 337 px e "…Foco em" 354 a 358 px, então o "em" desce sempre. No desenho ele cabe na 1ª linha por 4 px, folga pequena demais para dar o mesmo resultado nos dois sistemas. A diferença com o desenho fica sendo essa palavra.

Resultado no Windows depois da correção: 1,7% (antes 1,6%).

![Depois](t5.8/previa-local-windows-depois.png)

## 3. Folha "Concluir o treino?" a 375 × 667

![GitHub, antes](t5.8/concluir-375-github-antes.png) ![Depois](t5.8/concluir-375-depois.png)

**Antes:** a folha inteira rolava e os botões ficavam presos no pé com `position: sticky`. A captura do GitHub (à esquerda) foi feita ainda durante a animação de entrada da folha: o fundo estava esmaecido e a folha, deslocada para baixo. Nesse momento, o botão terminava a 2 px da borda.

**Agora:**

- A folha não rola (`overflow: hidden`).
- A lista de exercícios rola dentro dela (`.r1-confirm .r1-pending`, com `min-height: 0` e `overflow-y: auto`).
- Os dois botões ficam fixos embaixo da lista, acima do respiro de 22 px (mais a área segura) da folha. A posição deles não depende da fonte nem do número de linhas do texto.

O teste foi reescrito para exigir mais, não para aceitar mais. Ele:

- espera a animação de entrada terminar;
- confere que a lista rola por dentro e que a folha não rola;
- confere que os dois botões ficam abaixo da lista;
- exige que terminem pelo menos 16 px acima da borda de baixo (`≤ 651`, antes `≤ 667`).

## 4. Suíte completa (Windows, com as configurações do GitHub)

Variáveis: `VITE_BASE_PATH=/fitnez/`, `VITE_MANUAL_PLAN=1`, `VITE_PUSH_URL` e `VITE_PUSH_PUBLIC_KEY` do workflow, `CI=true`.

- `test:config`, `typecheck` e build ("Artefato verificado: base /fitnez/; 237 arquivos; 101 URLs de precache"): passaram.
- `npm test`: 1629 testes em 89 arquivos, todos aprovados.
- `npm run test:e2e`, os dois projetos (e2e e visual), que incluem todo o `test:v2`: **368 aprovados, 0 falhas, 0 repetições**. Os 4 pulados são os de `lembretes-push`, que dependem da configuração de push e também são pulados no GitHub.
- `npm --prefix server test`: no Windows, 7 de 8 passam. O que falha ("Worker sem console, logs ou traces") procura `]\nenabled = false` no `server/wrangler.toml`. O Git guarda o arquivo com LF, e a cópia no Windows está com CRLF. No Linux do GitHub ele passa: a execução 48166732781 chegou ao `test:v2`. Esse teste não foi alterado.
