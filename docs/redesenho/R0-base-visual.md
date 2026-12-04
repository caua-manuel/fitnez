# R0 · Base visual do Fitnez v2

Objetivo: trocar a identidade do app (cores, fonte, formas, logo, ícone) e criar o componente do Frango. **Nenhuma tela muda de layout nesta rodada.** As telas atuais só passam a usar as cores e a fonte novas. Os layouts novos chegam a partir da R1.

Leia antes: `PLANO.md` (regras de trabalho), `DESIGN.md`, `src/ui/styles.css`, `src/ui/tokens.ts`.

## 1. Cores

### Tema claro

| Token novo | Valor | Uso |
|---|---|---|
| `brand` | `#6155F5` | ação principal, item ativo, progresso, links |
| `on-brand` | `#FFFFFF` | texto sobre `brand` |
| `brand-soft` | `#ECEAFE` | fundo de seleção, chips, avisos neutros |
| `on-brand-soft` | `#3B2FD0` | texto sobre `brand-soft` |
| `lavender` | `#D2CFFC` | contornos tracejados, trilhos, bordas de opção |
| `lime` | `#D7F75E` | **só** a ação de concluir (série, refeição) e o estado "feito" |
| `on-lime` | `#22290A` | texto e ícone sobre `lime` |
| `lime-soft` | `#F3FDCF` | linha de série feita, aviso positivo |
| `on-lime-soft` | `#435A00` | texto sobre `lime-soft` |
| `pink` | `#F483C7` | destaque de categoria (3º treino, gráfico) |
| `on-pink` | `#3A0F2C` | texto sobre `pink` |
| `peach` | `#FFEBDC` | fundo das ilustrações de exercício |
| `flame` | `#FF8A00` | arte e detalhes decorativos acompanhados de texto, como o desenho do Frango |
| `flame-ink` | `#DB6A00` | ícones, contornos e marcações, como a chama da ofensiva e o anel do dia de hoje |
| `crest` | `#F2353B` | crista do Frango e da logo (nunca em texto) |
| `glow-lilac` | `#A79FFF59` | brilho desfocado de fundo |
| `glow-peach` | `#FFC4A266` | brilho desfocado de fundo |
| `page` | `#F7F6FD` | fundo da página |
| `card` | `#FFFFFF` | cartões e folhas |
| `field` | `#EFEEF7` | campos, segmentado, trilho de progresso |
| `ink` | `#212529` | texto principal |
| `ink-muted` | `#5C636B` | texto secundário |
| `border` | `#E4E2F0` | divisórias |
| `danger` | `#C62835` | erro e ação destrutiva |
| `warning-soft` / `on-warning-soft` | `#FFF1E0` / `#7A4300` | avisos de cuidado (ex.: joelho) |

### Tema escuro

Já conferi os pares de texto dos dois temas: o menor contraste é 4,74:1 (`brand` como texto sobre `page`, no claro). O teste abaixo serve para garantir que isso continue assim.

| Token | Valor |
|---|---|
| `brand` / `on-brand` | `#8F86FF` / `#15141C` |
| `brand-soft` / `on-brand-soft` | `#2A2650` / `#CFCBFF` |
| `lavender` | `#3D3A66` |
| `lime` / `on-lime` | `#D7F75E` / `#22290A` |
| `lime-soft` / `on-lime-soft` | `#2A3310` / `#D7F75E` |
| `pink` / `on-pink` | `#F483C7` / `#3A0F2C` |
| `peach` | `#2E2620` |
| `flame` / `flame-ink` | `#FFA43D` / `#FFA43D` |
| `page` / `card` / `field` | `#15141C` / `#1E1D27` / `#272633` |
| `ink` / `ink-muted` | `#F2F1F8` / `#A9A7B8` |
| `border` | `#2E2C3B` |
| `danger` | `#FF7C8B` |
| `warning-soft` / `on-warning-soft` | `#3A2A12` / `#FFC98A` |

O texto de cada par precisa de contraste de pelo menos 4,5:1. Use `contrast()` de `src/ui/tokens.ts` num teste novo, `tests/unit/tokens-v2.test.ts`, cobrindo todos os pares "on-x sobre x" e `ink`/`ink-muted` sobre `page`, `card` e `field`, nos dois temas. `flame-ink` exige 3:1 na página, no cartão e sobre `warning-soft`. No claro, os valores são 3,22:1, 3,46:1 e 3,11:1. Se algum par falhar, **pare e mostre os números ao dono**. Não troque cor por conta própria.

### Como ligar às variáveis que já existem

Mantenha os nomes atuais das variáveis CSS (`--primary`, `--background` etc.) para não quebrar as telas, e aponte cada um para o valor novo:

| Variável atual | Passa a valer |
|---|---|
| `--primary`, `--ring`, `--accent-treino`, `--accent-evolucao` | `brand` |
| `--primary-foreground` | `on-brand` |
| `--background`, `--page`, `--surface-2` | `page` |
| `--card` | `card` |
| `--secondary`, `--surface`, `--accent-soft` | `field` |
| `--foreground`, `--ink` | `ink` |
| `--muted-foreground`, `--ink-2` | `ink-muted` |
| `--border`, `--hairline` | `border` |
| `--success`, `--accent-dieta` | `on-lime-soft` |
| `--success-soft` | `lime-soft` |
| `--warning` / `--warning-soft` | `on-warning-soft` / `warning-soft` |
| `--destructive` | `danger` |
| `--accent-brasa` | `flame-ink` |

