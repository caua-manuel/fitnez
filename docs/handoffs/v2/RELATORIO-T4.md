# Relatório T4: Dieta

Tag: `v2-t4-ok`. Nada foi enviado ao GitHub.

## Plano (seguido sozinho, como combinado)

1. Rotas novas: `#dieta`, `#dieta/<refeição>`, `#dieta/<refeição>/gerenciar?opcao=B`, `#dieta/metas` e `#dieta/fim-do-dia`.
2. As cinco telas nascem do HTML de `docs/redesenho/html/r3/01` a `05`. As telas antigas da Dieta saem do app; os arquivos delas ficam (não apago arquivos).
3. Regras e números de hoje: metas, tipos de dia, cardápio, trocas e textos de saúde não mudam.
4. O lembrete das 20h30 abre o Fim do dia.
5. Dados do desenho em `tests/fixtures/desenho/t4.ts`, teste visual das 5 telas e ponta a ponta `v2-t4.spec.ts`.
6. Testes antigos da Dieta reescritos para as telas novas, com a mesma verificação.

## As telas

| Tela | Rota | Diferença visual | O que faz |
|---|---|---|---|
| Dieta do dia (r3/01) | `#dieta` | 1,3% | Anel de calorias, proteína, carboidrato e gordura, água com "+ 500 ml" e Desfazer, as refeições com ✓ ou "Registrar". O dia fica na linha "Hoje · dia de treino", com setas. |
| Refeição (r3/02) | `#dieta/lanche` | 6,4% | Opções A, B e C como cartões de escolha; a escolhida abre com os macros e os alimentos (com "Trocar" no cardápio do assistente). "Comi esta opção" e "Comi outra coisa". |
| Editar opção (r3/03) | `#dieta/lanche/gerenciar?opcao=A` | 5,9% | Nome, itens, calorias e macros, com as mesmas validações de antes. Salvar, Duplicar e Excluir (com confirmação e Desfazer). |
| Metas (r3/04) | `#dieta/metas` | 3,8% | "Dia de treino / Dia de descanso", calorias com "−  +", proteína, carboidrato, gordura e água. Avisos e texto de saúde de hoje. |
| Fim do dia (r3/05) | `#dieta/fim-do-dia` | 5,3% | As refeições que faltam, um toque em cada opção registra; "Outra coisa"; água; "Fechar o dia". Abre pela notificação das 20h30. |

Limite: 8% por tela. Diferenças em `docs/handoffs/v2/diff/t4-*.png`; as capturas do app em `docs/handoffs/v2/t4/`.

**Mudança no service worker** (`public/sw.js`): o lembrete "Anotar a comida" agora abre `#dieta/fim-do-dia` (antes abria `#dieta`).

**Duas correções de acessibilidade** que os testes antigos pegaram nas peças comuns do redesenho:
- o botão vermelho das confirmações ("Excluir opção" e outras) tinha contraste 2,5 no tema escuro; agora o texto é escuro nesse tema (mais de 4,5);
- as folhas novas: o botão "Cancelar"/"Fechar" passou de 36 para 44 px de altura, e o Tab fica dentro da folha (antes escapava para a tela de trás).

## Funções sem lugar

