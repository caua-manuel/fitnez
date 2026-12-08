# Relatório da T1.1: correções do dono na T1

05/12/2026. Branch `redesenho-v2`, tag `v2-t1.1-ok`. Nada foi publicado nem enviado ao GitHub.

## Plano da rodada

O dono pediu para seguir sem esperar o ok do plano. A ordem foi:
1. aplicar as respostas 5 e 7;
2. fazer as correções a, b e c, cada uma com teste e2e;
3. reescrever os 62 testes antigos (d);
4. rodar a suíte inteira, o teste visual e a jornada completa.

## Respostas do dono aplicadas

| Resposta | O que mudou |
|---|---|
| 1, 3, 4, 6, 8 | Nada a mudar: ficou como estava. |
| 2 | O "⋮" continua nos cartões da aba Treino. |
| 5 | No Detalhe, quando o treino de hoje já foi feito, o botão principal é "Refazer hoje" e abre a execução de hoje. "Ver resultado" saiu do Detalhe; a tela de resultado continua na sua rota. |
| 7 | Na Biblioteca da aba Treino, tocar num exercício abre a folha "Como fazer", a mesma da execução. |

## Correções

| Item | O que mudou | Teste |
|---|---|---|
| a | A Semana mostra a atividade fixa das respostas ao lado do dia, numa pílula lima ("Jiu-jitsu"). A regra fica em `atividadesDaSemana`, com teste de unidade, e é a mesma do primeiro acesso: esporte sem nome vira "Esporte"; se dois caem no mesmo dia, vale o primeiro. | `v2-t1.spec.ts`, cenário 10 |
| b | Na folha de segurança, marcar uma opção não salva mais sozinho. "Salvar plano" fica sempre no rodapé da folha: desabilitado até escolher algo e também quando a situação bloqueia o plano. | `v2-t1.spec.ts`, cenários 6 e 11 |
| c | No Editar, o espaço antes de "· RIR" agora é um espaço duro, que não some. O nome e o RIR são dois itens de uma linha flexível, e o navegador apagava o espaço comum. | `v2-t1.spec.ts`, cenário 12 (confere o texto e a distância na tela) |

Respostas 5 e 7: cenários 13 e 14 do `v2-t1.spec.ts`.

## Defeitos achados ao reescrever os testes antigos (corrigidos)

1. **Foco nas folhas v2:** ao abrir um menu "⋮" (ou qualquer folha com botões), o foco ia para "Fechar" em vez da primeira ação, porque o "Fechar" vem antes no código da página. Agora vai para o primeiro controle da folha; sem nenhum, para "Fechar".
2. **Nome longo:** um nome de treino sem espaços (80 letras) criava rolagem horizontal no cartão da aba Treino e no título do Detalhe. Agora quebra a linha.

## Testes antigos: o que aconteceu com cada um

Nenhum teste foi apagado, desligado nem marcado como pulado. Cada um foi reescrito para a tela nova, com a mesma verificação. Quando a função antiga não existe mais no desenho (está em "Funções sem lugar" desde a T1), o teste confere o que a substituiu, e a linha diz qual teste v2 já cobria isso.

### `entrega-a-treino.spec.ts` (21)

