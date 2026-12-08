# Sistema visual — Fitnez

Fonte da verdade do visual entregue. Os valores abaixo espelham `src/ui/tokens.ts` e `src/ui/styles.css`; em caso de divergência, vale o código. Histórico das mudanças em `docs/handoffs/frontend-reset-visual.md` e `docs/handoffs/frontend-polimento-ui.md`.

## 1. Direção

Premium minimalista, usado com uma mão na academia ou no tatame: fundo branco, cartões com borda fina, ícones de linha, títulos curtos e uma ação principal azul por tela. A informação mais importante vem primeiro (treino de hoje, série atual, calorias restantes). Nenhum número ou gráfico aparece sem vir dos dados reais; sem registro, mostra-se estado vazio.

## 2. Tokens de cor

As vari?veis `--fz-*` ficam em `:root`. O tema escuro vale com `data-theme="dark"` ou por `prefers-color-scheme: dark` no autom?tico.

| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `brand` | `#6155F5` | `#8F86FF` | a??o principal, item ativo, progresso e links |
| `on-brand` | `#FFFFFF` | `#15141C` | texto sobre brand |
| `brand-soft` | `#ECEAFE` | `#2A2650` | sele??o, chips e avisos neutros |
| `on-brand-soft` | `#3B2FD0` | `#CFCBFF` | texto sobre brand-soft |
| `lavender` | `#D2CFFC` | `#3D3A66` | contornos tracejados, trilhos e bordas |
| `lime` | `#D7F75E` | `#D7F75E` | concluir s?rie ou refei??o e estado feito |
| `on-lime` | `#22290A` | `#22290A` | texto e ?cone sobre lime |
| `lime-soft` | `#F3FDCF` | `#2A3310` | linha de s?rie feita e aviso positivo |
| `on-lime-soft` | `#435A00` | `#D7F75E` | texto sobre lime-soft |
| `pink` | `#F483C7` | `#F483C7` | destaques de categoria e gr?fico |
| `on-pink` | `#3A0F2C` | `#3A0F2C` | texto sobre pink |
| `peach` | `#FFEBDC` | `#2E2620` | fundo de ilustra??o de exerc?cio |
| `flame` | `#FF8A00` | `#FFA43D` | arte e detalhes decorativos acompanhados de texto |
| `flame-ink` | `#DB6A00` | `#FFA43D` | ?cones, contornos e marca??es da ofensiva e do dia de hoje |
| `crest` | `#F2353B` | `#F2353B` | crista do Frango e da marca |
| `glow-lilac` | `#A79FFF59` | `#A79FFF59` | brilho lil?s de fundo |
| `glow-peach` | `#FFC4A266` | `#FFC4A266` | brilho p?ssego de fundo |
| `page` | `#F7F6FD` | `#15141C` | fundo de p?gina |
| `card` | `#FFFFFF` | `#1E1D27` | cart?es e folhas |
| `field` | `#EFEEF7` | `#272633` | campos, segmentados e trilhos |
| `ink` | `#212529` | `#F2F1F8` | texto principal |
| `ink-muted` | `#5C636B` | `#A9A7B8` | texto secund?rio |
| `border` | `#E4E2F0` | `#2E2C3B` | bordas e divis?rias |
| `danger` | `#C62835` | `#FF7C8B` | erro e a??o destrutiva |
| `warning-soft` | `#FFF1E0` | `#3A2A12` | fundo de aviso de cuidado |
| `on-warning-soft` | `#7A4300` | `#FFC98A` | texto sobre warning-soft |

Os nomes em uso continuam apontando para a paleta v2. `primary`, `ring`, `accent-treino` e `accent-evolucao` usam `brand`. `accent-dieta` usa `on-lime-soft`. `accent-brasa` usa `flame-ink`. Os contornos de campos e caixas usam `input` (`#767680` ou `#7A7A83`). A borda decorativa usa `border`.

### Contraste