| Função da Dieta antiga | O que aconteceu |
|---|---|
| Caixa "Meta de exemplo" com "Usar esta meta" | Virou o ponto laranja no link "Metas". A tela Metas explica; "Salvar metas" confirma a meta |
| Seção "Copos de 500 ml" | Saiu. A água é o cartão com "+ 500 ml" (e Desfazer) |
| Copo tocado de novo para tirar água | Só pelo Desfazer, logo depois do toque |
| Cartão "Ajustes de hoje" | O ajuste do tipo de dia (por exemplo "Dia de perna: some +1 banana no pré-treino") ficou na tela da refeição |
| Creatina | Saiu da tela. O que já foi marcado continua guardado no aparelho e no backup |
| Revisão semanal (peso e cintura) | Saiu da Dieta. Peso e medidas continuam na Evolução |
| Botão "Registrar o próximo" | Saiu. Cada refeição tem o próprio "Registrar" |
| Calendário, "Voltar para hoje" e dias futuros pelas setas | As setas andam até hoje. Um dia futuro ainda abre por endereço, sem quebrar |
| "Ver receita" | Saiu da tela. As receitas continuam guardadas no aparelho e no backup |
| Botão de informações das refeições | Saiu |
| "Adicionar nova opção" | Use "Duplicar" na tela Editar opção e mude o que quiser |
| Menu "Mais ações" das opções | Virou a tela Editar opção (Gerenciar opções) |
| "Completar o carboidrato" | Saiu. A linha do carboidrato mostra quantas calorias e que parte do dia ele ocupa |
| "Restaurar padrão" das metas | Saiu. O Desfazer do aviso "Metas salvas" volta às metas de antes |
| Metas por tipo de dia (perna, academia, jiu-jitsu, vôlei, descanso) e o resumo "Em vigor hoje" | Viraram "Dia de treino / Dia de descanso". O "−  +" do treino muda todos os tipos de treino pelo mesmo passo, e a tela mostra os outros ("Também muda: perna 2.050 kcal") |
| Folha de metas no Perfil | A linha "Metas de dieta" do Perfil abre a tela Metas |

## Perguntas para o dono

Em todas segui o mais fiel ao desenho e às regras de hoje, e continuei.

1. **Água de 500 ml:** o desenho mostra "+ 250 ml". O app guarda a água em copos de 500 ml desde o começo; mudar para 250 mudaria os dados. Ficou "+ 500 ml". Se quiser 250 ml, é uma mudança de dados (com migração).
2. **Seta de próximo dia:** fica apagada em hoje. Não dá para anotar o futuro pelas setas.
3. **Foto na Refeição:** o desenho tem uma ilustração; usei as fotos das refeições que o app já tem (o Frango fica fora daqui, porque a tela tem aviso de rótulos).
4. **Passos do "−  +":** 50 kcal, 5 g de proteína, carboidrato e gordura, 0,5 L de água. Os limites são os de hoje (1.000 a 6.000 kcal etc.): o botão para no limite.
5. **Dia de treino:** o "−  +" muda perna, academia, jiu-jitsu e vôlei juntos, pelo mesmo passo; as diferenças entre eles ficam. A tela mostra a meta do tipo de hoje e lista os outros.
6. **Nome "Lanche":** a refeição "Pré-treino ou lanche" aparece como "Lanche", como no desenho.
7. **Texto de saúde nas Metas:** o desenho não tem; mantive o texto curto de hoje com "Saiba mais", abaixo das metas.
8. **"Registrar" sem opção escolhida:** abre a refeição para escolher; com a opção escolhida, registra na hora e dá para desfazer.
9. **"Comi esta opção":** registra e volta para a Dieta do dia, com Desfazer.
10. **Fim do dia:** mostra as refeições que faltavam quando a tela abriu; tocar de novo na mesma opção desfaz.
12. **Nomes das opções do cardápio do assistente:** o assistente chama as opções de "Dia de treino" e "Dia de descanso". Com duas opções, a linha da refeição mostra os dois nomes, como no desenho ("Iogurte com aveia ou sanduíche"), e fica "Dia de treino ou dia de descanso". Não mudei os nomes, porque vêm do cardápio. Se quiser, numa rodada futura as opções ganham o nome do prato.
11. **Nome do lanche B no desenho:** o desenho chama de "Sanduíche" (telas 01 e 05) e "Sanduíche de peito de peru" (tela 02). Nos dados de teste ficou "Sanduíche".

## Testes antigos: o que aconteceu com cada um

Regra do dono: cada teste antigo foi reescrito para as telas novas, com a mesma verificação. Nenhum teste foi apagado, desligado ou ficou vermelho.

### `entrega-b-dieta.spec.ts` (18)