Acrescente também as variáveis novas com o prefixo `--fz-` (ex.: `--fz-lime`, `--fz-on-lime`, `--fz-peach`), que as rodadas seguintes vão usar. Atualize `palette` em `src/ui/tokens.ts` com os mesmos valores.

## 2. Fonte

- Troque Figtree por **Nunito** (fonte variável, pesos 500 a 800), servida pelo próprio app, como a Figtree é hoje.
- Arquivo: `docs/redesenho/assets/fonte/nunito-latin-wght-normal.woff2`. Copie para `public/fonts/`, junto com a licença `OFL-Nunito.txt`.
- Um único `@font-face` com `unicode-range` latino (o subconjunto cobre ã, ç, é…). `font-display: swap`.
- Pesos usados: 500 (corpo raro), 600 (texto), 700 (rótulos), 800 (títulos, números, botões).
- Números: `font-variant-numeric: tabular-nums` onde já existe a classe `num`.
- Os arquivos da Figtree ficam onde estão. Ponha na lista "Para o dono apagar".

## 3. Formas

| Token | Valor | Uso |
|---|---|---|
| `--radius-sm` | 14px | campos, miniaturas, avisos |
| `--radius-card` | 24px | cartões |
| `--radius-sheet` | 32px | folhas que sobem de baixo |
| `--radius-full` | 999px | botões, chips, segmentado |
| `--shadow-card` | `0 6px 24px rgba(97,85,245,0.08)` | cartões |
| `--shadow-float` | `0 12px 32px rgba(33,37,41,0.14)` | barra de abas, barra do treino aberto, folhas |

Botões são sempre pílula (`999px`), com altura mínima de 48px (o botão principal tem 56px). Toque mínimo: 48×48 (`--tap-min` já existe).

## 4. Logo e ícone do app

Arquivos em `docs/redesenho/assets/logo/`. Os metadados já foram limpos.

| Arquivo | Para onde vai |
|---|---|
| `fitnez-logo.svg` | logo para fundo claro (texto `#6155F5`): substitui o conteúdo de `src/ui/Logo.tsx` |
| `fitnez-logo-claro.svg` | logo para fundo escuro (texto branco): tema escuro |
| `fitnez-simbolo.svg` | só o símbolo, para espaços pequenos |
| `icone-192.png`, `icone-512.png`, `icone-maskable-512.png`, `apple-touch-icon.png` | substituem `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `public/apple-touch-icon.png` (mesmos nomes de hoje) |

No `manifest`, `theme_color` passa a `#6155F5` e `background_color` a `#F7F6FD`. A mudança do ícone e do manifesto muda o service worker: **registre isso no relatório**, porque a versão nova só aparece depois de o dono publicar.

## 5. Componente do Frango

Arquivos: `docs/redesenho/assets/frango/*.webp` (24 poses de até 320px, 11 a 21 KB cada). Copie para `public/img/frango/`.

Crie `src/ui/Frango.tsx`:

```tsx
<Frango pose="comemorando" size={120} />
```

- `pose` é um tipo fechado com os 24 nomes dos arquivos, sem o prefixo `frango-`: `acenando`, `academia`, `agua`, `comemorando`, `corrida`, `cronometro`, `descansando`, `escudo`, `estagio-1` … `estagio-4`, `frente`, `futebol`, `icone`, `jiujitsu`, `ofensiva`, `ofensiva-perdida`, `pensando`, `recorde`, `refeicao`, `saudade`, `volei`, `yoga`.
- Renderiza `<img loading="lazy" decoding="async">` com `alt=""` (é decorativo; o texto ao lado diz o que importa) e largura e altura fixas, para a tela não pular.
- **Fora do precache**, como os WebP dos exercícios (veja `scripts/verify-build.ts`). Atualize a verificação para conferir isso.
- Com `prefers-reduced-motion`, nenhuma animação de entrada.

Regras de uso do Frango (copie para o `DESIGN.md`):
1. Nunca aparece **durante uma série** (tela de execução). Aparece no descanso, ao concluir e nas telas de resumo.
2. Nunca aparece perto de aviso de saúde, dor, segurança, restrição ou erro.
3. Nunca mais de um Frango na mesma tela.
4. Nunca dá ordem nem culpa ("você falhou"). O tom é de parceiro.

Nesta rodada o componente só é criado e testado. Ele entra nas telas a partir da R1.

## 6. DESIGN.md

Reescreva a parte de cores, fonte e formas do `DESIGN.md` com as tabelas acima e acrescente as regras do Frango. Mantenha o que continua valendo (acessibilidade, foco, alvo de toque, tema escuro).

## 7. Testes e conferência

- `tests/unit/tokens-v2.test.ts`: contraste (seção 1).
- `tests/unit/frango.test.tsx`: as 24 poses resolvem para um arquivo que existe em `public/img/frango/`; `alt` vazio; `loading="lazy"`.
- `scripts/verify-build.ts`: Frango fora do precache; ícones novos no precache (a regra atual já cobre).
- `npm run check` verde, com o orçamento de peso. **Se a fonte nova estourar o orçamento, pare e mostre os números.**
- Capturas 390×844 no tema claro e no escuro de: Início, um treino aberto, Dieta e Perfil, antes e depois.

Tag ao terminar: `redesenho-r0-ok`.
