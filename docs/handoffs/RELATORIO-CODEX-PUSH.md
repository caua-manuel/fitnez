# Relatório dos lembretes por push

Branch local `codex/lembretes-push`. Ponto de retorno `ponto-seguro-push` em `f61114c`. Especificação registrada em `73e196f`.

| Fase | Status | Commit | Pendência |
| --- | --- | --- | --- |
| P1 · Worker | Verificada com testes e Wrangler local | `c3ee0bb` · `codex-push-p1-ok` | Publicar e configurar VAPID |
| P2 · Perfil | Verificada em 390×844, claro e escuro | `628d72c` · `codex-push-p2-ok` | Configurar as duas variáveis no build publicado |
| P3 · Service worker | Verificada com Cache Storage e evento de push simulado no Chromium | `codex-push-p3-ok` | Teste com iPhone físico, app fechado e tela bloqueada |

## Decisões

- O Durable Object com SQLite está disponível no plano grátis e coordena atualizações, limites e o cron em uma única instância. Os contadores técnicos expiram ao fim da janela e saem no próximo cron. A inscrição contém os campos da especificação. O cron divide o envio em lotes para caber no limite de subrequisições. Uma tentativa fica reservada antes da chamada ao provedor. Uma falha incerta de rede pode perder o lembrete daquele dia, para evitar duplicatas. [ADR 017](../decisoes/017-lembretes-push.md) · [Limites do Workers](https://developers.cloudflare.com/workers/platform/limits/).
- Do Capi, adaptei a leitura limitada do corpo, a validação da inscrição, o SHA-256, a janela fixa de chamadas, o transporte com tempo limite e sem redirecionamento, e o teste com vetor da RFC 8291. O envio Web Push foi implementado com WebCrypto para respeitar as dependências autorizadas.
- O cliente envia só o código no cabeçalho, a inscrição do navegador, o fuso e os horários ativos. O teste usa o tipo técnico `teste`. Ao restaurar num aparelho novo, os lembretes ficam desligados. Na instalação atual, restaurar um backup preserva a preferência de push já ativa no aparelho.
- O resumo fica em um cache local por base. Se a contagem de refeições pertencer a outro dia, a notificação usa texto neutro. O carregamento do Perfil e o dos controles de push são sob demanda. Sem configuração, o build mantém a CSP original e oculta os controles diários.
- O Wrangler local confirmou PUT e DELETE com 204, POST de teste sem inscrição com 404, resposta 429 acima do limite e execução do cron com 200. Os testes de navegador interceptaram o Worker. A entrega pelo serviço de push real fica para o teste no iPhone.

## Verificações

```text
npm run check
Configuração: 21 testes passaram
App: 1457 testes passaram
Worker: 8 testes passaram
Carga inicial (gzip): JavaScript 176,4 KB de 205 KB; CSS 21,6 KB de 26 KB.
Total (gzip): JavaScript 281,5 KB de 300 KB; CSS 30,4 KB de 32 KB.
Maior chunk sob demanda (gzip): JavaScript 12,2 KB de 20 KB; CSS 2,7 KB de 4 KB.
```

O check também passou sem configurar o Worker. JavaScript inicial no build padrão antes da mudança: 190.930 bytes (186,5 KB). Depois: 180.631 bytes sem Worker e 180.662 com Worker (176,4 KB nos dois casos). O Playwright passou em 13 testes no build padrão e 3 no build simulado. Quatro desses testes são novos.

Os testes de navegador com configuração simulada cobriram os controles, teclado, foco, falha de rede, edição, teste, exclusão e atualização do resumo local. O teste sem configuração conferiu a ausência de controles e a CSP original. Capturas em `capturas/lembretes/perfil-claro.png` e `capturas/lembretes/perfil-escuro.png`.

Saída de `git diff --stat origin/main...HEAD`:

```text
 .gitignore                                 |    4 +
 README.md                                  |    6 +-
 docs/decisoes/017-lembretes-push.md        |   11 +
 docs/especificacoes/lembretes-push.md      |   91 ++
 docs/handoffs/PASSO-A-PASSO-DEPLOY-PUSH.md |   61 +
 docs/handoffs/RELATORIO-CODEX-PUSH.md      |   92 ++
 package.json                               |    2 +-
 public/sw.js                               |   41 +
 scripts/csp-check.test.ts                  |    9 +
 scripts/csp-check.ts                       |    9 +-
 scripts/push-origin.ts                     |   10 +
 scripts/verify-build.ts                    |    5 +-
 server/.dev.vars.example                   |    1 +
 server/package-lock.json                   | 2134 ++++++++++++++++++++++++++++
 server/package.json                        |   16 +
 server/scripts/vapid.mjs                   |    9 +
 server/src/api.ts                          |  133 ++
 server/src/limits.ts                       |   11 +
 server/src/schedule.ts                     |   74 +
 server/src/web-push.ts                     |   85 ++
 server/src/worker.ts                       |   92 ++
 server/test/encryption.test.ts             |   35 +
 server/test/rfc8291.ts                     |   12 +
 server/test/worker.test.ts                 |   98 ++
 server/tsconfig.json                       |   12 +
 server/wrangler.toml                       |   30 +
 src/app/App.tsx                            |    4 +-
 src/application/repository.ts              |    7 +-
 src/data/capacity.ts                       |   31 +-
 src/data/validation.ts                     |   18 +-
 src/domain/diet.ts                         |   12 +-
 src/domain/pushSummary.ts                  |   19 +
 src/features/dieta/dietData.ts             |    6 +-
 src/features/perfil/LembretesPush.tsx      |  103 ++
 src/features/perfil/Perfil.tsx             |   17 +-
 src/features/perfil/perfil.css             |    7 +
 src/pwa/push-summary.ts                    |   17 +
 src/pwa/push.ts                            |   56 +
 src/pwa/usePwa.ts                          |   13 +
 tests/e2e/lembretes-push.spec.ts           |  158 ++
 tests/integration/push-privacidade.test.ts |   54 +
 tests/unit/push-service-worker.test.ts     |   66 +
 tests/unit/push-summary.test.ts            |   18 +
 vite.config.ts                             |   13 +-
 44 files changed, 3669 insertions(+), 33 deletions(-)
```

## Publicação e retorno

O dono pode seguir o [passo a passo de publicação](PASSO-A-PASSO-DEPLOY-PUSH.md). Deploy, push do Git e teste no iPhone estão pendentes. O aviso automático de fim de descanso fica para outra fase.

```powershell
git switch main
git show --no-patch ponto-seguro-push
```

## Publicação

A tentativa de 1º de dezembro de 2026 parou às 17h09 (horário de Brasília), no passo 2c. O `npx wrangler login` abriu o navegador, mas terminou com código 1 e a mensagem `Timed out waiting for authorization code, please try again.`

A correção do singular está no commit local `3eb97ae`, agora apontado pela tag `codex-push-p3-ok`. O `npm run check` passou com 1.457 testes do app, 8 do Worker e 21 de configuração. O JavaScript inicial ficou em 176,4 KB gzip. O `npm ci` do Worker passou e seu resumo de auditoria sinalizou três vulnerabilidades de severidade alta. O par VAPID foi gerado em `server/.dev.vars`.

URL e horário de deploy do Worker pendentes. As verificações HTTP da etapa 2f não foram executadas. A configuração do Pages, o commit de publicação e o workflow do GitHub Actions também estão pendentes.

Depois de publicar, abra o Fitnez pelo ícone no iPhone. Em **Perfil → Notificações**, ligue um lembrete para 15 a 30 minutos à frente e use **Enviar teste**. Feche o app, bloqueie a tela e aguarde o lembrete agendado. Toque na notificação para conferir se ela abre a tela certa.

Em emergência, remova `VITE_PUSH_URL` e `VITE_PUSH_PUBLIC_KEY` de `pages.yml` e publique o app novamente para esconder os lembretes. O dono pode remover o Worker depois com `wrangler delete --name fitnez-push`.

### Retomada em 2 de dezembro de 2026

- Antes de enviar o segredo, confirmei `name = "fitnez-push"` em `server/wrangler.toml`. A consulta de deployments devolveu o código Cloudflare `10007`, pois esse Worker ainda não existia na conta.
- O segredo `VAPID` foi enviado a partir do arquivo existente do Fitnez. A lista confirmou somente o nome `VAPID`. O binding `REMINDERS` aponta para o Durable Object `Reminders` do próprio Worker.
- A Cloudflare registrou a versão `a5ff2fcb-1225-4f94-9284-4fed59c6f385` às **00h34min41s (Brasília)**. A URL do Fitnez é [`fitnez-push`](https://fitnez-push.capi-ponte-apple-pay.workers.dev) e é distinta da URL do Capi. O Capi não foi alterado.
- HTTP (PUT sem Authorization, OPTIONS do Fitnez, OPTIONS de outra origem, respectivamente) `401`, `204`, `403`.
- O build local de produção passou com 1.457 testes do app, 8 do Worker e 21 de configuração. JavaScript inicial de 176,4 KB gzip. A CSP de conexão permite `'self'` e a URL do Worker.
- O commit `fdc000f` chegou à `main` com os lembretes e o plano manual habilitados. O [workflow de publicação](https://github.com/caua-manuel/fitnez/actions/runs/46803894752) passou, incluindo o job `publicar`, concluído às **00h45min19s (Brasília)**. A [página pública](https://caua-manuel.github.io/fitnez/) respondeu com HTTP `200` e a CSP esperada.
- Pendente no iPhone físico. Abra o app instalado, ligue um lembrete para 15 a 30 minutos à frente e toque em **Enviar teste**. Feche o app, bloqueie a tela e confira se o lembrete agendado chega e abre a tela esperada.
