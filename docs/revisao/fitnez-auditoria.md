# Fitnez: auditoria de uso (Fase 1 da V2)

22/12/2026. App publicado em https://caua-manuel.github.io/fitnez/, versão `b6576a5`.

## Em uma página

**O registro é rápido. O que falha é o resto da vida.** Começar o treino custa 1 toque e registrar uma série custa 1. Mas o app só funciona bem para quem segue o plano à risca:

1. **Faltou, o treino some.** No dia seguinte o Início mostra o próximo treino da agenda e não fala do que ficou para trás.
2. **Duas faltas na semana zeram a ofensiva.** No teste, 23 virou 0. É a sequência punitiva que a V2 não quer.
3. **Comeu fora, conta 0 kcal.** O anel de calorias fica errado justamente no dia fora do plano.
4. **Não dá para registrar o treino de ontem.** Todos os botões gravam no dia de hoje.
5. **Metade dos toques do treino é para sair do descanso.** São 33 de 70.
6. **A melhor tela da dieta está escondida.** O "Fim do dia" registra uma refeição com 1 toque, mas só abre pela notificação.

O que já está bom e deve ficar: o botão "Começar treino" no Início, a sugestão de carga, o uso sem internet, a retomada do treino e os botões grandes.

## Como foi medido

- **Site publicado**, em WebKit (motor do Safari), tela de 390 × 844. O teste sem internet foi em Chromium.
- **Usuário novo:** cadastro completo com dados fictícios. **Usuário com dados:** o plano de exemplo do próprio app, com cerca de 4 semanas de registros.
- **Faltas:** o relógio do navegador foi adiantado, sem registrar nada nos dias pulados.
- Cada toque foi contado, inclusive em campos. A digitação não entra na conta.
- Nenhuma notificação foi ligada.

**Limites.** Não houve teste em iPhone físico, na academia nem com mão suada. O app não mede uso, então nada aqui prova o que você usa ou não. Os motivos da parada são hipóteses para a entrevista.

## 1. Histórico do projeto

| Item | Situação |
| --- | --- |
| Primeiro commit | 12/11/2026 |
| Último commit de produto | 15/12/2026 (`b6576a5`): mascote no Início e sem internet |
| Volume | 125 commits em 33 dias, 23 ADRs |
| Redesenho atual no ar | desde 11/12/2026 |
| Issues | nenhuma, aberta ou fechada |
| PRs | 20 abertos, todos do Dependabot e de ferramentas de auditoria copiadas no repositório, não do app |

As ADRs ficam em `docs/decisoes/`; a pasta `docs/adr/` não existe.

**O ADR 017 já resolve a ponte de push.** Existe um Worker separado, `fitnez-push`, com chaves VAPID próprias e sem dado de treino ou dieta no servidor. O site publicado já aponta para ele. Falta confirmar se os lembretes chegam no seu iPhone.

## 2. Mapa do código (onboarding-engineer)

**Em uma linha:** app React sem servidor de dados, que guarda tudo no IndexedDB do aparelho.

| Parte | Onde |
| --- | --- |
| Entrada e rotas | `src/app/App.tsx`, `src/app/router.ts` |
| Regras puras, testadas | `src/domain/` |
| Gravação no aparelho | `src/data/`, `src/application/` |
| Telas atuais | `src/features/v2/` e `src/features/treino/Executar.tsx` |
| Uso sem internet e notificações | `public/sw.js`, `src/pwa/` |
| Servidor de lembretes | `server/` |

**Caminho de uma série:** `InicioV2` abre `Executar`. A sugestão vem de `suggestNext` e `placeholderFor`. Ao concluir, `persist` grava no aparelho e `beginRest` abre o descanso.

**Caminho do "hoje":** `activityFor` lê a rotina pelo dia da semana. Ele não consulta o que foi feito nos dias anteriores. Existe um campo `over` para trocar o treino de um dia, mas nenhuma tela atual grava nele.

## 3. Toques até cada ato (workflow-optimizer)

Meta: no máximo 2. Contagem a partir do Início aberto; nas séries, a partir da tela do treino.

| Ato | Toques | Meta |
| --- | --- | --- |
| Começar o treino do dia | 1 | ✅ |
| Registrar a 1ª série com a sugestão | 1 | ✅ |
| Cada série seguinte | 2 (sair do descanso + concluir) | No limite |
| Série com outra carga e outras repetições | 3, mais digitação | ❌ |
| Primeira vez num exercício | 3, mais digitação | ❌ |
| Marcar jiu-jitsu | 1 | ✅ |
| Refeição, cardápio com 1 opção | 2 | ✅ |
| Refeição, cardápio com 3 opções | 4 | ❌ |
| Comi fora | 5, mais digitação | ❌ |
| Refeição pelo "Fim do dia" | 1, mas sem acesso pelo app | ❌ |
| Ver o que falta hoje | 0 (está no Início) | ✅ |
| Fazer outro treino do plano | 3 | ❌ |
| Registrar o treino de ontem | impossível | ❌ |
| Do primeiro acesso ao Início | 27, mais 3 campos digitados | ❌ |

**Um treino inteiro:** 70 toques para 30 séries e 4 aquecimentos.

| Toques | Para quê |
| --- | --- |
| 1 | começar |
| 34 | concluir séries e aquecimentos |
| 33 | sair do descanso |
| 2 | corrigir carga e repetições de uma série |

Quando o tempo do descanso acaba, o app espera um toque para voltar à série.

