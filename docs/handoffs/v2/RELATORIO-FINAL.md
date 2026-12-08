# Relatório final do redesenho v2 (T1 a T5.1)

Branch `redesenho-v2`. Nada foi enviado ao GitHub: sem push, sem publicação, sem merge na `main`. As tags existem só neste computador.

## T5.1: suas respostas e as correções

### Respostas aplicadas

1. **"Mais dados" (Evolução) e "Mais" (Perfil) ficaram, no visual novo.**
   - Cartões, linhas e letras iguais às telas v2. "Mais dados da Evolução" ganhou o topo das telas novas, com voltar para o Perfil.
   - Para não passar do teto de CSS, tirei o CSS antigo do Perfil que ficou sem uso. O CSS total caiu de 39,3 KB para 38,4 KB. O limite não mudou.
2. **Água:** continua "+ 500 ml".
3. **Calorias, um número só:**
   - Início e Dieta mostram a meta do tipo de dia de hoje.
   - O Plano pronto mostra a meta do dia de academia e, quando algum dia da semana tem outra meta, a linha "Varia por dia: veja em Metas".

As outras 20 perguntas você aprovou como estavam.

### Correções

| | O que estava errado | Causa | O que mudou | Teste |
|---|---|---|---|---|
| a | As opções das refeições apareciam como "Dia de treino" e "Dia de descanso", e o resumo dizia "Dia de treino ou dia de descanso" | O cardápio gerado pelo assistente guarda, em cada refeição, uma opção por tipo de dia (nomes "Dia de treino" e "Dia de descanso"). As telas mostravam as duas como se fossem opções A e B | A lista, a Refeição e o Fim do dia mostram só a opção do tipo de dia de hoje, com o nome dela ou "Opção A/B/C". As opções que você criar aparecem depois. Nenhum número mudou | `t51Correcoes.test.ts` e `v2-t5-1.spec.ts` (a) |
| b | Avisos ficavam na tela e cobriam o botão principal | O aviso não sumia ao trocar de tela e ficava sempre no mesmo lugar | Somem sozinhos em 5 s e ao trocar de tela. Sobem acima da barra de abas ou do botão fixo da tela. "Desfazer" não quebra mais em duas linhas. Os textos "6 segundos" viraram "5 segundos" | `t51Correcoes.test.ts` e `v2-t5-1.spec.ts` (b) |
| c | "Esta semana" no Treino concluído com os dias empilhados | O estilo da linha vinha do CSS do Início antigo, que não é mais carregado | Uma linha com os 7 dias (S T Q Q S S D), como no desenho | `v2-t5-1.spec.ts` (c) |
| d | "Semana 0 de 12" | A tela mostrava as semanas completas | A contagem mostrada começa em 1 em Evolução, Evolução do Frango e Perfil. Os estágios dizem "Libera na semana 3, 7 e 12". As regras internas não mudaram | `frangoEstagios.test.ts` e `v2-t5-1.spec.ts` (d) |
| e | Texto do fim da Dieta escondido atrás da barra de abas | O aviso preso cobria o fim da tela (veja b). O espaço embaixo já existia | Conferi as 7 telas com barra de abas (Início, Treino, Dieta, Evolução, Recordes, Mais dados e Perfil): o fim de cada uma fica acima da barra | `v2-t5-1.spec.ts` (e) |
| f | No dia de início do plano, o botão dizia "Começar o plano hoje" | Texto antigo | O botão diz "Começar treino". Ele confirma o início nesta semana e abre o treino | `v2-t5-1.spec.ts` (f) |

**Uma observação sobre a correção a.** O cardápio gerado tem uma opção por tipo de dia. Por isso, hoje cada refeição mostra só "Opção A" (veja a foto `jornada-t5.1/19-dieta.png`). B e C aparecem quando você cria outras opções em "Gerenciar opções". Para o cardápio gerado já vir com A, B e C, é preciso criar pratos novos, o que muda conteúdo de dieta. Veja a pergunta 1 abaixo.

### Testes antigos reescritos na T5.1 (regra d)

