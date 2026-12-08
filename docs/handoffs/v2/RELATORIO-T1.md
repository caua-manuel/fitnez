# Relatório da T1: Treinos com autonomia e as 6 divisões do dono

05/12/2026. Branch `redesenho-v2`, tag `v2-t1-ok`. Nada foi publicado nem enviado ao GitHub.

## O que ficou pronto

Todas as telas são rotas com `#`, então o "voltar" do navegador funciona em cada uma.

| Tela | Rota | Desenho |
|---|---|---|
| Aba Treino (semana, cartões, Divisões prontas, Treino livre, + Novo treino, Criar minha divisão) e segmento Biblioteca | `#treino` | r2/04 |
| Detalhe do treino | `#treino/<id>` | r2/05 |
| Editar treino (e treino novo) | `#treino/<id>/editar`, `#treino/_/novo` | r2/06 |
| Escolher a divisão (a recomendada primeiro) | `#treino/divisoes` | r5/01 |
| Prévia da divisão | `#treino/divisoes/<divisão>` | r5/02 |
| Criar minha divisão | `#treino/criar` | r5/03 |
| Montar treino | `#treino/montar/<n>` | r5/04 |
| Biblioteca (vários de uma vez, "Criar exercício") | `#treino/biblioteca/<n>`, `#treino/<id>/biblioteca` | r5/05 |
| Semana | `#treino/semana` | r5/06 |
| Revisão e "Salvar plano" com a folha de segurança | `#treino/revisar` | r5/07 |

- As 6 divisões do dono ficam com o limite delas: até 10 exercícios por treino e de 2 a 6 treinos. As divisões que a pessoa cria não têm limite próprio; valem só o limite técnico e o teto de segurança de dias.
- O RIR é por exercício e aparece no Detalhe, no Montar e na Execução ("Dicas do exercício"). A nota do dono (por exemplo, "só se o joelho estiver confortável") aparece embaixo do nome, no Detalhe e na Execução.
- No "Trocar", as alternativas do JSON aparecem primeiro.
- O plano é gravado pelo mesmo caminho do "Eu mesmo monto", com o desfazer. O botão "Eu mesmo monto" do assistente agora abre a tela Divisão. O fluxo antigo deixou de ser usado (ADR 018).
- A Revisão avisa quando um treino está sem exercícios e só libera "Salvar plano" depois que ele ganhar um.

## Diferença de cada tela para o desenho

Medida pelo teste `tests/visual/t1.spec.ts` (390 de largura, escala 2, tema claro; limite de 8%). As imagens de diferença ficam em `docs/handoffs/v2/diff/`; as capturas do app, em `test-results/v2-telas/` (fora do Git).

| Tela | Diferença |
|---|---|
| Aba Treino (até o cartão "Divisões prontas") | 1,6% |
| Detalhe do treino | 1,6% |
| Editar treino | 3,4% |
| Divisão | 1,7% |
| Prévia da divisão | 1,6% |
| Criar minha divisão | 1,4% |
| Montar treino | 3,7% |
| Biblioteca | 4,8% |
| Semana | 1,3% |
| Revisão | 0,8% |

O que sobra de diferença:

- **Aba Treino:** cada cartão tem o botão "⋮" (Editar, Duplicar, Apagar), que o desenho não mostra. Por isso a data "há 3 dias" fica um pouco mais à esquerda. A tela inteira, com o cartão novo "Divisões prontas", está em `diff/t1-MeusTreinos-tela-inteira.png`; a comparação vai só até antes desse cartão, como pede a especificação.
- **Editar:** o desenho mostra "8–10" no búlgaro, mas o plano guarda "8–10 por perna", então o contador ocupa uma linha própria. Os números não foram mudados.
- **Montar:** o tempo é calculado pela regra do app ("cerca de 39 min"); o desenho mostra 55 min.
- **Biblioteca:** pequenas diferenças de borda e de sombra.

## Perguntas ao dono

1. **"+ Novo treino" na aba Treino:** a especificação diz que ele abre o Montar. Fiz abrir o Editar vazio, porque o Montar faz parte do fluxo de divisão (com passos e "Próximo"), e um treino solto não tem esse fluxo. Pode ficar assim?
2. **Botão "⋮" nos cartões da aba Treino:** o desenho não tem. Pus nele Editar, Duplicar e Apagar. Prefere assim ou só no Detalhe?
3. **Editar treino:** o desenho tem o X para remover. Mantive o X e pus mais opções ao tocar no nome (Trocar, Ajustar séries/repetições/RIR, mover para cima ou para baixo, Remover). Está bom?
4. **Os contadores do Editar** (séries e repetições) mudam as 12 semanas juntas. A diferença por bloco de semanas fica em "Avançado: descanso e semanas". Concorda?
5. **Treino já feito hoje:** o Detalhe mostra "Ver resultado". "Refazer hoje" ficou sem lugar (veja abaixo).
6. **Nota da Revisão:** o texto do desenho ("Ombros e braços têm mais séries que peito…") aparece quando a divisão diz "Foco em …". Nas outras divisões não aparece nota. Pode ficar assim?
7. **Segmento Biblioteca da aba Treino:** por enquanto é só para consulta (busca e filtros). Quer que tocar num exercício abra "Como fazer"?
8. **Respostas guardadas:** quem nunca respondeu ao primeiro acesso não tem divisão recomendada, e a lista aparece sem o selo "Combina com suas respostas". Tudo bem até a T3?

