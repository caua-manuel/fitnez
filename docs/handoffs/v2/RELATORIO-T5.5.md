# Relatório da T5.5 (última rodada antes de publicar)

Branch `redesenho-v2`, a partir da tag `v2-t5.4-ok`. A tag desta rodada, `v2-t5.5-ok`, existe só neste computador. Nada foi enviado: sem push, sem publicação, sem merge na `main`.

Jornada completa em `docs/handoffs/v2/jornada-t5.5/` (35 telas), começando numa **terça, 08/12/2026**. Há duas capturas novas depois do treino: `19-inicio-treino-feito` e `20-aba-treino-feito`.

## 1. Escudo e ofensiva antes do início do plano (erro principal)

**O que acontecia:** o plano guarda como início a segunda-feira da semana, porque as 12 semanas contam a partir dela. Quem começava numa terça tinha a segunda contada como falta: aparecia "protegido pelo escudo", e o escudo da semana ia para 0.

**Agora:** o app guarda também o dia em que você começou de fato. Os dias antes dele ficam neutros no Início, no Treino concluído e na Evolução do Frango:
- não gastam escudo;
- não aparecem como perdidos nem como protegidos.

As semanas do plano continuam contando da segunda, como antes.

**Onde o dia real é gravado:**
- no primeiro acesso ("Começa em: Hoje");
- no "Começar treino" do Início antes do plano;
- na data de início do Perfil;
- ao importar um plano.

Se o início for numa semana futura, ele começa na segunda daquela semana, como sempre.

**Testes:**
- `tests/unit/t55Inicio.test.ts`: começo na terça, no sábado e no domingo; a semana seguinte volta a contar as faltas; a faixa do Treino concluído; o backup.
- `tests/e2e/v2-t5-5.spec.ts`: os três começos no app de verdade, conferindo o Início e o "1 escudo esta semana".

## Acabamentos

| Item | O que mudou | Teste |
|---|---|---|
| 2. Selo "Feito" na aba Treino | O treino feito hoje troca "Hoje" por "Feito", como no Início | `v2-t5-5.spec.ts` (terça) |
| 3. Círculo do dia feito | No Início, o círculo de hoje feito fica preenchido com a cor da marca, como no Treino concluído | `v2-t5-5.spec.ts` (compara a cor das duas telas) |
| 4. Regra única de "exercício feito" | Pelo menos 1 série concluída (aquecimento não conta). Vale na confirmação ("Você fez 1 de 9"), na lista do treino e no Treino concluído. A lista da confirmação continua dizendo o que faltou ("falta 1 série") | `t55Acabamento.test.ts` (4) |
| 5. "na próxima segunda" | O treino cujo dia caiu antes do início mostra "na próxima segunda" ("no próximo sábado") no lugar de "ainda não feito" | `t55Acabamento.test.ts` (5) e `v2-t5-5.spec.ts` |
| 6. "1 série" | Singular em todo lugar: prescrição sem repetições, avisos da montagem ("some 1 série"), execução, compartilhar e leitores de tela | `t55Acabamento.test.ts` (6) |
| 7. Carga na primeira vez | Sem histórico, uma frase só no topo da lista: "Primeira vez: escolha uma carga em que sobrem 2 repetições". O "–" de cada exercício saiu. A frase "A carga ao lado é a sugestão para hoje" só aparece quando há sugestão | `v2-t5-5.spec.ts` (7) |
| 7. Selo "E" | Era a inicial do nome, mostrada quando o exercício não tem ilustração (Extensão de quadril). Troquei a letra por um halter neutro, em todas as miniaturas sem imagem | `v2-t5-5.spec.ts` (7) |
| 8. "Instale o app primeiro" | Saiu do começo do app. O app abre direto nas Boas-vindas. O convite para instalar fica no cartão do Treino concluído (e no Perfil) | `v2-t5-5.spec.ts` (8 e terça) e `instalar-primeiro.spec.ts` reescrito |
| 9. Pergunta 6 | "Estou grávida" e "Estou amamentando" só aparecem quando o sexo não é Masculino. Se a pessoa marcou e depois voltou e escolheu Masculino, essas respostas saem. Saiu também a frase repetida "Marque todas que valem" do topo; o texto de baixo continua | `t55Acabamento.test.ts` (9) e `v2-t5-5.spec.ts` (9) |
| 10. Telas em 375 × 667 | Veja abaixo | `v2-t5-5.spec.ts` (10) |