| Teste antigo | Como ficou |
|---|---|
| Tela inicial usa a meta do tipo de dia, avisa e cabe em 360 px | O anel mostra "0 de N calorias" (N é a meta do tipo de dia, diferente de 2.000); as 5 refeições com "Registrar"; o aviso de estimativa; sem rolagem lateral |
| Marcar atualiza anel e totais; trocar opção atualiza de novo | Registrar o café: 495; trocar para a opção 2: 501; Desmarcar: 0 |
| Check sem opção abre a refeição; com opção marca direto | "Registrar almoço" sem opção abre a refeição; com a opção escolhida, registra (759) |
| Água em copos e creatina persistem após recarregar | Três "+ 500 ml", Desfazer, gravação conferida no aparelho e recarga: 1 L. A creatina que já estava marcada continua gravada (a creatina saiu da tela) |
| Editar opção vale para todos os dias e não altera dia registrado | Editar opção pelo "Gerenciar opções": nome e "100,5" kcal; o dia registrado continua com 495 e o nome antigo; amanhã mostra "Café editado" com 101 kcal |
| Adicionar opção valida, preserva a entrada e aceita vírgula | Mesmas validações na Editar opção (itens vazios, "abc"), o nome fica, vírgula aceita; a opção nova vem do Duplicar (4 opções) |
| Excluir pede confirmação e Desfazer restaura | Excluir na Editar opção, confirmação "Excluir Sanduíche de peru e queijo?", 2 opções, Desfazer volta às 3 |
| Receita aparece com ingredientes e passos | As receitas continuam gravadas, com ingredientes e passos ("Ver receita" saiu da tela) |
| Tema escuro sem rolagem horizontal nas três telas | Agora nas cinco telas |
| Círculo marca e desmarca com aviso e Desfazer | "Registrar" com aviso "Café da manhã: registrado" e Desfazer; "Desmarcar" com aviso "registro desfeito" |
| Salvar, duplicar e excluir mostram confirmação em região de status | Igual: "Opção duplicada", "Opção salva", "Opção excluída" |
| Textos destrutivos legíveis (AA) nos dois temas | "Excluir" e "Excluir opção" com contraste 4,5 ou mais (pegou o erro do tema escuro, corrigido) |
| Proteína acompanha o peso (192 g / 185 g) | Igual, no resumo do dia: "0 g / 185 g" e "0 g / 192 g" |
| Dia futuro não quebra | Igual |
| Trocar opção de refeição consumida avisa e Desfazer restaura | "Opção trocada: Macarrão com carne moída", Desfazer volta à opção 1 e a 759 kcal |
| Desmarcar tem Desfazer e a barra fixa é compacta | Desmarcar e Desfazer iguais; a barra fixa não cobre a última opção |
| Menu das opções usa teclado | Enter escolhe a opção e o foco fica nela; "Gerenciar opções" pelo teclado abre a folha com o título focado; Escape fecha e o foco vai ao título da refeição |
| "N kcal restantes" não quebra em 1280 px | A linha do dia e o resumo não quebram em 1280 px |

### `metas-dieta.spec.ts` (11)

| Teste antigo | Como ficou |
|---|---|
| "Meta de exemplo" e "Usar esta meta" remove o selo | O link "Metas (meta de exemplo)"; a tela explica; "Salvar metas" tira o ponto, também depois de recarregar |
| Ajustar muda os números da Dieta e da água | +100 kcal, proteína 190 g e água 3,5 L aparecem na Dieta; o Perfil mostra "Metas personalizadas" |
| Valor fora do limite bloqueia | O "−" para no limite (gordura 20 g); o aviso de gordura baixa aparece; salva 20 g |
| Água fora de 0,5 em 0,5 bloqueia | A água só anda de 0,5 em 0,5 até 6 L |
| Macros incoerentes só avisam e deixam salvar | −500 kcal mostra o aviso "Proteína, carboidrato e gordura somam cerca de…"; salvar funciona |
| "Calcular pelo que sobra" | A linha do carboidrato mostra calorias e parte do dia e muda com o "+"; sair sem salvar não grava |
| Restaurar padrão com Desfazer | O Desfazer de "Metas salvas" volta às metas de antes |
| Meta de dia passado preserva a versão | Igual (4 L, 3,5 L, 3 L conforme o dia) |
| Perfil abre a mesma folha; texto da proteína | O Perfil abre a tela Metas; 192 g → 162 g; o Perfil mostra "162 g por dia (definida por você)" |
| A folha abre explicando, resumo, só o tipo de hoje aberto | A tela abre explicando, com "Dia de treino" escolhido, os valores de hoje e o aviso de saúde curto com "Saiba mais" |
| Erro em tipo recolhido abre e leva o foco | O que muda no descanso fica ao trocar de grupo e é salvo junto |