Texto exige pelo menos 4,5:1. Componentes, ?cones e contornos essenciais exigem pelo menos 3:1. `flame-ink` no claro tem 3,22:1 na p?gina, 3,46:1 no cart?o e 3,11:1 sobre `warning-soft`. A cor `flame` ? reservada ? arte e a enfeites acompanhados de texto. Informa??o nunca depende s? de cor. Os testes `tokens.test.ts` e `tokens-v2.test.ts` verificam esses pap?is.

## 3. Tipografia

- **Nunito** vari?vel de 500 a 800, com subconjunto latino, hospedada em `public/fonts/` com licen?a OFL e dispon?vel offline. Fallback `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`.
- Pesos 500 em texto menos destacado, 600 em texto corrido, 700 em r?tulos e 800 em t?tulos, n?meros e bot?es principais.
- Tamanhos em rem, campos de 1rem e r?tulos de aba a partir de 0,75rem. N?meros tabulares em s?ries, cargas, calorias, cron?metros e gr?ficos. Nomes longos quebram linha.

## 4. Forma, sombra e espa?o

| Token | Valor | Uso |
| --- | --- | --- |
| `--radius-sm` | 14px | campos, miniaturas e avisos |
| `--radius-card` | 24px | cart?es |
| `--radius-sheet` | 32px | folhas |
| `--radius-full` | 999px | bot?es, chips e segmentados |
| `--shadow-card` | `0 6px 24px rgba(97,85,245,0.08)` | cart?es |
| `--shadow-float` | `0 12px 32px rgba(33,37,41,0.14)` | folhas e barras flutuantes |

- Alvo de toque de 48 ? 48 px, com bot?o principal de 56 px de altura. Os controles da execu??o usam `--tap-min` e mant?m as a??es na metade inferior.
- Espa?os de 4, 8, 12, 16, 24, 32 e 48 px. Margem lateral de 20 px, ou 16 px em telas at? 25rem. Conte?do reserva o espa?o da barra de abas e da ?rea segura.

## 5. Casca e desktop "folha"

Celular: coluna única, cabeçalho com marca à esquerda, sino e avatar (48 px). A partir de 48rem, `#root` vira uma **folha de 430 px** centralizada (borda 1px, raio 24, sombra suave) sobre `--surface-2`; a barra inferior fica contida na folha e as folhas de baixo (`.sheet`) respeitam a mesma largura. O foco do produto é o celular.

## 6. Navegação

Barra inferior plana de 5 colunas: Início, Treino, Dieta, Evolução, Perfil; ícone de linha (traço 1,6, 1,9 no ativo) mais rótulo visível. Altura mínima 64 px mais área segura, alvos de 48 px ou mais, linha fina no topo. Ativa em `primary` com traço curto, `aria-current="page"`. Um h1 por tela; a cada rota o foco vai ao h1; link "Pular para o conteúdo". A barra some na execução do treino.

## 7. Componentes

