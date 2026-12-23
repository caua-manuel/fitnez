# ADR 017 — Lembretes por push

Fitnez usa o Worker próprio `fitnez-push`, com URL, VAPID e armazenamento próprios. O plano, a rotina, o conteúdo das refeições e o histórico ficam no aparelho.

Um Durable Object com SQLite no plano grátis mantém o registro com hash SHA-256 do código, inscrição de push (endpoint e chaves), fuso IANA, horários escolhidos, última data de envio por tipo e data da última atualização. Uma única instância coordena alterações e envios concorrentes. Cada tipo pode ser enviado uma vez por dia local. Reserva-se a data antes do envio para evitar duplicatas quando o resultado da rede é incerto. O cron roda a cada 15 minutos, em lotes de até 24 inscrições por chamada ao objeto, com TTL de 2 h e urgência normal. Respostas 404 ou 410 do provedor e 60 dias sem atualização removem a inscrição.

Os limites adotam janelas fixas e globais de 30 chamadas por hora por hash e 120 por minuto por rota. Os contadores técnicos separados guardam somente a chave (hash ou rota), a janela, a contagem e a expiração. Expiram no fim da janela e são removidos no próximo cron. O Worker atende CORS somente para a origem do Fitnez, aceita corpo de até 4 KB e mantém logs e traces desativados. A chave privada VAPID fica no secret do Worker.

Texto aprovado para o Perfil e o README: “Se você ligar os lembretes, o Fitnez guarda num servidor apenas o endereço de notificação do aparelho e os horários escolhidos. Nada do seu treino ou da sua dieta sai do aparelho.”

O dono gera as chaves, configura e publica o Worker, fornece a URL e a chave pública no build e executa o teste com o iPhone físico. Veja a [especificação](../especificacoes/lembretes-push.md) e a [cobertura do plano grátis](https://developers.cloudflare.com/workers/platform/pricing/).

## Mudança de 23/12/2026 (issue #31)

O servidor apaga inscrições sem atualização há 60 dias, e o app só atualizava ao mudar a configuração: o lembrete parava mesmo com o app em uso. O app agora renova a inscrição ao abrir, no máximo 1 vez por dia e só com lembrete ligado. Com isso, o campo "última atualização", que já existia no servidor, passa a mostrar o último dia em que o app foi aberto.

Texto proposto para o Perfil e o README, **pendente da aprovação do dono**: “Se você ligar os lembretes, o servidor guarda só o endereço de notificação, os horários e o último dia em que o app foi aberto.”
