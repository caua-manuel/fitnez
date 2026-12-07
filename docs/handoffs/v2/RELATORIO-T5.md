# Relatório T5: Evolução e Perfil

Tag: `v2-t5-ok`. Nada foi enviado ao GitHub.

## Plano (seguido sozinho, como combinado)

1. Rotas novas: `#evolucao`, `#evolucao/frango` e `#evolucao/recordes`. O `#perfil` passa a ser o Perfil novo.
2. As quatro telas nascem do HTML de `docs/redesenho/html/r4/01` a `04`. As telas antigas saem das abas; os arquivos ficam (não apago arquivos).
3. Os estágios do Frango vêm de `src/domain/frango.ts` (com teste das fronteiras 1, 2, 5, 6, 11 e 12). A ofensiva vem de `ofensiva.ts`, com a mesma data de partida do Início.
4. Recordes de carga: domínio novo `src/domain/recordesCarga.ts`, com a regra de `records.ts` (só exercícios em kg, séries de trabalho concluídas). A primeira vez que você faz um exercício não conta como recorde, como no aviso de recorde do treino.
5. As regras e os números não mudam: séries por grupo, faixas, ofensiva, metas, textos de saúde e segurança.
6. Dados do desenho em `tests/fixtures/desenho/t5.ts`. Um teste de unidade confere que esses dados dão os números do desenho (`tests/unit/fixtureT5.test.ts`).
7. Teste visual das 4 telas e ponta a ponta `v2-t5.spec.ts`, com a lista de testes da R4.

## As telas

| Tela | Rota | Diferença visual | O que faz |
|---|---|---|---|
| Evolução (r4/01) | `#evolucao` | 4,0% | Período "Semana · Mês · 3 meses"; peso atual, variação ("−1,2 kg em 30 dias"), "+ Registrar" (o formulário de medidas de sempre) e o gráfico com as datas; cartão do Frango; "Séries por grupo · semana" com a faixa em lilás; cartão dos Recordes. |
| Evolução do Frango (r4/02) | `#evolucao/frango` | 1,6% | "Semana N de 12", os 3 números da ofensiva e a trilha dos 4 estágios. Estágio bloqueado aparece com a pose apagada e "Libera na semana N". No fim, o texto do escudo. |
| Recordes (r4/03) | `#evolucao/recordes` | 1,6% | Frango com o troféu, "N novos · recordes de carga este mês" e a lista. Cada item mostra miniatura, exercício, "Novo" (se for deste mês), quando foi, repetições, carga e ganho. No fim, a nota do 1RM. |
| Perfil (r4/04, inteiro) | `#perfil` | 5,9% | Cabeçalho com o Frango, nome, estágio e ofensiva (abre a Evolução do Frango); Plano; Lembretes; Aparência; Seus dados; texto de privacidade. Abaixo, a seção "Mais". |

Limite: 8% por tela. As diferenças estão em `docs/handoffs/v2/diff/t5-*.png` e as capturas do app em `docs/handoffs/v2/t5/`.

**Data dos dados de teste.** O relógio vai para quinta, **18/12/2025** (e não 4/12, como na T2). A lista de recordes do desenho só fecha com "3 novos este mês" se os três primeiros forem de dezembro: hoje, há 5 dias e há 9 dias têm "Novo"; há 3 semanas e há 1 mês não têm. Por isso as datas do gráfico de peso são 18 nov, 3 dez e 18 dez, e não 4 nov, 18 nov e 4 dez.

**Correção de foco.** Na primeira vez que se abre uma tela nova, o app pedia o foco no título durante a animação de entrada, e o navegador ignorava. O app agora confere se o foco chegou e tenta de novo, por até 5 segundos (`src/app/App.tsx`). O teste antigo de rotas pegou o problema.

## Funções sem lugar

O desenho da Evolução e do Perfil não tem lugar para estas funções. **Nenhuma foi perdida.** Elas ficaram em dois lugares até você decidir:
- **"Mais dados da Evolução"** (`#evolucao/mais`): a tela antiga da Evolução, inteira. Abre pela seção "Mais" do Perfil.
- **seção "Mais"**, no fim do Perfil: o que era do Perfil antigo e não está no desenho.