Mesma verificação, com o texto ou o caminho novo. Nenhum apagado, desligado ou com `.skip`.

| Teste | Antes | Agora |
|---|---|---|
| `entrega-a-inicio.spec.ts`, 2 testes do início do plano | Botão "Começar o plano hoje" | Botão "Começar treino". Confirmar grava a segunda-feira e abre o treino |
| `v2-jornada.spec.ts` | Escolhia a opção B do lanche | Escolhe a B quando existe, senão a opção do dia. Confere que "Dia de treino" não aparece como opção |
| `primeiroAcesso.test.ts` | Calorias do Plano pronto como faixa | Um número (academia) e se varia por dia |
| `v2-t3-1.spec.ts` (a) | Faixa no Plano pronto | Um número, a linha "Varia por dia" e a mesma meta no Início e na Dieta em dia de academia |
| `frangoEstagios.test.ts`, `fixtureT5.test.ts`, `v2-t5.spec.ts`, `tests/visual/t5.spec.ts` | "semana 3 de 12", "Libera na semana 6" | "semana 4 de 12", "Libera na semana 7" |
| `base-ui.spec.ts`, testes do sino | Abria "Mais dados da Evolução" | Abre Compartilhar plano, a única tela que ainda tem o cabeçalho antigo com o sino |
| `cardapio-assistente.spec.ts` | Opção "Dia de treino" | "Opção A". Confere que "Dia de treino" e "Dia de descanso" não aparecem como opções |

## Tags

| Tag | Commit | Rodada |
|---|---|---|
| `v2-t1-ok` | `25e8db7` | T1: aba Treino, divisões, montar e editar treino, biblioteca, semana e revisão |
| `v2-t1.1-ok` | `c4220d3` | T1.1: correções do dono na T1 |
| `v2-t2-ok` | `6aa0a40` | T2: Início, Boas-vindas e barra de abas |
| `v2-t3-ok` | `c5c33a8` | T3: primeiro acesso (8 perguntas e Plano pronto) |
| `v2-t3.1-ok` | `9a1e810` | T3.1: calorias iguais, botões de rodapé, "Sua semana" com atividades |
| `v2-t4-ok` | `20a0ff2` | T4: Dieta (dia, refeição, opções, metas e fim do dia) |
| `v2-t5-ok` | `7159294` | T5: Evolução, Evolução do Frango, Recordes e Perfil |
| `v2-t5.1-ok` | este relatório | T5.1: suas respostas e as correções a até f |

Os relatórios de cada rodada estão nesta pasta: `RELATORIO-T1.md` a `RELATORIO-T5.md`. A T5.1 está toda aqui.

## Diferença visual por tela (limite 8%)

Comparação de pixels entre a tela do app e a imagem do desenho, com os dados do desenho. Os números vêm de `diff/t*-resultado.json`; as imagens de diferença estão em `diff/`. Medido de novo depois da T5.1.

| Rodada | Tela | Diferença |
|---|---|---|
| T1 | Meus treinos | 1,6% |
| T1 | Detalhe do treino | 1,6% |
| T1 | Editar treino | 3,4% |
| T1 | Divisão | 1,7% |
| T1 | Prévia da divisão | 1,6% |
| T1 | Criar divisão | 1,4% |
| T1 | Montar treino | 3,7% |
| T1 | Biblioteca | 4,8% |
| T1 | Semana | 1,3% |
| T1 | Revisão do plano | 0,8% |
| T2 | Início | 2,7% |
| T2 | Início (descanso) | 2,2% |
| T2 | Boas-vindas | 1,7% |
| T3 | Pergunta 1, objetivo | 3,9% |
| T3 | Pergunta 2, experiência | 4,1% |
| T3 | Pergunta 3, dias | 2,6% |
| T3 | Pergunta 4, local | 1,7% |
| T3 | Pergunta 5, corpo | 4,1% |
| T3 | Pergunta 6, saúde | 5,8% |
| T3 | Pergunta 7, dores | 5,6% |
| T3 | Pergunta 8, dieta | 3,9% |
| T3 | Plano pronto | 5,0% |
| T4 | Dieta do dia | 1,3% |
| T4 | Refeição | 6,4% |
| T4 | Gerenciar opções | 5,9% |
| T4 | Metas | 3,8% |
| T4 | Fim do dia | 5,3% |
| T5 | Evolução | 4,0% |
| T5 | Evolução do Frango | 1,6% |
| T5 | Recordes | 1,6% |
| T5 | Perfil | 5,9% |

