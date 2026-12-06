# Relatório da T2: Início, Boas-vindas e barra de abas

Rodada feita sem o dono, na ordem pedida (T1.1 → T2 → T3). Tag: `v2-t2-ok`.

## Plano da rodada

1. As telas nascem do HTML de `docs/redesenho/html/r2/`: `01-Inicio` (dia de treino), `02-InicioDescanso` e `03-BoasVindas`. A tela antiga sai do caminho: o Início antigo (`src/features/inicio/`) não é mais aberto por nenhuma rota.
2. Código novo em `src/features/v2/inicio/` (`InicioV2.tsx`, `BoasVindas.tsx`, `inicio-v2.css`) e na barra de abas (`src/ui/TabBar.tsx` e `src/ui/abas.css`).
3. Regras novas no domínio, com testes de unidade:
   - `src/domain/ofensiva.ts`: ofensiva e escudo semanal;
   - `src/domain/inicioV2.ts`: data do topo, saudação, grupos do treino, refeições que faltam, litros.
4. Itens 1 a 4 da seção 0 da R2:
   - o último item de cada aba fica tocável com o treino aberto;
   - o cartão do Início usa a mesma fonte da barra do treino;
   - "Os números em cinza…" e "Dicas do exercício" saíram da tela de execução e foram para a folha "Como fazer", em "Dicas" e "Como registrar";
   - "Concluir série" fica fixo no rodapé.
5. Teste visual de cada tela (máximo de 8%) e testes de ponta a ponta (`tests/e2e/v2-t2.spec.ts`), os dois dentro de `npm run test:v2`.
6. Reescrita dos testes antigos que olhavam o Início, as Boas-vindas e a barra de abas antigos. Nenhum foi apagado, desligado ou ficou vermelho (tabela abaixo).
7. Jornada completa do app vazio, com capturas em `docs/handoffs/v2/jornada-t2/`.

Textos de saúde, números de treino e dieta e regras de segurança ficaram como estavam. O aviso de saúde das Boas-vindas é o mesmo texto de antes (`AVISO_FIXO`); só mudou de lugar.

## O que ficou pronto

- **Início, dia de treino** (r2/01):
  - topo com a data ("Quinta, 4 de dezembro"), "Bora, Nome" e a chama da ofensiva, que leva à Evolução;
  - a faixa "Atualização disponível" quando há versão nova;
  - a semana com os sete dias (feito, hoje, planejado, livre, protegido pelo escudo, perdido);
  - o cartão Hoje: nome do treino, "N exercícios · cerca de N min", grupos musculares, 3 miniaturas, e "Começar treino", "Continuar treino" ou "Ver resultado";
  - três resumos: Peso com a linha das últimas medidas, Água com o botão "+" de 500 ml, e Calorias com o anel e as refeições que faltam.
- **Início, dia de descanso** (r2/02):
  - "Dia de recarregar", com o Frango dormindo;
  - "Treinar hoje" abre uma folha com os treinos do plano e o Treino livre;
  - o cartão do próximo treino;
  - sem os resumos, como no desenho.
- **Dias de atividade** (jiu-jitsu, vôlei, esporte), no mesmo cartão:
  - "Fiz a aula" (ou "Joguei hoje", "Marcar como feito");
  - a nota "Como terminou", com a mesma escala de antes;
  - "Desmarcar aula" com Desfazer;
  - "Sem jogo? Fazer …" no vôlei.
- **Antes do plano**: o cartão do primeiro treino e "Começar o plano hoje", com uma folha de confirmação. **Plano concluído**: "Reiniciar o plano".
- **Boas-vindas** (r2/03):
  - Frango acenando, "Oi! Eu sou o Frango." e o aviso de saúde;
  - "Montar meu plano" em destaque;
  - os cartões "Eu mesmo monto" (leva às Divisões prontas) e "Ver plano de exemplo" (só sem dados da pessoa, regra que já existia);
  - o rodapé "Seus dados ficam só neste aparelho."
