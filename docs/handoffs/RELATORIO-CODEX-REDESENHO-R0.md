# R0 · Base visual concluída

A paleta v2, a Nunito local, os raios, as sombras, a marca e os ícones de instalação estão na branch `codex/redesenho`. O componente Frango aceita as 24 poses. As imagens são carregadas sob demanda e ficam fora do precache. Os ícones de instalação e a Nunito entram no precache. O build gera uma nova identificação para o cache do service worker a partir desses arquivos e do manifesto. A versão instalada será atualizada depois de uma publicação.

## Decisões e conferência

- `flame-ink` usa `#DB6A00` no claro e `#FFA43D` no escuro. No claro, mede 3,22:1 na página, 3,46:1 no cartão e 3,11:1 no fundo de aviso. O teste exige 3:1. `flame` continua disponível para arte e detalhes decorativos.
- O teste de formas confere botão de 999px, cartão de 24px, folha de 32px, campo de 14px e a sombra do cartão. Os testes das cores e do mascote passaram.
- Conferi Início, treino aberto, Dieta e Perfil no Chromium em 390×844 @2x, claro e escuro. O script também verificou foco após Tab nas quatro telas. A Nunito mudou algumas quebras de linha. Os layouts de execução, descanso e conclusão seguem os da versão anterior até a R1. O aviso de offline nas capturas é do servidor de desenvolvimento.
- Capturas [antes](capturas-redesenho/r0/antes/) e [depois](capturas-redesenho/r0/depois/). Para reproduzir, rode `node scripts/capturas-redesenho-r0.cjs antes|depois` com o Vite aberto. Para a versão anterior, aponte `FITNEZ_CAPTURAS_URL` para um Vite no ponto de retorno.

## Resultado

- `npm.cmd run check` passou em configuração (21 testes), TypeScript e Vitest (1.462 testes). No Worker, 7 de 8 passaram. O teste de observabilidade procura LF em `server/wrangler.toml`, que está com CRLF nesta cópia. Assim, o comando parou antes do build.
- `npm.cmd run build` separado passou. Gzip inicial de 176,1/205 KB de JS e 21,8/26 KB de CSS. Total de 277,9/300 KB de JS e 30,6/32 KB de CSS.
- No Playwright, passou o teste existente de rodapé com descanso ativo em 320×640.
- O ponto de retorno anterior ao redesenho é `ponto-seguro-antes-redesenho`. Consulte `git diff --stat ponto-seguro-antes-redesenho..redesenho-r0-ok` para a lista completa dos arquivos da R0 e das referências.

## Para o dono apagar

- `public/fonts/figtree-latin-wght-normal.woff2`
- `public/fonts/figtree-latin-ext-wght-normal.woff2`
- `public/fonts/Figtree-OFL.txt`