### 10. Execução e folhas em 375 × 667

Antes, nessa tela menor:
- na execução, a série 2 ficava cortada atrás dos botões;
- no "Concluir o treino?", os dois botões ficavam fora da tela, sem sinal de que dava para rolar;
- no descanso, o "Começar série 2 agora" ficava fora da tela;
- o menu de uma série saía pela parte de baixo da tela.

Agora:
- **Execução:** em telas baixas, a foto encolhe e as duas séries cabem acima dos botões. Os botões do pé têm uma sombra leve, que mostra quando há conteúdo rolando por trás.
- **Descanso:** em telas baixas, o anel encolhe e o botão fica preso no pé da tela.
- **"Concluir o treino?":** os dois botões ficam presos no pé da folha, e a lista rola por trás deles.
- **Menus** (vale para todos os menus do app): sem espaço embaixo, o menu abre para cima. Se mesmo assim não couber, ele rola por dentro.
- **Já estavam certas:** as folhas "Trocar só hoje", "Lista do treino" e "Como fazer".

## Para você decidir

1. **Dado novo guardado (item 1).** As configurações ganharam um campo opcional com o dia real do começo. Um backup antigo, sem esse campo, continua valendo e conta da segunda, como antes, por isso não precisou de migração. O teste do backup está em `t55Inicio.test.ts`. Uma alternativa sem dado novo seria usar a data em que o plano foi montado. Recomendo o campo novo, porque ele também acerta o "Começar treino" do Início e a troca de data no Perfil. Fico com o campo?
2. **iPhone e a tela de instalar (item 8).** Aquela tela existia porque, no iPhone, o app instalado não vê os dados do Safari. Agora, quem monta o plano no Safari e só depois instala começa o app instalado sem dados. O aviso continua na folha de instalar (Perfil e Treino concluído), com a dica de restaurar um backup. Tudo bem assim?
3. **"Você fez X de Y" (item 4).** Com a regra única, o exercício começado (1 de 3 séries) já conta como feito na confirmação. A lista logo abaixo continua mostrando "faltam 2 séries".
4. **Referência da pergunta 6.** O desenho ainda mostra "Estou grávida" e "Estou amamentando". Com Masculino (o exemplo do desenho), elas não aparecem mais. O pixelmatch dessa tela foi de 5,8% para 6,2%, ainda abaixo de 8%. Quer que eu atualize a referência, como fiz na pergunta 8?

## Verificações

| Verificação | Resultado |
|---|---|
| Unidade | 1.629 passam |
| Playwright inteiro (ponta a ponta e visual) | Na rodada inteira, 356 passaram, 3 foram pulados (os lembretes, como antes) e 4 falharam. Os 4 eram testes antigos com as regras de antes; depois de reescritos, os 3 arquivos passaram (45 testes). Depois disso, o `test:v2` passou inteiro: 103 testes |
| Pixelmatch | As 31 telas abaixo de 8%. Só a pergunta 6 mudou (5,8% → 6,2%) |
| Peso do app | Carga inicial JS 165,7 de 205 KB e CSS 16,8 de 26 KB. Total JS 322,4 de 340 KB e CSS 38,6 de 40 KB |
| `npm run check` | Parou no teste do servidor de notificações (`server/test/worker.test.ts`), que esta rodada não tocou. O `server/wrangler.toml` está com quebra de linha do Windows (CRLF) neste computador, e o teste procura a do Linux. Não mexi. As etapas seguintes (build e `test:v2`) rodei em separado, e passaram |
| Telas | 390 × 844 claro e escuro, e 375 × 667 (execução, descanso e folhas) |

Testes antigos reescritos para as regras novas:
- `entrega-a-treino.spec.ts`: o "–" virou a frase "Primeira vez";
- `entrega-a-executar.spec.ts` e `session-flow.test.ts`: "Você fez 1 de 10";
- `manualFeedback.test.ts`: "some 1 série";
- `instalar-primeiro.spec.ts` e `instalar-inicio.spec.ts`: sem o passo de instalar.