- **Barra de abas flutuante** (r2/01): cinco abas com ícone; a aba ativa ganha o fundo lilás. As páginas ganharam espaço embaixo para o último item não ficar sob a barra.
- **Frango** sem internet: a imagem não entra no cache offline, então some sem erro (antes aparecia o ícone de imagem quebrada).

## Diferença de cada tela para o desenho

390 px de largura, escala 2, limite de 8%. As diferenças ficam em `docs/handoffs/v2/diff/t2-*.png` e `t2-resultado.json`.

| Tela | Diferença |
|---|---|
| Início, dia de treino (com a faixa de atualização) | 2,7% |
| Início, dia de descanso | 2,2% |
| Boas-vindas | 1,7% |

As telas da T1 continuam abaixo de 8% com a barra nova (ver "Resultado dos testes").

## Funções sem lugar

O desenho do Início, das Boas-vindas e da execução não tem estas funções. Elas saíram dessas telas. Os dados continuam guardados e nada foi apagado do banco.

| Função | Onde estava | Onde fica agora |
|---|---|---|
| Trocar treino do dia | Menu "Mais opções do dia" no Início | Sem tela. Uma troca já gravada (`over`) continua valendo no Início |
| Registrar outro dia | Mesmo menu | Sem tela |
| Treino livre pelo menu do dia | Mesmo menu | Aba Treino, e "Treinar hoje" no dia de descanso |
| "Fazer outro treino" num dia já feito | Início | Sem tela. Os outros treinos do dia aparecem como cartões |
| "Seu plano começa em N dias" e "Semana 04 de 12" | Início | Sem tela |
| "Pare com N repetições ainda sobrando" no topo | Início | Na execução (RIR por exercício, T1.1) |
| Linha da dieta (próxima refeição e kcal restantes) | Início | Cartão de calorias com as refeições que faltam |
| Checklist do treino do condomínio | Início, dia de descanso | Sem tela. Registros antigos ficam guardados |
| Observações da aula de jiu-jitsu | Início, dia de aula | Sem campo. A observação gravada continua no registro e volta no Desfazer |
| Cartão da 3ª aula de jiu-jitsu | Início, a partir da semana 6 | Sem tela. A regra continua no domínio (testes de unidade) e o sono declarado fica guardado |
| Lembrete de backup (linha compacta) | Início | Só no Perfil (cartão completo, mesmo comportamento) |
| Botão "Adicionar à tela de início" | Início e Boas-vindas | Passo "Instale o app primeiro" (iPhone e Android) e Perfil |
| Logo, sino de avisos e avatar | Cabeçalho do Início | O sino segue no cabeçalho das telas antigas (Perfil, Dieta, Evolução). A atualização virou a faixa do Início |
| "Usar o plano padrão" e "Decidir depois" | Boas-vindas | Sem data confirmada, o Início já mostra o plano padrão; a data se confirma em Perfil > Meu plano |
| "Treinar hoje sem começar o plano" | Início antes do plano | Sem tela |
| Resumos (peso, água, calorias) no dia de descanso | — | O desenho r2/02 não tem; ficam nos dias de treino |
| "Alongar 10 min" | Ideia do desenho de descanso | Não entrou: não existe no plano atual (seria conteúdo novo de treino) |

## Perguntas para o dono

Em cada dúvida escolhi o que é mais fiel ao desenho e às especificações, e segui em frente.