| Teste antigo | Agora verifica | Já coberto por v2? |
|---|---|---|
| Biblioteca mostra os 4 treinos com duração, exercícios e último dia | Os 4 cartões de "Meu plano", com exercícios, minutos e "ainda não feito" | `v2-t1` 1 (nomes dos cartões) |
| Filtro Inferiores/Superiores e busca | Filtros Pernas e Peito e a busca da Biblioteca de exercícios; busca vazia | Não |
| Semana com estados concluído, parcial e pendente | A semana diz o treino de cada dia; o cartão diz quando foi feito (concluído e parcial contam). O desenho não tem selo por dia | Não |
| Detalhe de Upper A sem histórico nem sugestão inventada | 10 linhas, "4 × 5 a 8", "Começar treino" com a data de hoje, todas as cargas "–" | `v2-t1` 1 (linhas e prescrição) |
| Detalhe mostra último desempenho e sugestão | Carga sugerida "32,5 kg" a partir do histórico, sem campos; o exercício que saiu do plano não quebra a tela. As abas "Histórico" e "Detalhes" estão em "Funções sem lugar" | Não |
| Biblioteca mostra o último dia feito | O cartão mostra "há 3 dias" | Não |
| Nome longo sem rolagem horizontal | Cartão e título do Detalhe (achou o defeito 2) | Não |
| Rota de edição abre o editor | `#treino/UA/editar` abre o Editar v2 com o nome | `v2-t1` 8 |
| Excluir treino no menu ⋮ tem contraste AA (claro e escuro) | "Apagar" no menu ⋮ do cartão | Não |
| Remover do treino tem contraste AA | "Remover" no menu do exercício no Editar | Não |
| Busca acha por nome de exercício | A busca acha "Supino com halteres" e mostra o grupo | Não |
| Detalhe sem tabela, meta em texto | Sem tabela, "4 × 5 a 8", "semana 1 de 12" nos chips | Não |
| Estados ativos com contraste AA (claro e escuro) | Segmentado e filtros ativos e não ativos. As abas do Detalhe antigo não existem mais | Não |
| Aviso de saúde no fim de Meu plano, Biblioteca e Detalhe | O aviso saiu da aba Treino (T1, "Funções sem lugar") e continua no Perfil e na Evolução | Não |
| Busca sem resultado com "Limpar busca" | Lista vazia com "Nenhum exercício encontrado."; apagar a busca traz tudo de volta | Não |
| Remover do treino pede confirmação e tem Desfazer | No Editar: remover; Cancelar não muda nada; Salvar remove; Desfazer devolve | `v2-t1` 3 |
| Concluído hoje: Ver resultado e Refazer hoje | "Refazer hoje" abre a execução (resposta 5); o resultado continua abrindo | `v2-t1` 13 |
| Dois treinos no mesmo dia | Os dois mostram "Refazer hoje" e o resultado; nenhum cartão diz "ainda não feito" | Não |
| Menu ⋮ por teclado | O foco entra no menu, Tab percorre, Escape fecha e devolve o foco (achou o defeito 1) | Não |

Os 2 testes que já passavam ("treino parcial oferece Continuar" e "treino vazio não deixa começar") não mudaram.

### `entrega-a-editor.spec.ts` (9)

| Teste antigo | Agora verifica | Já coberto por v2? |
|---|---|---|
| Criar treino com exercício de 90 s e o timer usa 90 s | Novo treino, exercício criado na Biblioteca, descanso ajustado para 1 min 30 s em "Avançado"; a execução conta 1:30 | `v2-t1` 5 (criar exercício) |
| Excluir treino com confirmação e Desfazer | ⋮ → Apagar → confirmação (o foco começa em Cancelar) → Desfazer | `v2-t1` 4 |
| Excluir Upper A mantém o histórico | O histórico e o exercício ficam; o Detalhe de outro treino abre | `v2-t1` 4 |
| Remover exercício com Desfazer e reordenar por botões | "Mover para baixo/cima" no menu (o foco fica no exercício), remover, Cancelar, Salvar, Desfazer | Não |
| Adicionar exercício do catálogo | Biblioteca → "Face pull" → "Adicionar 1"; o foco vai para o título da tela | `v2-t1` 2 |
| Nome de 80 caracteres sem rolagem | Detalhe, Editar, aba Treino e treino novo | Não |
| Restaurar treinos originais preserva o histórico | "Restaurar" está em "Funções sem lugar". O teste troca o plano por uma divisão pronta: o histórico fica e o Desfazer devolve o treino criado | `v2-t1` 7 |
| Treino criado orienta e oferece Começar | Aviso "Treino criado" e "Começar treino" no Detalhe | Não |
| Salvar dados confirma "Treino salvo." | Renomear e Salvar: o Detalhe mostra o nome novo e o aviso "Treino salvo" | `v2-t1` 3 |

### Execução: `entrega-a-executar` (14), `ondas-hevy` (8), `rascunho-executar` (2), `adr011-academia` (1)

Esses testes entravam pela tela antiga do Detalhe e esperavam o título "Upper A" como h2. No Detalhe v2 o título é h1. Mudou só isso; o resto do teste, que é sobre a execução, ficou igual. Outros ajustes:
- `entrega-a-executar` "Upper A e Upper B no mesmo dia": o Detalhe agora diz "Refazer hoje" (resposta 5).
- `entrega-a-executar` e `adr011-academia`: o relógio parado do teste é retomado antes de abrir o Detalhe. As telas v2 chegam por `import()` com `Suspense`, que usa timer.
- `ondas-hevy` "cria exercício, troca e desfaz" (claro e escuro): o exercício é criado pela Biblioteca v2, e o teste lê o id que ele recebeu.