Todas as 31 telas ficaram abaixo de 8%. A maior é a Refeição (6,4%).

## Peso do app (gzip, ADR 020)

| Medida | Agora | Limite |
|---|---|---|
| Carga inicial, JS | 165,3 KB | 205 KB |
| Carga inicial, CSS | 16,7 KB | 26 KB |
| Total, JS | 319,6 KB | 340 KB |
| Total, CSS | 38,4 KB | 40 KB |
| Maior pedaço sob demanda, JS | 15,2 KB | 20 KB |
| Maior pedaço sob demanda, CSS | 3,0 KB | 4 KB |

Nenhum limite foi aumentado. Nenhuma dependência nova entrou.

## Testes

| Verificação | Resultado |
|---|---|
| Unidade (Vitest) | 1.582 passam |
| Playwright inteiro (ponta a ponta e visual) | 341 passam, 3 pulados |
| `npm run test:v2` | 84 passam |
| Testes antigos | Todos reescritos para as telas novas, com a mesma verificação. Nenhum apagado, desligado ou com `.skip` |

Os 3 pulados são os testes de lembretes, que precisam do servidor de lembretes. Eles já eram pulados antes do redesenho.

**`npm run check`:** passa na configuração, nos tipos e nos testes de unidade. Para no teste do `server/` ("Worker sem console, logs ou traces"). É o mesmo problema das rodadas anteriores: neste computador os arquivos do `server/` têm fim de linha do Windows, e o `server/` não pode ser mexido. Por isso rodei o build e o `test:v2` à parte, e os dois passaram.

O mapa de cada teste antigo está na seção "Testes antigos" do relatório de cada rodada. Os da T5.1 estão na tabela acima.

## Jornada completa do app vazio

A cada rodada, o teste `tests/e2e/v2-jornada.spec.ts` abriu o app vazio e passou por tudo, tirando uma foto de cada tela. As fotos estão em:
- `jornada-t1.1/`
- `jornada-t2/`
- `jornada-t3/`
- `jornada-t4/`
- `jornada-t5/`
- `jornada-t5.1/`

A última jornada (`jornada-t5.1/`, 32 fotos) percorre:
1. Boas-vindas, as 8 perguntas e o Plano pronto (um número de calorias e "Varia por dia: veja em Metas").
2. Início, aba Treino, Divisões prontas, detalhe do treino, execução, descanso, concluir e treino concluído ("Esta semana" em uma linha).
3. Dieta: abrir o lanche, escolher a opção do dia e registrar, abrir Metas e o Fim do dia.
4. Evolução: registrar o peso, abrir a Evolução do Frango ("Semana 1 de 12") e os Recordes.
5. Perfil: trocar o tema e fazer o backup.

**Tela que ainda parece antiga:** só "Compartilhar plano", que não tem desenho novo. "Mais dados da Evolução" e a seção "Mais" do Perfil agora usam o visual novo.

## Funções sem lugar (todas as rodadas)

O que as telas antigas tinham e o desenho novo não tem. Nenhum dado foi apagado: o que foi gravado continua no aparelho e no backup. A tabela completa de cada rodada está no relatório dela.