### Outros

| Spec | Teste | Como ficou |
|---|---|---|
| `dieta-confirma-troca` (3) | Salvar sem mudanças; proteger a edição manual (claro e escuro) | Editar e Duplicar pela folha Editar opção; a troca na opção aberta da refeição; confirmação com 44 px, Tab preso na folha, Escape e Cancelar devolvem o foco (pegou os 36 px e o Tab, corrigidos) |
| `cardapio-assistente` | Onívoro, 4 refeições (claro e escuro) | Abre a opção antes de "Trocar este alimento" |
| `hoje-livre-atalhos` | hideDietNumbers: opções sem kcal | As opções (grupo "Escolha uma opção") sem kcal |
| `v2-t2` | "+" da água aparece na Dieta | O cartão Água mostra "2 de 2,5 L" |
| `v2-t3-1` | a) calorias iguais | A meta da Dieta é lida no anel |
| `push-service-worker` (unidade) e `lembretes-push` | Rota do lembrete da dieta | `#dieta/fim-do-dia` |

Coberto também por `tests/e2e/v2-t4.spec.ts` (9 testes): números do desenho, lanche B registrado, "Comi outra coisa", troca com confirmação, Editar opção, metas do descanso, água, Fim do dia com um toque e a rota pela notificação.

## Jornada completa do app vazio (`docs/handoffs/v2/jornada-t4/`)

30 capturas: Boas-vindas, as 8 perguntas, Plano pronto, Início, aba Treino, Divisões, detalhe do treino, execução, descanso, concluir e treino concluído. Depois:
- **Dieta** (19 a 24): Dieta do dia, Lanche, opção B escolhida, lanche registrado, Metas e Fim do dia;
- **Evolução** (25 a 27): Evolução, registrar o peso (70,0 kg) e Evolução com o peso;
- **Perfil** (28 a 30): Perfil, tema escuro e backup baixado.

A jornada não abre a Evolução do Frango nem os Recordes: essas telas nascem na T5.

**Telas que ainda parecem antigas:** a Evolução (com o formulário "Registrar medidas") e o Perfil, que mudam na T5. A Dieta inteira já é a nova.

## Resultado

| Verificação | Resultado |
|---|---|
| Unidade | 1.560 passam |
| Playwright inteiro | 325 passam, 3 pulados (os de lembretes, que dependem do servidor de lembretes, como antes) |
| Diferença visual | Dieta 1,3%; Refeição 6,4%; Editar opção 5,9%; Metas 3,8%; Fim do dia 5,3% (limite 8%) |
| Tamanho (gzip) | Carga inicial: JS 164,7 de 205 KB, CSS 16,6 de 26 KB. Total: JS 312,0 de 340 KB, CSS 36,8 de 40 KB. A Dieta nova chega sob demanda |
| Dependências novas | Nenhuma |

## Como testar

1. `npm run build` e `npm run preview`.
2. Abra o endereço no celular (ou na janela estreita do navegador) e vá até a aba Dieta.
3. Toque no Lanche, escolha a opção B e "Comi esta opção": a Dieta volta com o lanche marcado e o anel somado.
4. Toque em "Metas", mude as calorias do dia de treino e "Salvar metas".
5. Para ver o Fim do dia, abra `#dieta/fim-do-dia` (é a tela que o lembrete das 20h30 abre).
