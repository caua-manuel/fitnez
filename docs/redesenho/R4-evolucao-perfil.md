# R4 · Evolução e Perfil

Pré-requisito: tag `redesenho-r3-ok`.

| Imagem e HTML (`telas/r4/`, `html/r4/`) | Tela |
|---|---|
| `01-Evolucao` | Evolução |
| `02-EvolucaoFrango` | Evolução do Frango |
| `03-Recordes` | Recordes |
| `04-Perfil` | Perfil (tela inteira, com rolagem) |

## Estágios do Frango (domínio novo, com teste)

`src/domain/frango.ts`:
- **Semanas cumpridas:** quantas semanas do plano tiveram a meta da semana cumprida (`weekMet`, que já existe).
- **Estágio:** 0 a 1 semana cumprida → Frango (`estagio-1`); 2 a 5 → Frango focado (`estagio-2`); 6 a 11 → Frango forte (`estagio-3`); 12 → Galo Monstro (`estagio-4`).
- "Frango forte em N semanas" = semanas cumpridas que faltam para o próximo estágio.
- Teste das fronteiras (1, 2, 5, 6, 11 e 12).

## Evolução (`01-Evolucao`)

- Segmentado "Semana | Mês | 3 meses", que muda o período do gráfico de peso e dos recordes.
- **Cartão de peso:** valor atual, variação no período ("−1,2 kg em 30 dias"), "+ Registrar" (o formulário de medidas que já existe) e o gráfico com as datas.
- **Cartão do Frango:** pose do estágio, "Frango focado · semana 3 de 12" e "Frango forte em 3 semanas". Toque abre a Evolução do Frango.
- **Séries por grupo · semana:** os grupos com número, a faixa ideal em lilás e "na faixa", "abaixo" ou "acima" (o cálculo e os textos de `weeklySets.ts`, que já existem, inclusive a nota da semana leve).
- **Recordes:** "N novos este mês · <o maior>". Toque abre Recordes.
- O que existe hoje na Evolução e não está no desenho (medidas, outros gráficos, volume) continua, abaixo, numa seção "Mais dados".

## Evolução do Frango (`02-EvolucaoFrango`)

"Semana N de 12", "Cada semana com os treinos do plano feitos conta.", três números (dias de ofensiva, maior ofensiva e escudo desta semana, da `ofensiva.ts` da R2) e a trilha dos 4 estágios: conquistado, "Você está aqui" ou "Ainda bloqueado · Libera na semana N" (pose em silhueta, com opacidade, quando bloqueado). Texto final do desenho sobre o escudo. Frango só nesta trilha.

## Recordes (`03-Recordes`)

Troféu, "N novos · recordes de carga este mês" e a lista: miniatura, exercício, "Novo" quando for deste mês, "hoje · 10 repetições" e, à direita, carga e ganho ("140 kg · +10 kg"). Os dados vêm de `records.ts` (maior carga por exercício). A nota do 1RM estimado continua, no fim.

## Perfil (`04-Perfil`)

- **Cabeçalho:** pose do estágio, nome (tocar edita, como hoje), "Frango focado · semana 3 de 12" e "N dias de ofensiva".
- **Plano:** Refazer meu plano (primeiro acesso, R6), Eu mesmo monto (Escolher a divisão, R5), Compartilhar plano (o que existe).
- **Lembretes:** treino do dia, anotar a comida e fim do descanso, com horários (tudo já existe em `LembretesPush.tsx`, só com visual novo).
- **Aparência:** tema Claro, Escuro e Auto.
- **Seus dados:** Fazer backup ("Último: há N dias"), Exportar planilha (CSV, as três que existem) e Apagar todos os dados ("Não dá para desfazer", com a confirmação que já existe).
- Texto final de privacidade do desenho.
- O que existe hoje no Perfil e não aparece no desenho (data de início, instalar o app, metas da dieta, demonstração, versão) vai para a seção mais próxima, ou para uma seção "Mais" no fim.

## Testes

- Unidade: `frango.ts`.
- e2e `redesenho-r4.spec.ts`: registrar peso e ver o gráfico mudar; trocar o período; abrir a Evolução do Frango e conferir o estágio com dados de demonstração; Recordes lista o recorde de hoje; Perfil troca o tema, faz backup e abre "Refazer meu plano".
- Conferência lado a lado das 4 telas (o Perfil inteiro).
- Ao fim desta rodada, meça o CSS de novo (ADR 020) e atualize a decisão.

Tag: `redesenho-r4-ok`.
