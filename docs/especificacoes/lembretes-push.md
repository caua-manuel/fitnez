# Especificação: lembretes por push (servidor do Fitnez)

Data: 01/12/2026. Só especificação, nada implementado. Decisão de arquitetura no ADR 017 (a escrever na tarefa 1). Pré-requisito: a ponte do Capi validada no iPhone (push com app fechado, toques duplos, reinstalação, Atalho sem confirmação).

## 1. O que o usuário ganha
| Lembrete | Quando | Toque abre |
|---|---|---|
| Treino do dia | Todo dia, padrão 10:00 | `#treino/_/hoje` |
| Anotar a comida | Todo dia, padrão 20:30 | `#dieta` |
| Fim do descanso (fase 2) | Ao terminar o descanso, com o app em segundo plano | a execução em andamento |

Cada lembrete liga e desliga sozinho no Perfil. Tudo desligado por padrão.

## 2. Princípios (não negociáveis)
- **O servidor não sabe nada de treino nem de dieta.** O push vai só com o tipo (`treino`, `dieta`, `descanso`). Quem escreve o texto é o service worker, lendo um resumo guardado no próprio aparelho.
- Sem login. Cada instalação gera um código secreto aleatório de 32 bytes no aparelho; o servidor guarda só o SHA-256 dele.
- Worker **próprio do Fitnez** (não compartilhado com o Capi): chaves VAPID, armazenamento e URL próprios. O código pode ser copiado do Capi.
- Sem logs de dados, IP ou user-agent; observability desligado no `wrangler.toml`.
- Chave privada VAPID só em `wrangler secret`; nunca no repositório (`.dev.vars` no `.gitignore`).
- Os dados principais continuam só no aparelho. O servidor não é backup.
- O código secreto **não entra** no backup JSON, no CSV nem no compartilhar plano. Restaurar em outro aparelho exige ativar os lembretes de novo.

## 3. O que o servidor guarda (e nada mais)
| Campo | Exemplo | Por quê |
|---|---|---|
| `hash` | SHA-256 do código | identificar a instalação sem saber o código |
| `subscription` | endpoint e chaves do push do aparelho | sem isso não há como mandar push |
| `tz` | `America/Sao_Paulo` | calcular o horário local |
| `treino` | `"10:00"` ou ausente | horário do lembrete |
| `dieta` | `"20:30"` ou ausente | horário do lembrete |
| `ultimoEnvio` | data por tipo | não mandar duas vezes no mesmo dia |
| `atualizado` | data | limpeza de inscrições abandonadas |

Limpeza: inscrição removida quando o serviço de push responder 404 ou 410, ou quando ficar 60 dias sem nenhuma atualização vinda do app.

## 4. Rotas
Base: `https://<nome>.workers.dev/v1`. Todas com `Authorization: Bearer <código>`, corpo JSON pequeno (máx. 4 KB), CORS só para `https://caua-manuel.github.io`.

| Método e rota | Corpo | Faz |
|---|---|---|
| `PUT /inscricao` | `subscription`, `tz`, `treino?`, `dieta?` | cria ou atualiza a inscrição deste código |
| `DELETE /inscricao` | — | apaga tudo deste código |
| `POST /teste` | — | manda um push de teste ("Lembretes ativados") |
| `POST /descanso` (fase 2) | `segundos` (15 a 600) | agenda um push `descanso` |
| `DELETE /descanso` (fase 2) | — | cancela o push de descanso pendente |

Validação: horário `HH:MM` em passos de 15 min; `tz` da lista IANA; `subscription.endpoint` só de serviços de push conhecidos (Apple, Google, Mozilla). Respostas sem eco de dados.
Limites: 30 chamadas por hora por código; 120 por minuto no total da rota; acima disso, 429.

## 5. Agendamento
- Cron Trigger a cada 15 minutos. A cada execução: para cada inscrição, se o horário local de `treino` ou `dieta` caiu na janela dos últimos 15 minutos e ainda não foi enviado hoje, manda o push e grava `ultimoEnvio`.
- Envio com TTL curto (2 h) e `urgency: normal`; se o aparelho estiver desligado por mais tempo, o lembrete expira em vez de chegar atrasado.
- Fase 2 (descanso): Durable Object com alarme no horário exato. Precisão esperada de alguns segundos. Conferir antes se o plano grátis cobre Durable Objects com alarme; se não cobrir, a fase 2 não entra.