## Funções sem lugar

O que a aba Treino antiga tinha e o desenho novo não tem. Nada disso foi pendurado nas telas novas:

- a linha das 12 semanas e os detalhes por dia da semana;
- as abas "Detalhes" e "Histórico" do Detalhe antigo;
- o menu "Ver exercício" e "Editar exercício" (o "Como fazer" continua na Execução);
- o texto de aviso de saúde que ficava na aba Treino (os avisos de saúde continuam no assistente e na folha de segurança);
- o aviso "Treino criado" no topo;
- "Refazer hoje";
- a Biblioteca antiga de treinos salvos e "Restaurar plano padrão".

## Testes

- `npm run check`: config, typecheck, 1516 testes de unidade, build e `npm run test:v2` (os 10 visuais e os 9 de ponta a ponta da T1). Tudo passa, menos 1 teste do `server/` que já falhava antes desta rodada (veja abaixo).
- **Teste do `server/` que já falhava:** "Worker sem console, logs ou traces" procura `\n` em `server/wrangler.toml`. Neste Windows o arquivo foi baixado com CRLF; no Git ele está com LF, e no Linux da integração contínua passa. Não mexi em `server/`.
- Os 9 cenários de `tests/e2e/v2-t1.spec.ts` passam: as 6 divisões até o Detalhe com os números do JSON; criar do zero; editar com a alternativa primeiro; duplicar e apagar sem perder histórico; criar exercício; folha de segurança; desfazer; voltar e abas; Execução com RIR e nota do joelho.
- **Testes antigos que ficaram obsoletos:** a lista está na seção "Specs antigos" abaixo. Nenhum foi apagado nem desligado.

## Specs antigos

A suíte antiga inteira (`npx playwright test --project=e2e`) deu 193 passando, 11 pulados (já eram pulados antes) e 64 falhando. Ela não entra no `npm run check`.

Rodá-la achou um problema de verdade, já corrigido: **sem conexão**, as telas novas tentavam carregar as fotos dos exercícios, que de propósito ficam fora do cache offline, e o console acusava erro. Agora, sem conexão (ou se a foto falhar), aparece a inicial do nome. Os testes do PWA offline (`fase1.spec.ts` e `adr011-demo.spec.ts`) voltaram a passar.

As 62 falhas restantes procuram as telas antigas da aba Treino (o título "Upper A" como h2, o menu antigo, a Biblioteca de treinos salvos, o Editor antigo) ou algo que já tinha mudado antes desta rodada. Ficam para serem reescritas ou aposentadas quando o dono decidir:

| Spec | Falhas | Por quê |
|---|---|---|
| `entrega-a-treino.spec.ts` | 21 | Telas antigas da aba Treino (Meu plano, Biblioteca de treinos, Detalhe antigo, menu ⋮ antigo, aviso de saúde no fim) |
| `entrega-a-executar.spec.ts` | 14 | Entram na Execução pelo Detalhe antigo (procuram "Upper A" como h2) |
| `entrega-a-editor.spec.ts` | 9 | Editor antigo e "Restaurar treinos originais" |
| `ondas-hevy.spec.ts` | 8 | Entram pelo Detalhe antigo |
| `ilustracoes.spec.ts` | 5 | A folha de exercícios era aberta pelo Detalhe antigo |
| `rascunho-executar.spec.ts` | 2 | Entram pelo Detalhe antigo |
| `adr011-academia.spec.ts` | 1 | Procura o link "Começar treino" do Detalhe antigo |
| `assistente-inicio.spec.ts` | 1 | Procura "Futebol" na aba Treino antiga; antes disso o teste confere que o plano gravou o esporte, e essa parte passa |
| `entrega-a-inicio.spec.ts` | 1 | Espera o botão azul antigo; o roxo veio com a identidade nova (commit `400757c`), antes desta rodada |

## Peso do app

- Carga inicial: JavaScript 182,9 KB de 205 e CSS 22,0 KB de 26 (não cresceu).
- Total: JavaScript 308,6 KB e CSS 36,1 KB. Os limites totais subiram para 340 e 40, como a regra da rodada permite (nota no ADR 020): as telas antigas continuam no repositório, porque nada é apagado nesta fase.
- O fluxo de montar o plano ficou num pedaço separado, que só carrega quando é aberto.

## Decisões registradas

- ADR 018: "Eu mesmo monto" aponta para as telas novas.
- ADR 020: orçamento total.
- ADR 022: `pixelmatch` só nos testes.

## Como testar

1. No terminal, na pasta do projeto: `npm run build` e depois `npm run preview`.
2. Abra o endereço que aparecer (termina em `/Projeto-Treino/`) e vá na aba **Treino**.
3. Toque em **Divisões prontas**, escolha uma, toque em **Usar**, passe pelos treinos, escolha os dias, revise e **Salvar plano**. Logo depois aparece **Desfazer**.
4. Experimente também **Criar minha divisão**, **+ Novo treino** e, num treino, **Editar**.