| Componente | Contrato |
| --- | --- |
| Botão principal | `primary`/`primary-foreground`, 56 px, raio 999, texto 800, largura total quando é a ação da tela; uma por tela; desabilitado em `secondary` com motivo escrito. |
| Botão secundário | Fundo `card`, contorno `input`, texto `foreground`, mínimo 48 px. |
| Destrutivo | Texto `destructive` sobre `destructive-soft`; exige confirmação e oferece Desfazer por 6 s (`TOAST_MS` em `src/ui/UndoToast.tsx`). |
| Ícone-botão | 44×44 px, `aria-label` obrigatório. |
| Segmentado | Trilho cinza claro, raio 12, opção ativa azul sólida raio 10, sem sombra; `aria-pressed` ou radios nativos. |
| Chip | Fundo `surface-2`, ativo azul sólido, sem sombra, alvo de 44 px. |
| Faixa de 12 semanas | 12 segmentos de 4 px no topo do Início; concluídas em `primary`, atual só contornada, futuras em `border`; `role="img"` com "Semana N de 12 do plano". Sequência de semanas ao lado, em texto com o ícone de fogo em brasa, só a partir de 2. |
| Número herói | Só um por tela: no Início, a carga sugerida do 1º exercício (2rem, 800, tabular). |
| Linha de lista | Atalho em linha (ícone, duas linhas de texto, valor à direita, seta), borda `border`, sem sombra; usada para a dieta no Início e o treino livre. |
| Cartão e linha de lista | Borda hairline, raio 16, sombra quase invisível; item clicável com 44 px ou mais. |
| Campo | 48 px, borda 1px `input`, raio 14, foco `ring` 2px; label visível; erro com `aria-invalid` e texto. |
| Linha de série | Número (menu), "Antes", repetições (`inputMode="numeric"`), carga (`inputMode="decimal"`, aceita vírgula) e caixa de marcar, todos com 48 px; concluir copia o último valor (2 toques). Na série ativa de exercício com barra, logo abaixo da carga, o botão neutro "Anilhas para X kg" (ícone de anilha, sem borda) abre a calculadora; "Usar X kg" só preenche a carga, nunca conclui a série. |
| Aviso de estagnação | Linha discreta (`.ex-stag`) no cabeçalho do exercício na execução e na página do exercício: ícone de informação em `muted`, texto do domínio (`stagnation`), fundo `surface-2`, sem cor de alerta. Ação secundária neutra: "Ajustar repetições" (com Desfazer) ou "Trocar só hoje"; semana leve é só texto. |
| Execução: série ativa | Primeira linha ainda não feita com fundo `surface-2`, número em `foreground` 700 e `aria-current="step"`; depois de marcar, rola para ficar acima do rodapé. Com o exercício completo, o rodapé mostra "Próximo: {nome}" (secundário, 48 px). Sugestão (placeholder) em peso 400 e `muted`; valor digitado em peso 700 e `foreground`. Cronômetro geral em 1,125rem, peso 600, `m:ss`. |
| Histórico rápido | Folha aberta pelo nome do exercício na execução (ícone de histórico ao lado do nome) ou por "Últimas sessões" no menu: até 5 sessões anteriores a hoje, sem aquecimento, data com dia da semana e "há N dias", séries em números tabulares; "Ver exercício" leva à página completa. Não desmonta a execução. |
| Anel e barra de progresso | Trilho cinza azulado visível, preenchimento `primary`, valor em texto junto; `role="progressbar"` só com valor calculado. Faixa de 12 semanas com concluídas em `primary`, atual contornada. |
| Gráficos | SVG próprio; `role="img"` com resumo e valores em texto; sem dados, estado vazio. |
| Interruptor | `role="switch"`, 44 px de alvo, texto "Ativadas/Desativadas". |
| Folha (`.sheet`) | Sobe do rodapé, raio superior 32, fecha com Escape e toque fora, foco contido, retorno ao origem. |
| Aviso e toast | `role="status"` (rotina) ou `role="alert"` (erro); Desfazer de 44 px por 6 s; o tempo pausa com foco ou ponteiro. Na execução, o toast não fala (`silent`): a série tem um anúncio único na região da própria tela. |
| Marca (`Logo.tsx`) | Marca com s?mbolo do Frango, texto roxo no claro e branco no escuro. O slogan ?TREINO + DIETA? aparece no cabe?alho principal. |
| Thumb (`Thumb.tsx`) | `Thumb({ kind: 'meal' \| 'exercise' \| 'hero', id, group, size, label })`. Mostra foto de `public/img/<kind>/<id>.jpg` (ou `.webp`) apenas para ids listados em `src/ui/photos.ts`; sem foto, tile minimalista com ícone de linha (por refeição, grupo muscular ou padrão) e tom por opção A, B ou C; hero usa composição em `accent-soft`. Sem requisição para ids fora do manifesto. Sem ilustrações de desenho animado. |

### Frango

1. Aparece no descanso, na conclus?o e em resumos. Durante uma s?rie, a execu??o fica sem mascote.
2. Mantenha o mascote longe de avisos de sa?de, dor, seguran?a, restri??o ou erro.
3. Use no m?ximo um Frango na mesma tela.
4. O tom ? de parceiro, sem ordens nem culpa.