1. **Arte do cartão Hoje.** O desenho tem a ilustração do treino. Usei as 3 primeiras miniaturas dos exercícios, as mesmas da aba Treino. Quer outra arte?
2. **Água.** O desenho mostra "1,4 L". O app conta copos de 500 ml, então aparece "1,5 L". Mantive os 500 ml de hoje. O botão "+" tem 32 px, como no desenho, menor que os 44 px que usamos em outros botões. Aumento?
3. **Dia de descanso sem resumos.** Segui o desenho r2/02. Quer peso, água e calorias também no descanso?
4. **Aviso de saúde nas Boas-vindas.** O desenho não tem. Ele ficou embaixo da frase do Frango, em letra menor, sem mudar o texto. Está bom?
5. **Dia já feito.** O cartão mostra "Feito" e "Ver resultado", e outros treinos do dia aparecem como cartões. Quer de volta um jeito de fazer outro treino do plano no mesmo dia (antes era "Fazer outro treino")?
6. **Frango nos dias de atividade.** Usei as poses jiu-jitsu, vôlei e "estágio 2" (esporte). Pode trocar?
7. **Plano concluído.** Não há desenho. Fiz um cartão no mesmo estilo, com o Frango comemorando e "Reiniciar o plano".
8. **Demonstração.** Só aparece nas Boas-vindas e só sem dados da pessoa (regra de antes). Saindo da demo, ela volta a aparecer nas Boas-vindas de uma nova sessão. Quer a demo em outro lugar também?
9. **Funções sem lugar** (tabela acima). Alguma delas precisa voltar, e onde? As que mais pesam:
   - lembrete de backup só no Perfil;
   - trocar treino do dia;
   - registrar outro dia;
   - observações da aula;
   - checklist do condomínio.
10. **"Eu mesmo monto" sempre ligado.** As Boas-vindas do desenho têm essa opção, então ela aparece também na produção (ADR 018, seção "Revisão da T2") e leva às Divisões prontas. O assistente manual antigo continua só na build com `VITE_MANUAL_PLAN=1`.
11. **Arquivos do Início antigo.** `src/features/inicio/` ficou no projeto, sem rota (nada foi apagado, como manda a regra). `Concluido.tsx` ainda usa a faixa da semana de lá. Posso apagar quando você quiser.
12. **Ofensiva na primeira abertura.** Sem data de início confirmada, a ofensiva conta só a partir do dia em que a pessoa abriu o app. Assim, ninguém começa com o escudo "gasto" em dias antes de chegar.

## Testes antigos: o que aconteceu com cada um

Regra do dono: cada teste antigo foi reescrito para as telas novas, com a mesma verificação. Quando a função saiu da tela, o teste confere onde o dado ou o comportamento continua, e que a função não aparece mais. Nenhum teste foi apagado, desligado (`.skip`) ou ficou vermelho. Os `test.skip` condicionais de `plano-manual` (build com ou sem `VITE_MANUAL_PLAN`) já existiam.

### `entrega-a-inicio.spec.ts` (16)

| Teste antigo | Como ficou |
|---|---|
| Dia de academia: semana, treino da rotina, Começar treino | Data "Quarta, 11 de novembro", semana com 7 dias e hoje, "Upper A" com "10 exercícios", Começar treino → `#treino/UA/executar`, sem jargão, ação acima da barra de abas, cor da marca, sem rolagem lateral |
| Dia de aula grava `acts.bjj` e `feel` | Igual (Fiz a aula, Nota 4 de 5, recarregar) |
| Trocar treino grava `over`, Registrar outro dia | Um `over` gravado continua valendo (Lower e o link do Lower); o menu não existe mais |
| Pré-semana mostra a contagem | Antes do plano: cartão "Primeiro treino" (Lower), "Começar o plano hoje", folha com a segunda 09/02, data só muda ao confirmar |
| Perfil muda a data de início | Igual. O fim confere o dia de aula da semana 1 em vez de "Semana 01 de 12" |
| Descanso: checklist do condomínio | Cartão de descanso, "Dia de recarregar" e próximo treino (terça, Lower). O checklist não aparece |
| Trocar treino: folha acessível e foco | Mesma verificação na folha "Treinar hoje": acima da barra, foco dentro, Escape fecha e devolve o foco |
| Registrar outro dia: folha e data futura | O menu não aparece; o treino de hoje segue como padrão |
| Concluído hoje, Ver resultado, outros treinos | "Feito" e "Ver resultado" no Upper A; Upper B em andamento com "Continuar treino" |
| Concluído no campo legado | "Feito" e "Ver resultado" |
| Desmarcar aula com Desfazer | Igual |
| Linha da dieta | Cartão de calorias ("0 de …", "Falta…", link para a Dieta) |
| 3ª aula antes da semana 6 | Igual (não aparece) |
| 3ª aula com 3 semanas | O cartão não aparece; o sono declarado fica guardado. Critérios cobertos em `tests/unit` |
| 3ª aula elegível | Não aparece; dados intactos |
| 320 × 640 sem corte | Botões do cartão sem corte e com pelo menos 44 px; sem rolagem lateral |