| Função | Onde ficou |
|---|---|
| Medidas além do peso (cintura, quadril, coxa, braço): mostrar valores e variação | Mais dados da Evolução. O "+ Registrar" da Evolução abre o formulário completo, então todas as medidas continuam sendo registradas |
| Gráficos de força, cintura e constância; período de 4, 8 ou 12 semanas; tabela equivalente | Mais dados da Evolução |
| "Medidas fora do plano", "Constância", "Sequência de semanas" | Mais dados da Evolução |
| Resumo da semana (cartão para compartilhar) | Mais dados da Evolução |
| Volume | Mais dados da Evolução (onde já estava) |
| Editar nome, objetivo, idade, peso e altura | Perfil › Mais › "Editar perfil", "Meu objetivo" e "Dados físicos" |
| Números "Treinos · Refeições · Constância" | Perfil › Mais |
| Metas de dieta (atalho) | Perfil › Mais |
| Data de início do plano ("Meu plano") | Perfil › Mais |
| Voltar ao plano anterior | Perfil › Mais (só aparece quando há plano anterior) |
| Dados neste aparelho, armazenamento persistente, instalar o app | Perfil › Mais › "Dados neste aparelho" |
| Restaurar backup (importar), copiar backup, datas do backup | Perfil › Mais › "Backup e restauração". O "Fazer backup" de Seus dados baixa, copia e confirma |
| Escolher a origem dos dados (conflito do protótipo) | Perfil › Mais. Quando existe conflito, o topo do Perfil avisa e leva até lá |
| Sair da demonstração | Perfil › Mais (e a faixa da demonstração, como antes) |
| Aviso de saúde ("Calorias, cargas e metas são estimativas…") | Fim da seção Mais, igual |
| Sino "Avisos" (backup pendente, nova versão) | O sino era do cabeçalho antigo, que as telas novas não têm. O backup pendente aparece no topo do Perfil; a nova versão aparece no Início (desde a T2). O sino continua em "Mais dados da Evolução" e em "Compartilhar plano" |
| Versão do app | Não aparecia no Perfil antigo; nada mudou |

## Perguntas para o dono

Em todas segui o mais fiel ao desenho e às regras de hoje, e continuei.

1. **"Mais dados da Evolução".** A T5 pede só o desenho na Evolução. Para não perder medidas, gráficos e o resumo da semana (nem os testes deles), a tela antiga virou "Mais dados da Evolução", aberta pela seção "Mais" do Perfil. Você prefere manter assim, levar o atalho para a própria Evolução, ou tirar essas funções?
2. **Séries por grupo.** O desenho junta os grupos ("Pernas", "Braços"). O app conta por grupo do plano (Quadríceps, Bíceps, Ombros…), com as faixas de `weeklySets.ts`. Mostrei os grupos do app, só os que tiveram séries na semana, com os textos curtos do desenho ("na faixa", "abaixo", "acima"). Com a semana em andamento, "abaixo" não aparece, como antes. Por isso os ombros do desenho ("5 abaixo") aparecem só com o número.
3. **Texto da faixa.** Mantive no cartão a frase de sempre: "Faixa de referência para sua experiência. Não é regra: dor, cansaço e sono também contam." O desenho não tem, mas é um texto de cuidado.
4. **Cor da variação do peso.** O desenho usa verde em "−1,2 kg". Usei o verde para qualquer variação, sem dizer se subir ou descer é bom, porque isso depende do seu objetivo.
5. **"Novo" nos Recordes.** "Novo" quer dizer "deste mês" (mês do calendário), como a R4 pede. No cartão da Evolução, o período muda a conta: "esta semana" (desde segunda), "este mês" ou "em 3 meses".
6. **Primeira vez não é recorde.** A primeira carga de um exercício não entra na lista, porque não há o que superar. É a mesma regra do aviso de recorde no treino.
7. **Nota do 1RM nos Recordes.** O desenho não mostra; a R4 pede que continue. Ficou no fim da lista.
8. **Lembretes neste computador.** Com o servidor de lembretes configurado (o site publicado tem), "Treino do dia" e "Anotar a comida" têm horário em pílula e interruptor, como no desenho. No build local (sem servidor), aparece "Indisponível nesta versão". O texto antigo de privacidade dos lembretes saiu, porque o texto final do desenho diz o mesmo.
9. **"Fim do descanso".** O interruptor é o de avisos de fim de descanso de antes. Se o navegador bloqueou as notificações, a linha diz "Bloqueado no navegador".
10. **Cabeçalho do Perfil.** O desenho leva à Evolução do Frango; a R4 dizia "tocar edita o nome". Segui a T5 (leva ao Frango). O nome se edita em Mais › "Editar perfil".
11. **"Fazer backup".** Abre uma folha com Baixar, Copiar e "Já guardei o backup". A linha mostra "Último: há N dias", contando do último backup gerado. Restaurar um backup fica em Mais.
12. **Recordes com 0.** Sem recorde, a tela mostra "0 novos" e "Nenhum recorde ainda. Ele aparece quando você passa a maior carga de um exercício."

## Testes antigos: o que aconteceu com cada um

Regra do dono: cada teste antigo foi reescrito para as telas novas, com a mesma verificação. Nenhum teste foi apagado, desligado ou ficou vermelho.