As poses WebP s?o decorativas, com tamanho reservado e carregamento sob demanda. A prefer?ncia por movimento reduzido desliga qualquer anima??o.

## 8. Estados

Todo estado vazio, de erro ou de carregamento tem título curto, uma frase e uma ação, em português, sem culpar a pessoa. Carregando: "Abrindo seus dados…". Falha ao salvar: "Não foi possível salvar. O que você digitou continua na tela." Evolução sem dados: texto com atalho para registrar. Dieta sem registro: "Nada marcado hoje". Importação de backup sempre com prévia e confirmação; conteúdo importado é texto, nunca HTML. Offline: "Disponível offline" só após o cache; atualização com "Atualizar agora" e "Depois".

## 9. Movimento

Microinterações da execução (Fase 3): pressionar ✓ escala a caixa para 0,92 em 100 ms; o traço do ✓ da série dura 200 ms (300 ms só no Concluído); o painel de descanso entra com opacidade e 8 px em 200 ms; recorde: linha com opacidade e 4 px em 240 ms (atraso de 120 ms), troféu de 0,85 a 1 em 280 ms e vibração `[12, 60, 12]`. Concluído: sequência única abaixo de 800 ms (marca 220 ms, título aos 180 ms, cartões aos 260/320/380 ms, recordes aos 500 ms), botões tocáveis desde o início. Barras de progresso só com `transform: scaleX`. `CountUp` padrão de 350 ms; contadores até 20 aparecem prontos. Uma curva só: `--mv-ease`.

Movimento só explica mudança de estado: transições de cor e opacidade de 120 a 150 ms, escala 0,98 ao pressionar, folha em 200 ms. Proibido `transition: all`, pulsos e animação de layout. Com `prefers-reduced-motion: reduce` tudo vira troca imediata. Hover só com `(hover: hover) and (pointer: fine)`.

Regras do ADR 006 (utilitários em `src/ui/motion`): duração de 120 a 350 ms, easing `cubic-bezier(.2,.8,.2,1)`; só `transform` e `opacity`; nada em loop; nunca bloqueia toque nem teclado; desligado com `prefers-reduced-motion` (valor final direto, sem transformações) e com a aba oculta. Usos permitidos, com parcimônia: contagem em números-chave (`CountUp`: calorias, macros, volume, peso, contadores), entrada em sequência de listas e cartões na primeira visita da sessão (`Reveal`, 60 ms por posição, máximo de 6 passos; em listas, `useStagger` aplica a classe no próprio `li`), anel de progresso que preenche (`AnimatedRing`, anel de calorias), marca de concluído desenhada só no toque (`CheckDraw`, 300 ms) e inclinação 3D leve só com mouse (`useTilt`, até 4 graus, nunca em toque).

## 10. Acessibilidade (WCAG 2.2 AA)

Contraste conforme a seção 2; foco visível `ring` nunca removido e não encoberto pela barra; teclado completo; alvos de 48 px; tamanhos em rem com zoom até 200%; `env(safe-area-inset-*)` e `viewport-fit=cover`; `lang="pt-BR"`, datas e números em pt-BR.

## 11. PWA e identidade

Nome e nome curto "Fitnez", `display: standalone`, `orientation: portrait`, `lang: pt-BR`. `background_color` ? `#F7F6FD` e `theme_color` ? `#6155F5` (meta `theme-color` `#15141C` no tema escuro). ?cones da instala??o em 192, 512, maskable 512 e apple-touch 180.

## 12. Verificação

360×800 e 1280×800 (folha), zoom de 200%, claro, escuro e automático, nomes longos, teclado completo, movimento reduzido, estados vazio, erro e carregamento. Capturas: `scripts/capturas.cjs` e `scripts/capturas-desktop.cjs`. Lacuna assumida: sem teste em Safari físico nem leitor de tela.