### Outros specs

| Spec | Teste | Como ficou |
|---|---|---|
| `adr011-demo` (4) | Entrar, navegar, sair; offline; marca adulterada; com dados | A demo entra pelas Boas-vindas ("Ver plano de exemplo"). O título do Início é o h1 da saudação. Com dados da pessoa, a opção não aparece nas Boas-vindas |
| `adr011-lembrete` (1) | Lembrete por dias de uso | Mesma contagem, adiamento e confirmação, conferidos no cartão do Perfil. O Início não mostra a linha |
| `assistente-inicio` (3) | Montar o plano, segurança, refazer | Entram por "Montar meu plano" das Boas-vindas v2 |
| `cardapio-assistente` (5) | Cardápios do assistente | Idem |
| `hoje-livre-atalhos` (8) | Carga sugerida no cartão | O cartão mostra o treino; a carga sugerida (30 kg) é conferida na execução, em cinza |
| | Dia de esporte e menu | Cartão "Jiu-jitsu", semana, "Aula registrada." e "Como terminou"; sem menu e sem observações |
| | hideDietNumbers | O cartão de calorias mostra "0 de 5 refeições" sem kcal; as opções da refeição também |
| | Treino livre | Igual; no fim o Treino livre aparece como cartão "Feito" no Início |
| | Atalhos do PWA, voltar do assistente | O título do Início é o h1 da saudação; entra pelas Boas-vindas v2 |
| `pendencias-hoje` (4) | Atalho "Treino de hoje" e outros | Mesmo caminho; o dia sem academia mostra o cartão "Jiu-jitsu" com "Fiz a aula" |
| `escala-instalar` (6) | Escala 1 a 5 | Igual |
| | Observações | A observação gravada some ao desmarcar e volta no Desfazer, com a nota; trocar a nota não a apaga |
| | Registro antigo; observação do backup | A nota antiga abre; a observação importada fica no registro |
| | Início sem atalho de instalar | Boas-vindas e Início sem o botão; o Perfil oferece |
| | Standalone | Título do Início pelo h1 da saudação |
| `instalar-inicio` (6) | Opção nas Boas-vindas e no Início | Boas-vindas e Início sem a opção; o botão do Perfil (44 px ou mais) abre a mesma folha com os 3 passos do Safari, Escape devolve o foco e some em standalone |
| `instalar-primeiro` (6) | Boas-vindas depois do passo de instalar | Boas-vindas v2 com "Montar meu plano" em destaque e cartões de opção; o aviso do iPhone sobre os dados aparece na folha do Perfil depois de confirmar o plano |
| `publicacao` (5) | Primeira abertura, plano padrão, outra data, decidir depois, apagar tudo | Boas-vindas v2 com o aviso de saúde. "Plano padrão" confirmado em Perfil > Meu plano mantém a segunda sugerida. Outra data vira a segunda da semana. Sem escolher, nada é confirmado e as Boas-vindas não insistem. Apagar tudo volta às Boas-vindas |
| `recuperacao-erro` (2) | Apagar e recomeçar | Volta às Boas-vindas v2; sai por "Eu mesmo monto" |
| `base-ui` (1) | Sino abre Avisos | Mesmo teste, a partir do Perfil (o Início v2 não tem cabeçalho) |
| `fase1` (5) | Rotas, tema, offline | O título do Início é o h1 da saudação |
| `plano-manual` (1) | Produção esconde o plano manual | Na produção, "Eu mesmo monto" leva às Divisões, sem o assistente manual antigo |
| `entrega-a-executar` (1) | Sair no meio e Continuar treino | Igual; o relógio volta a andar para o Início v2 carregar (Suspense) |
| `redesenho-r1` (2) | Histórico longo empurra as ações | Com a barra fixa, o histórico rolado para a vista termina acima das ações e não fica coberto |
| `v2-t1` (1) | Execução mostra o RIR nas dicas | As dicas estão na folha "Como fazer", seção "Dicas do exercício" |

