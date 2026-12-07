# Relatório final do redesenho v2 (T1 a T5)

Branch `redesenho-v2`. Nada foi enviado ao GitHub: sem push, sem publicação, sem merge na `main`. As tags existem só neste computador.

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

Os relatórios de cada rodada estão nesta pasta: `RELATORIO-T1.md` a `RELATORIO-T5.md`.

## Diferença visual por tela (limite 8%)

Comparação de pixels entre a tela do app e a imagem do desenho, com os dados do desenho. Os números vêm de `diff/t*-resultado.json`; as imagens de diferença estão em `diff/`.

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
| T3 | Plano pronto | 5,1% |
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
| Carga inicial, JS | 165,0 KB | 205 KB |
| Carga inicial, CSS | 16,6 KB | 26 KB |
| Total, JS | 319,1 KB | 340 KB |
| Total, CSS | 39,3 KB | 40 KB |

O CSS total está perto do limite (sobra 0,7 KB). Isso acontece porque as telas antigas guardadas ("Mais dados da Evolução" e a seção "Mais" do Perfil) ainda carregam o CSS antigo. Se elas saírem, sobra espaço.

Nenhuma dependência nova entrou.

## Testes

| Verificação | Resultado |
|---|---|
| Unidade (Vitest) | 1.573 passam |
| Playwright inteiro (ponta a ponta e visual) | 335 passam, 3 pulados |
| Testes antigos | Todos reescritos para as telas novas, com a mesma verificação. Nenhum apagado, desligado ou com `.skip` |

Os 3 pulados são os testes de lembretes, que precisam do servidor de lembretes. Eles já eram pulados antes do redesenho.

O mapa de cada teste antigo está na seção "Testes antigos" do relatório de cada rodada.

## Jornada completa do app vazio

A cada rodada, o teste `tests/e2e/v2-jornada.spec.ts` abriu o app vazio e passou por tudo, tirando uma foto de cada tela. As fotos estão em:
- `jornada-t1.1/`
- `jornada-t2/`
- `jornada-t3/`
- `jornada-t4/`
- `jornada-t5/`

A última jornada (`jornada-t5/`, 32 fotos) percorre:
1. Boas-vindas, as 8 perguntas e o Plano pronto.
2. Início, aba Treino, Divisões prontas, detalhe do treino, execução, descanso, concluir e treino concluído.
3. Dieta: escolher a opção B do lanche e registrar, abrir Metas e o Fim do dia.
4. Evolução: registrar o peso, abrir a Evolução do Frango e os Recordes.
5. Perfil: trocar o tema e fazer o backup.

**Telas que ainda parecem antigas:**
- "Mais dados da Evolução" e a seção "Mais" no fim do Perfil. São as telas antigas, guardadas de propósito com as funções que não cabem no desenho (veja abaixo).
- "Compartilhar plano", que não tem desenho novo.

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
| T5 | Sino de avisos | O backup pendente aparece no topo do Perfil e a nova versão no Início. O sino continua nas telas antigas |

## Perguntas para o dono

As perguntas da T1, T1.1, T2 e T3 você já aprovou. Ficam abertas as da T3.1, T4 e T5.

Em cada caso escolhi o mais fiel ao desenho, sem mudar texto de saúde, números de treino e dieta nem regras de segurança.

### As mais importantes

1. **"Mais dados da Evolução" e a seção "Mais" do Perfil (T5).** Guardam o que não cabe no desenho. Quer:
   - manter assim;
   - levar o atalho para a própria Evolução; ou
   - tirar essas funções?
2. **Água (T4).** O desenho mostra "+ 250 ml", e o app guarda copos de 500 ml desde o começo. Ficou "+ 500 ml". Mudar para 250 ml é uma mudança de dados.
3. **Faixa nas calorias (T3.1).** Quando perna e academia têm metas diferentes, o cartão mostra "2.150–2.200". O desenho mostra um número só. Se preferir um número só, qual: o do dia de perna ou o de academia?

### T4, Dieta

4. Seta de próximo dia apagada em hoje: não dá para anotar o futuro pelas setas.
5. Foto da refeição: usei as fotos que o app já tem. O Frango fica fora, porque a tela tem aviso de rótulos.
6. Passos do "− +": 50 kcal, 5 g e 0,5 L. Os limites são os de hoje.
7. "Dia de treino" muda perna, academia, jiu-jitsu e vôlei juntos, pelo mesmo passo.
8. "Pré-treino ou lanche" aparece como "Lanche".
9. Texto de saúde curto, com "Saiba mais", nas Metas.
10. Registro das refeições:
    - "Registrar" sem opção escolhida abre a refeição;
    - com a opção escolhida, registra na hora, com Desfazer;
    - "Comi esta opção" registra e volta para a Dieta.
11. Fim do dia: mostra as refeições que faltavam quando a tela abriu. Tocar de novo desfaz.
12. As opções do cardápio do assistente se chamam "Dia de treino" e "Dia de descanso". Quer que ganhem o nome do prato numa rodada futura?

### T5, Evolução e Perfil

13. Séries por grupo: aparecem os grupos do app (Quadríceps, Bíceps…), não os grupos juntos do desenho ("Pernas", "Braços").
14. A frase de cuidado da faixa de séries ficou no cartão.
15. A variação do peso aparece sempre em verde, sem dizer se subir ou descer é bom.
16. "Novo" nos Recordes quer dizer "deste mês". A primeira carga de um exercício não conta como recorde.
17. A nota do 1RM ficou no fim dos Recordes.
18. Lembretes "Treino do dia" e "Anotar a comida":
    - com o servidor de lembretes (site publicado), aparecem como no desenho;
    - no build local, aparecem como "Indisponível nesta versão".
19. "Fim do descanso" é o interruptor de antes. Se o navegador bloqueou as notificações, a linha diz "Bloqueado no navegador".
20. O cabeçalho do Perfil leva à Evolução do Frango. O nome se edita em Mais › "Editar perfil".
21. "Fazer backup" abre uma folha com Baixar, Copiar e "Já guardei o backup". Restaurar fica em Mais.
22. Sem recordes, a tela mostra "Nenhum recorde ainda…".

### Arrumação

23. As telas antigas sem rota (por exemplo `src/features/inicio/`) continuam no projeto, porque a regra proíbe apagar arquivos. Posso apagar quando você quiser. Isso também libera espaço no CSS.

## Como testar

1. No terminal, na pasta do projeto: `npm run build` e depois `npm run preview`.
2. Abra o endereço que aparece (`http://localhost:4173/...`) numa janela estreita ou no celular, na mesma rede.
3. Para ver como uma pessoa nova, use uma janela anônima: aparecem as Boas-vindas e as 8 perguntas.
4. Siga a jornada:
   1. Responda as perguntas e toque em "Começar".
   2. Abra um treino, faça uma série e conclua.
   3. Na Dieta, escolha a opção B do lanche e registre. Abra Metas e o Fim do dia.
   4. Na Evolução, registre o peso e abra o cartão do Frango e os Recordes.
   5. No Perfil, troque o tema e faça o backup.
5. Para comparar com o desenho, abra as fotos de `jornada-t5/` e as imagens de `diff/`.
6. Para rodar os testes do redesenho: `npm run test:v2`.