![Início, série, descanso e treino concluído](fitnez-auditoria/2-treino.jpg)

## 4. Onde você pararia (persona-walkthrough)

Simulação para levantar hipóteses, não prova.

**Persona:** treina, luta e joga vôlei; abre o app com uma mão, entre duas séries; a semana quase nunca sai como planejada.

### Terça: faltei no treino de perna
> "Quarta, abri. Upper A. Tá, mas e o de perna? Faço hoje ou já era? Vou decidir na academia."

O Início não cita o Lower perdido. Na aba Treino, o cartão diz só "terça passada". O app devolve a decisão que deveria tirar de você.

### Quinta: segunda falta da semana
> "Eu tinha 23. Agora é zero. Então tanto faz."

O escudo cobre uma falta por semana; a segunda zera (`src/domain/ofensiva.ts`). A tela de treino concluído usa outra regra ("Semana 4 seguida"), então há duas sequências diferentes no mesmo app.

### Duas semanas depois
> "Voltei e ele finge que nada aconteceu."

O Início mostra 0 e o treino do dia. Não há recomeço nem ajuste. A semana do plano continua andando com você fora.

No fim é pior: quem sumiu no meio lê **"Você completou as 12 semanas"**. O texto depende só da data.

![Falta de um dia, dois dias, duas semanas e fim do plano](fitnez-auditoria/3-faltas.jpg)

### Almoço no restaurante
> "Comi outra coisa. Marmita. Quantas calorias? Sei lá. Zero, então."

Sem calorias digitadas, o app grava 0 kcal e 0 g de proteína. O dia parece ter muito menos comida do que teve. Além de inútil, o número pode passar a ideia de que se comeu pouco.

![Dieta, refeição com três opções, comi fora e Fim do dia](fitnez-auditoria/4-dieta.jpg)

### Primeira vez no app
> "Oito perguntas. Peso, altura, saúde, dor… eu só queria treinar hoje."

São 27 toques até o Início. No primeiro treino, tocar em "Concluir série 1" devolve "Digite as repetições da série 1", porque ainda não há sugestão.

![Pergunta 5, plano pronto, primeiro Início e série sem carga](fitnez-auditoria/1-usuario-novo.jpg)

### Outros pontos de atrito
- **Um só compromisso por dia.** Cada dia da rotina guarda uma atividade. O cadastro bloqueia dois esportes no mesmo dia, e jiu-jitsu com academia no mesmo dia não cabe na agenda.
- **Início com cobrança.** Todo dia começa com "0 de 2.600" e "Faltam o café, o almoço, o lanche, o pós-treino e o jantar".
- **Celular no armário.** O aviso de fim do descanso depende da página ativa. Não há som, e o próprio código registra que o iPhone não vibra. Com a tela bloqueada, é provável que não avise; precisa de teste no aparelho.

## 5. O que existe e está escondido

O app não mede uso. Esta lista mostra o que é difícil de achar; o que você de fato ignora fica para a entrevista.

| O que é | Onde está | Observação |
| --- | --- | --- |
| Fim do dia | só pela notificação | é o registro de refeição mais rápido |
| Medidas, força, constância e resumo da semana | Perfil › Mais › Mais dados da Evolução | o progresso real fica longe |
| Seis caminhos para montar treino | Treino e Perfil | Refazer, Eu mesmo monto, Divisões, Treino livre, Novo treino, Criar divisão |
| Compartilhar plano e exportar planilha | Perfil | uso raro; pode ficar onde está |
| Receitas | só nos dados guardados | nenhuma tela mostra |

## 6. O que falta e você faria todo dia

1. **Recuperar o treino perdido:** "Lower ficou de terça. Fazer hoje?", com 1 toque.
2. **Registrar depois:** marcar o treino de ontem.
3. **Comi fora em 1 toque:** sem calorias e sem fingir que foi zero.
4. **Repetir a refeição de sempre** direto do Início.
5. **Descanso que volta sozinho** para a próxima série.
6. **Ajustar a carga com botões** de menos e mais, sem teclado.
7. **Modo celular no armário:** ver o treino antes e confirmar tudo de uma vez no fim.

São necessidades encontradas no uso, não decisões. A Fase 4 escolhe.

## 7. Conferência final (reality-checker)

**Veredito: precisa de trabalho.** A base técnica está boa; o encaixe na rotina não.

| Alegação | Resultado |
| --- | --- |
| Funciona sem internet | ✅ Abriu, registrou uma série e reabriu no meio do descanso |
| Retoma o treino | ✅ Voltou na mesma série, com o descanso correndo |
| Botões grandes | ✅ Mínimo de 48 px na tela da série; o principal tem 358 × 56 |
| "Atualização disponível" para quem acabou de chegar | ⚠️ Apareceu no WebKit, não no Chromium; some ao recarregar. Conferir no iPhone |
| "+128% em relação à última vez" | ⚠️ Compara com a última sessão, sem descontar que ela pode ter sido da semana leve |
| "Você completou as 12 semanas" | ❌ Aparece mesmo sem treinar |

**Descartado:** os erros de estilo no console aparecem na mesma quantidade das capturas; vêm da ferramenta de teste, não do app.

## 8. Hipóteses para a entrevista

1. O app mudou de cara várias vezes em um mês, e nunca houve uma versão estável para virar hábito.
2. A primeira semana fora do plano quebrou a confiança: o app mostrava uma coisa e a vida era outra.
3. A dieta pede registro demais para o que devolve.
4. O celular não fica na mão durante o treino, e o app supõe que fica.