## Peso do app

- Carga inicial (gzip): JavaScript 174,0 KB de 205, CSS 20,9 KB de 26. Antes da T2 eram 182,9 e 22,0: caiu, porque o Início agora chega sob demanda.
- Total: JavaScript 308,5 KB de 340, CSS 37,0 KB de 40.
- Sem dependências novas.

## Resultado dos testes

- **Unidade**: 1.535 testes passando, entre eles 10 da ofensiva e 6 do Início v2.
- **Playwright**: `npx playwright test` (antigos, v2 e visuais) deu 289 passando, 0 falhando e 11 pulados. Os 11 já eram pulados antes; nenhum novo.
- **`npm run test:v2`**: visuais da T1 e da T2 e e2e da T1 e da T2, todos passando.
- **Visuais da T1 com a barra de abas nova**, todos abaixo de 8%:

  | Tela | Diferença |
  |---|---|
  | Meus treinos | 1,6% |
  | Detalhe | 1,6% |
  | Editar | 3,4% |
  | Divisão | 1,7% |
  | Prévia | 1,6% |
  | Criar | 1,4% |
  | Montar | 3,7% |
  | Biblioteca | 4,8% |
  | Semana | 1,3% |
  | Revisão | 0,8% |

- **`npm run check`**: todas as etapas passam neste Windows, menos o teste do `server/`, que falha só aqui por fim de linha CRLF em `server/wrangler.toml`. Era assim antes; `server/` não foi tocado. Como o `check` para nessa etapa, rodei as seguintes uma a uma (build, unidade, Playwright).

## Jornada completa (app vazio)

`JORNADA=t2 npm run test:jornada` (`tests/e2e/v2-jornada.spec.ts`). As capturas estão em `docs/handoffs/v2/jornada-t2/`, de 01 a 12. O caminho: Boas-vindas → primeiro acesso → plano pronto → Início → aba Treino → Divisões prontas → Detalhe → Começar → 1 série → descanso → concluir → resultado.

Telas que ainda são as antigas ou que têm algo fora do desenho:

| Captura | O que é | Quando muda |
|---|---|---|
| 01 Boas-vindas | Tela nova (r2/03) | — |
| 02 e 03 Primeiro acesso | Assistente antigo (10 passos) | T3 |
| 04 Plano pronto | "Seu plano" antigo, sem as divisões do dono | T3 |
| 05 Início | Tela nova (r2/01). O plano começa na semana seguinte, então o cartão mostra "Primeiro treino" e "Começar o plano hoje" | — |
| 06 a 08 Aba Treino, Divisões e Detalhe | Telas da T1, com a barra de abas nova | — |
| 09 Execução | Tela da R1, já sem "Os números em cinza…" e "Dicas do exercício" na tela, com "Concluir série" fixo | — |
| 10 a 12 Descanso, concluir e resultado | Telas da R1 (não fazem parte das rodadas T1 a T3) | Depois |

## Como testar

1. `npm run build` e `npm run preview`. Abra `http://127.0.0.1:4173/Projeto-Treino/` no celular ou com a janela estreita.
2. App vazio: aparecem as Boas-vindas com o Frango. "Eu mesmo monto" leva às Divisões prontas.
3. Recarregue: abre o Início, com a semana, o cartão Hoje e os resumos. Toque no "+" da água e veja o valor mudar também na aba Dieta.
4. Comece um treino e volte ao Início: o cartão diz "Agora: … exercício N de M", com "Continuar treino".