| Spec | Teste | Como ficou |
|---|---|---|
| `entrega-a-evolucao` (16) | Todos: estado vazio, medidas, validações, gráficos, período por teclado, quadril e coxa, medidas fora do plano, constância igual ao Perfil, 360 px no tema escuro | Mesmas verificações em "Mais dados da Evolução" (`#evolucao/mais`), onde as funções continuam |
| `ondas-hevy` | Séries por grupo na semana na Evolução | Mesma verificação em `#evolucao/mais`. Na Evolução nova, o cartão é conferido pelo `v2-t5` |
| `resumo-semana` | Cartão da semana em PNG 1080 × 1350 | Mesma verificação em `#evolucao/mais` |
| `fase1` | Rotas, layout 360/1280 e tema (4) | Iguais. Pegaram o foco que não chegava ao título na primeira abertura (corrigido) |
| `fase1` | Tema em 360 px: "Automático" com nome completo | O botão agora é "Auto" (nome visível e acessível), no grupo "Tema"; mesma conferência de quebra e altura |
| `fase1` | Última medida de peso vira peso do perfil, com Desfazer | Igual, abrindo "Mais dados da Evolução"; "Desfazer" exato (a linha "Não dá para desfazer" também contém a palavra) |
| `entrega-a-inicio` | Data de início no Perfil, Desfazer | Igual (Perfil › Mais › Meu plano); "Desfazer" exato |
| `base-ui` (2) | Sino abre Avisos; com backup pendente o sino tem ponto | O sino está no cabeçalho antigo, conferido em "Mais dados da Evolução". "Fazer backup" do aviso leva ao Perfil, com o lembrete no topo e a linha "Fazer backup" |
| `publicacao` (4) | Apagar todos os dados: área de risco, Baixar backup antes, cancelar, confirmar | A linha "Apagar todos os dados · Não dá para desfazer" é a última de "Seus dados"; mesma folha em duas etapas, foco volta à linha |
| `lembretes-push` | Sem URL: interruptor visível, sem "Lembretes diários" e CSP sem outra origem | O interruptor é "Fim do descanso"; o resto igual |
| `hoje-livre-atalhos` | Assistente offline pelo precache | O botão é "Montar meu plano · Responder algumas perguntas" |
| `adr011-demo` | Cinco telas na demonstração | Igual. Pegou o mesmo problema de foco (corrigido) |
| `v2-jornada` | Evolução e Perfil | "+ Registrar" na Evolução nova; abre a Evolução do Frango e os Recordes; tema pelo grupo "Tema"; backup por "Fazer backup" |
| `router` (unidade) | Ida e volta das rotas | Com `#evolucao/frango`, `#evolucao/recordes` e `#evolucao/mais` |

Testes novos:
- **Unidade:** `frangoEstagios` (3), `recordesCarga` (2), `evolucaoV2` (4) e `fixtureT5` (4).
- **Ponta a ponta `v2-t5` (6):**
  1. registrar peso e ver o gráfico mudar;
  2. trocar o período;
  3. Evolução do Frango;
  4. Recordes com o recorde de hoje;
  5. Perfil: tema, backup, planilha, "Eu mesmo monto" e "Refazer meu plano";
  6. o que ficou em "Mais" e "Apagar todos os dados".
- **Visual `t5`:** as 4 telas.

## Jornada completa do app vazio (`docs/handoffs/v2/jornada-t5/`)

32 capturas:
- **Primeiro acesso e Treino:** Boas-vindas, as 8 perguntas, Plano pronto, Início, aba Treino, Divisões, detalhe, execução, descanso, concluir e treino concluído.
- **Dieta (19 a 24):** Dieta do dia, Lanche, opção B escolhida, lanche registrado, Metas e Fim do dia.
- **Evolução (25 a 29):** Evolução, registrar o peso, Evolução com o peso, Evolução do Frango e Recordes.
- **Perfil (30 a 32):** Perfil, tema escuro e a folha "Fazer backup" com o backup baixado.

No app vazio as telas novas mostram estados honestos: "Sem variação nos últimos 30 dias", "Frango · semana 0 de 12" e "Nenhum recorde ainda".

**Telas que ainda parecem antigas:**
- "Mais dados da Evolução" e a seção "Mais" do Perfil, que são as telas antigas guardadas de propósito (pergunta 1);
- "Compartilhar plano", que o desenho não redesenhou.

## Resultado

| Verificação | Resultado |
|---|---|
| Unidade | 1.573 passam |
| Playwright inteiro | 335 passam, 3 pulados (os de lembretes, que dependem do servidor de lembretes, como antes) |
| Diferença visual | Evolução 4,0%; Evolução do Frango 1,6%; Recordes 1,6%; Perfil 5,9% (limite 8%) |
| Tamanho (gzip) | Carga inicial: JS 165,0 de 205 KB, CSS 16,6 de 26 KB. Total: JS 319,1 de 340 KB, CSS 39,3 de 40 KB (ADR 020 atualizada). Evolução e Perfil novos chegam sob demanda |
| Dependências novas | Nenhuma |

## Como testar

1. `npm run build` e `npm run preview`.
2. Abra o endereço no celular (ou numa janela estreita) e vá até a aba Evolução.
3. Toque em "+ Registrar", anote o peso e salve: o número e o gráfico mudam. Troque "Semana · Mês · 3 meses".
4. Toque no cartão do Frango (Evolução do Frango) e volte; toque em "Recordes".
5. Na aba Perfil: troque o tema, toque em "Fazer backup" e "Baixar backup"; toque em "Refazer meu plano" para ver a pergunta 1 (feche sem salvar).
6. Role até "Mais" para ver o que não coube no desenho, incluindo "Mais dados da Evolução".