| Rodada | Função | Onde ficou |
|---|---|---|
| T1 | Linha das 12 semanas, abas "Detalhes" e "Histórico" do detalhe antigo, "Ver exercício" e "Editar exercício" no menu | Sem tela. O "Como fazer" continua na execução |
| T1 | Biblioteca antiga de treinos salvos e "Restaurar plano padrão" | Sem tela |
| T2 | Trocar treino do dia, registrar outro dia, "Fazer outro treino" num dia já feito | Sem tela. Uma troca já gravada continua valendo |
| T2 | Observações da aula de jiu-jitsu, checklist do condomínio, cartão da 3ª aula | Sem tela. Os registros ficam guardados |
| T2 | "Seu plano começa em N dias", "Semana 04 de 12", "Treinar hoje sem começar o plano" | Sem tela |
| T2 | Lembrete de backup | Só no Perfil |
| T3 | "Usar o plano padrão", "Alterar" no resumo, assistente manual antigo | Saíram. As telas da T1 fazem o que o assistente manual fazia |
| T3 | "Começar quando?" | Virou o cartão "Começa em" no Plano pronto |
| T4 | Creatina, "Ver receita", revisão semanal, calendário, "Completar o carboidrato" | Saíram da Dieta. Peso e medidas estão na Evolução |
| T4 | Metas separadas por tipo de dia | Viraram "Dia de treino" e "Dia de descanso". A tela mostra os outros tipos |
| T4 | "Restaurar padrão" das metas | Saiu. O "Desfazer" do aviso "Metas salvas" volta às metas de antes |
| T5 | Medidas além do peso, gráficos de força, cintura e constância, resumo da semana, volume | "Mais dados da Evolução", aberta pelo Perfil › Mais |
| T5 | Editar perfil, objetivo, dados físicos, metas, data de início, voltar ao plano anterior, restaurar backup, dados neste aparelho, sair da demonstração | Seção "Mais" no fim do Perfil |
| T5 | Sino de avisos | O backup pendente aparece no topo do Perfil e a nova versão no Início. O sino ficou só em Compartilhar plano |

## Perguntas para o dono

As perguntas da T1 à T5 estão respondidas. Ficam estas, que surgiram na T5.1:

1. **Opções A, B e C no cardápio gerado.** Hoje cada refeição do cardápio gerado tem uma opção por tipo de dia, então aparece só "Opção A". Quer que o assistente gere 2 ou 3 pratos por refeição? Isso é conteúdo novo de dieta e passa pela revisão de conteúdo antes.
2. **Nome das opções do cardápio gerado.** Elas aparecem como "Opção A". Quer que ganhem o nome do prato (por exemplo "Iogurte com aveia")?
3. **"Começar treino" antes do início do plano.** O botão confirma o início nesta semana (segunda-feira) e já abre o treino. Se for um dia de aula ou descanso, abre o primeiro treino de academia do plano. Está bom assim?
4. **Arrumação.** As telas antigas sem rota (por exemplo `src/features/inicio/`) continuam no projeto, porque a regra proíbe apagar arquivos. Posso apagar quando você quiser. Isso também libera espaço no CSS.

## Como testar

1. No terminal, na pasta do projeto: `npm run build` e depois `npm run preview`.
2. Abra o endereço que aparece (`http://localhost:4173/...`) numa janela estreita ou no celular, na mesma rede.
3. Para ver como uma pessoa nova, use uma janela anônima: aparecem as Boas-vindas e as 8 perguntas.
4. Siga a jornada:
   1. Responda as perguntas. No Plano pronto, veja um número só de calorias e a linha "Varia por dia". Toque em "Começar".
   2. Abra um treino, faça uma série e conclua. Em "Esta semana", os 7 dias ficam numa linha.
   3. Na Dieta, as refeições mostram "Opção A", não "Dia de treino". Toque em "+ 500 ml": o aviso aparece acima da barra de abas e some em 5 s. Abra o lanche e registre. Abra Metas e o Fim do dia. Role até o fim: o texto fica acima da barra.
   4. Na Evolução, registre o peso e abra o cartão do Frango ("Semana 1 de 12") e os Recordes.
   5. No Perfil, troque o tema e faça o backup. No fim, abra "Mais": as linhas têm o visual novo.
5. Para comparar com o desenho, abra as fotos de `jornada-t5.1/` e as imagens de `diff/`.
6. Para rodar os testes do redesenho: `npm run test:v2`.
