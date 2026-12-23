# ADR 027 — Lembretes específicos e pausa

Data: 23/12/2026. Status: implementada; **os textos e o aviso de privacidade esperam a aprovação do dono**. Altera a ADR 017. Issues: #31 e #32.

## Decisão

- Três lembretes, todos desligados no começo: treino, próxima refeição e resumo da semana (domingo). No máximo 2 por dia, mais o semanal.
- **Os textos são montados no aparelho**, um por dia, para as duas semanas seguintes. O service worker escolhe o do dia. O servidor nunca os vê.
- Lembrete de treino a partir das 18h fala de amanhã.
- Depois de "fiz" ou "hoje não", o app manda ao servidor uma data: sem avisos de treino até aquele dia. O motivo não vai. Sem internet, o aviso pode chegar.
- Uma semana sem abrir o app: o servidor para de avisar, sem apagar a inscrição. Na volta, o app pergunta antes de retomar.
- Nenhum texto cobra nem fala de falta. Sem texto para o dia, o aviso é curto e neutro, porque o iPhone exige mostrar algo a cada envio.

## O que o servidor guarda

| Dado | Situação |
| --- | --- |
| Endereço de notificação, chaves da inscrição e fuso | Igual |
| Horários | Igual, mais o do resumo semanal |
| Última atualização | Já existia; agora mostra o último dia em que o app foi aberto |
| `treinoQuietoAte` | **Novo.** Só uma data |

Texto do Perfil e do README, **pendente da aprovação do dono**: “Se você ligar os lembretes, o servidor guarda só o endereço de notificação, os horários, o último dia em que o app foi aberto e até que dia ficar em silêncio.” Substitui o da ADR 017.

## Ordem de publicação

O Worker novo precisa ser publicado **antes** do app. O Worker atual ignora a data de silêncio e recusa quem ligar só o resumo semanal. Publicar os dois é do dono.