### Outros

| Teste | Mudança |
|---|---|
| `ilustracoes.spec.ts` (5) | A folha "Como fazer" abre pelo botão da execução (R1), não pelo nome no Detalhe antigo. A verificação continua: carga sob demanda (a folha e os quadros 2 e 3 só quando abre), três quadros, pausa, ícone quando falta imagem, temas e folha offline. |
| `assistente-inicio.spec.ts` (1) | O esporte das respostas ("Futebol") agora aparece na Semana do montar (item a), não na aba Treino. |
| `entrega-a-inicio.spec.ts` (1) | A cor esperada do botão principal passou a ser a da marca (#6155F5). Já tinha mudado antes da T1, com a identidade nova. |
| `fase1.spec.ts` e `adr011-demo.spec.ts` (offline) | Corrigidos na T1 (miniatura sem foto offline). |

## Perguntas para o dono

1. **Pílula da atividade na Semana:** usei a pílula lima pequena ao lado do nome do dia (o desenho r5/06 não tem esse caso). Pode ficar assim?
2. **"Ver resultado" no Detalhe:** com "Refazer hoje" no lugar, o Detalhe não tem mais link para o resultado de hoje. Precisa de um?
3. **Descanso de exercício criado:** um exercício criado pela pessoa recebe o descanso da regra do plano (60 s para acessório). O Editar mostra esse valor em "Avançado". Mantém?

## Diferença de cada tela para o desenho

O teste visual da T1 (`tests/visual/t1.spec.ts`, limite de 8%) continua passando:

| Tela | Diferença |
|---|---|
| Aba Treino | 1,6% |
| Detalhe | 1,6% |
| Editar | 3,4% |
| Divisão | 1,7% |
| Prévia | 1,6% |
| Criar | 1,4% |
| Montar | 3,7% |
| Biblioteca | 4,8% |
| Semana (agora com a pílula "Jiu-jitsu" na quarta e no sábado) | 1,3% |
| Revisão | 0,8% |

## Jornada completa (app vazio)

`JORNADA=t1.1 npm run test:jornada` (`tests/e2e/v2-jornada.spec.ts`). As capturas estão em `docs/handoffs/v2/jornada-t1.1/`, de 01 a 12. O caminho: Boas-vindas → primeiro acesso → plano pronto → Início → aba Treino → Divisões prontas → Detalhe → Começar → 1 série → descanso → concluir → resultado.

Telas que ainda são as antigas ou que têm algo fora do desenho:

| Captura | O que é | Quando muda |
|---|---|---|
| 01 Boas-vindas | Tela antiga do assistente, com "Usar o plano padrão" e "Decidir depois" | T2 |
| 02 e 03 Primeiro acesso | Assistente antigo (10 passos) | T3 |
| 04 Plano pronto | "Seu plano" antigo, sem as divisões do dono | T3 |
| 05 Início | Início antigo (logo, "Seu plano começa em", próxima refeição, "Adicionar à tela de início") e a barra de abas antiga | T2 |
| 06 a 08 Aba Treino, Divisões e Detalhe | Telas novas da T1 | — |
| 09 Execução | Tela da R1, ainda com "Os números em cinza são a sugestão…" e "Dicas do exercício", que a T2 tira (item 3 da seção 0 da R2) | T2 |
| 10 a 12 Descanso, concluir e resultado | Telas da R1 | — |

## Resultado dos testes

- `npm run check`: todas as etapas passam neste Windows, menos o teste do `server/` (ver abaixo). Como o `check` para nessa etapa, rodei as seguintes uma a uma: build (carga inicial JS 182,9 KB de 205 e CSS 22,0 KB de 26; total 308,8 e 36,1) e `npm run test:v2` (10 visuais e 14 de ponta a ponta da T1: 24 passando). Testes de unidade: 1.519, com 3 novos de `atividadesDaSemana`.
- A suíte inteira do Playwright (`npx playwright test`, antigos e v2) deu 271 passando, 11 pulados (já eram pulados antes; nenhum novo) e 1 intermitente (`adr011-academia` "2.2 em 360 × 740"), que media a posição do botão no meio da animação da folha da lista. O teste agora espera as animações terminarem; rodou 3 vezes sem falhar.
- O teste do `server/` que falha só neste Windows (fim de linha CRLF em `wrangler.toml`) continua igual; `server/` não foi tocado.