## 6. No aparelho
- **Ligar:** no Perfil, cada lembrete tem interruptor e horário. Ao ligar o primeiro: pede permissão (já existe em `src/pwa/notifications.ts`), cria a inscrição (`pushManager.subscribe` com a chave pública VAPID), gera o código se não existir e chama `PUT /inscricao`. Ao desligar o último: `DELETE /inscricao` e `unsubscribe`.
- **Onde fica o código:** em `settings.notifications`, mas fora da exportação, do CSV e do compartilhar (teste obrigatório).
- **Resumo para o service worker:** toda vez que o plano, a rotina ou a dieta mudar, o app grava num cache pequeno (Cache Storage, chave fixa) um JSON com: nome do treino de cada dia da semana e se há refeições sem registro hoje. O service worker lê só esse resumo.
- **Handler `push` em `public/sw.js`:** lê o tipo, lê o resumo e **sempre** mostra uma notificação (regra do iOS):
  - treino com treino no dia: "Hoje é {nome do treino}. Toque para começar."
  - treino em dia sem treino: "Hoje é dia de descanso. Que tal alongar 10 minutos?"
  - dieta com refeições sem registro: "Faltam {n} refeições para anotar hoje."
  - dieta com tudo anotado: "Dieta do dia anotada. Bom trabalho!"
  - descanso: "Descanso terminado. Próxima série de {exercício}." (sem resumo: "Descanso terminado.")
  - sem resumo legível: texto neutro do tipo ("Hora do treino de hoje.")
- **Toque:** o `notificationclick` atual já abre e valida a rota; o push só envia o tipo, e a rota vem de uma tabela fixa no service worker (nunca de URL vinda do servidor).
- **Rede:** CSP `connect-src` passa a incluir só a URL do Worker. O módulo de push é carregado sob demanda, só no Perfil.
- **Textos de privacidade:** README e Perfil deixam de dizer "nada sai do aparelho" sem ressalva: "Se você ligar os lembretes, o Fitnez guarda num servidor apenas o endereço de notificação do aparelho e os horários escolhidos. Nada do seu treino ou da sua dieta sai do aparelho."

## 7. Casos de borda e testes
1. Worker: rota sem Bearer → 401; código desconhecido em `DELETE` → 204 sem revelar nada; corpo grande ou horário inválido → 400; excesso → 429.
2. Worker: o cron manda uma vez por dia por tipo, mesmo com duas execuções na mesma janela; respeita o fuso; não manda se o horário foi removido.
3. Worker: 404/410 do serviço de push apaga a inscrição; 60 dias sem atualização apaga.
4. Worker: nenhum `console.log` com dados; teste que procura logs proibidos.
5. App: código fora do backup, do CSV e do compartilhar; restaurar backup não religa os lembretes.
6. App: ligar, mudar horário e desligar chamam a rota certa; falha de rede mostra aviso e deixa o interruptor desligado.
7. Service worker: os seis textos acima conforme o resumo; sem resumo, texto neutro; rota sempre interna.
8. Orçamento: JS inicial sem aumento além de 0,5 KB; CSP checada pelo `csp-check` existente.
9. iPhone (manual, pelo dono): lembrete chega com o app fechado e a tela bloqueada; toque abre o Fitnez instalado na tela certa; Capi e Fitnez instalados juntos não se confundem.

## 8. Tarefas (ordem)
1. ADR 017 (Worker próprio, dados guardados, textos de privacidade) e criar o projeto do Worker numa pasta `server/` do repositório, copiando do Capi o envio Web Push compatível com WebCrypto, o hash e os limites. Testes 1 a 4. **Sem publicar**: o `wrangler deploy` e os `wrangler secret` são do dono.
2. App: módulo de push sob demanda, código secreto fora do backup, Perfil com interruptores e horários, CSP. Testes 5, 6 e 8.
3. Service worker: handler `push`, resumo no Cache Storage, textos. Teste 7.
4. Dono: gerar VAPID, `wrangler secret`, `wrangler deploy`, pôr a URL e a chave pública no app, publicar e fazer o teste 9.
5. Fase 2, só se a fase 1 funcionar bem e o plano grátis permitir: fim do descanso com Durable Object.

## 9. Decisões do dono (padrões adotados até ele mudar)
- Horários editáveis no Perfil, em passos de 15 min (padrão 10:00 e 20:30).
- Lembrete de treino todo dia, com texto diferente em dia de descanso.
- Atalhos do iOS (chegar na academia) ficam fora desta versão; o atalho de ícone "Treino de hoje" já cobre o caso de abrir rápido.
