import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Dados inteiramente sintéticos; não representam backup real do usuário.
const json = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (day: string, n: number) => { const [y, m, d] = day.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
const today = () => iso(new Date());
const monday = (day: string) => { const [y, m, d] = day.split('-').map(Number); return addDays(day, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };

interface Fixture { days?: Record<string, any>; longName?: boolean; empty?: boolean; start?: string }
function backup(f: Fixture = {}) {
 const plan = json('plan.json');
 if (f.longName) { plan.plan.sess.LONG = { name: 'Treino' + 'x'.repeat(74), sub: 'Nome muito longo para testar quebra de linha', min: '40', ex: ['supino'] }; plan.plan.order.push('LONG'); }
 if (f.empty) { plan.plan.sess.VAZIO = { name: 'Treino vazio sintético', sub: 'Sem exercícios', min: '30', ex: [] }; plan.plan.order.push('VAZIO'); }
 const state = {
  v: 3, revision: 0,
  catalog: { plan: plan.plan, diet: json('diet.json'), recipes: json('recipes.json'), revision: 0 },
  settings: { start: f.start ?? monday(today()), sched: plan.sched, theme: 'auto' },
  history: { days: f.days ?? {}, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null },
 };
 return { v: 3, app: 'treino12', exportedAt: Date.now(), state };
}
async function seed(page: Page, f: Fixture = {}) {
 await page.goto('#perfil'); await page.waitForLoadState('networkidle');
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
 await page.locator('#backup-cabeca').click(); // seção de backup do Perfil começa recolhida
 await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup(f))) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
 await page.goto('#treino');
 await expect(page.getByRole('heading', { name: 'Treino', level: 1 })).toBeVisible();
}
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
async function biblioteca(page: Page) { await page.getByRole('button', { name: 'Biblioteca', exact: true }).click(); }

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page, context }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 const monitor = (p: Page) => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
 monitor(page); context.on('page', monitor);
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem exceções nem erros de console').toEqual([]); });

// T1.1: reescritos para as telas v2 (r2/04, r2/05, r2/06). A Biblioteca de treinos salvos virou os cartões de "Meu plano";
// a Biblioteca da aba agora é de exercícios. Mapa antigo → novo em docs/handoffs/v2/RELATORIO-T1.1.md.
const cartao = (page: Page, nome: string) => page.locator('.tm-card').filter({ has: page.locator('.tm-card-nome', { hasText: new RegExp(`^${nome.replace(/[()]/g, '\\$&')}$`) }) });

test('Treino: Meu plano mostra os 4 treinos reais com duração, exercícios e último dia', async ({ page }) => {
 await seed(page);
 const nomes = page.locator('.tm-card-link .tm-card-nome');
 await expect(nomes).toHaveText(['Upper A', 'Upper B', 'Lower', 'Lower B (opcional)']);
 const ua = cartao(page, 'Upper A');
 await expect(ua).toContainText('10 exercícios');
 await expect(ua).toContainText(/\d+ min/);
 await expect(ua).toContainText(/ainda não feito|Hoje/);
 expect(await noHScroll(page)).toBe(true);
});

test('Treino: Biblioteca de exercícios filtra por grupo (Pernas, Peito) e a busca filtra', async ({ page }) => {
 await seed(page); await biblioteca(page);
 const items = page.locator('.bib-item');
 const total = await items.count();
 expect(total).toBeGreaterThan(20);
 await page.getByRole('button', { name: 'Pernas', exact: true }).click();
 await expect.poll(() => items.count()).toBeLessThan(total);
 for (const g of await page.locator('.bib-grupo').allInnerTexts()) expect(['Quadríceps', 'Posterior e glúteos', 'Panturrilha']).toContain(g);
 await page.getByRole('button', { name: 'Peito', exact: true }).click();
 for (const g of await page.locator('.bib-grupo').allInnerTexts()) expect(g).toBe('Peito');
 await page.getByRole('button', { name: 'Todos', exact: true }).click();
 await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('supino');
 await expect.poll(() => items.count()).toBeGreaterThan(0);
 for (const n of await page.locator('.bib-nome').allInnerTexts()) expect(n.toLowerCase()).toContain('supino');
 await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('zzz');
 await expect(page.getByText('Nenhum exercício encontrado.')).toBeVisible();
});

test('Treino: Meu plano mostra a semana com o treino de cada dia e o último feito em cada cartão', async ({ page }) => {
 // O desenho (r2/04) não tem selo concluído/parcial/pendente por dia: a semana diz o treino de cada dia
 // e cada cartão diz quando ele foi feito (concluído e parcial contam; pendente fica "ainda não feito").
 const mon = monday(today());
 await seed(page, { days: {
  [addDays(mon, 1)]: { workout: { sessionId: 'LW', startedAt: 1, finishedAt: 2, status: 'done', sets: 10, volume: 100 }, acts: { gym: true } },
  [addDays(mon, 2)]: { workout: { sessionId: 'UA', startedAt: 1, status: 'partial', sets: 3, volume: 30 } },
 } });
 await expect(page.getByText('Sua semana · 3 treinos')).toBeVisible();
 await expect(page.getByRole('img', { name: 'Terça: Lower', exact: true })).toBeVisible();
 await expect(page.getByRole('img', { name: 'Quarta: Upper A', exact: true })).toBeVisible();
 await expect(page.getByRole('img', { name: 'Sexta: Upper B', exact: true })).toBeVisible();
 // T3.1: dia de atividade fixa mostra a atividade ("Jiu", "Vôlei"); o dia sem nada segue "sem treino".
 await expect(page.getByRole('img', { name: 'Segunda: Jiu-jitsu', exact: true })).toHaveText('SJiu');
 await expect(page.getByRole('img', { name: 'Sábado: Vôlei', exact: true })).toBeVisible();
 await expect(page.getByRole('img', { name: 'Domingo: sem treino', exact: true })).toBeVisible();
 await expect(cartao(page, 'Lower')).not.toContainText('ainda não feito');
 await expect(cartao(page, 'Upper A')).not.toContainText('ainda não feito');
 await expect(cartao(page, 'Upper B')).toContainText(/ainda não feito|Hoje/);
 expect(await noHScroll(page)).toBe(true);
});

test('Treino: Detalhe de Upper A lista 10 exercícios sem histórico nem sugestão inventada', async ({ page }) => {
 await seed(page);
 await cartao(page, 'Upper A').locator('.tm-card-link').click();
 await expect(page).toHaveURL(/#treino\/UA$/);
 await expect(page.getByRole('heading', { name: 'Upper A', level: 1 })).toBeVisible();
 await expect(page.getByText('10 exercícios').first()).toBeVisible();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveAttribute('href', new RegExp(`#treino/UA/executar\\?dia=${today()}`));
 const items = page.getByRole('list', { name: 'Exercícios do treino' }).getByRole('listitem');
 await expect(items).toHaveCount(10);
 await expect(items.first()).toContainText('Supino com halteres');
 await expect(items.first().locator('.td-presc')).toContainText(/^4 × 5 a 8/);
 // Sem histórico, nenhuma carga sugerida. T5.5: no lugar do "–" em cada linha, uma frase só no topo da lista.
 await expect(page.locator('.td-kg')).toHaveCount(0);
 await expect(page.getByRole('note').filter({ hasText: 'Primeira vez: escolha uma carga em que sobrem 2 repetições' })).toHaveCount(1);
 expect(await noHScroll(page)).toBe(true);
});

test('Treino: Detalhe mostra a carga sugerida a partir do último desempenho, sem campo para preencher', async ({ page }) => {
 const past = addDays(today(), -3);
 const rows = [1, 2, 3, 4].map(() => ({ kg: '30', reps: '8', done: true }));
 await seed(page, { days: { [past]: { log: { supino: rows, orfao: rows }, workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 4, volume: 960 } } } });
 await page.goto('#treino/UA');
 const first = page.getByRole('list', { name: 'Exercícios do treino' }).getByRole('listitem').first();
 await expect(first.locator('.td-kg')).toHaveText(/32,5 kg$/);
 await expect(page.getByText('A carga ao lado é a sugestão para hoje.')).toBeVisible();
 await expect(page.locator('input')).toHaveCount(0);
 // T5.5: os outros 9 (sem histórico) não mostram "–"; a frase "Primeira vez" aparece uma vez no topo.
 await expect(page.locator('.td-kg')).toHaveCount(1);
 await expect(page.getByRole('note').filter({ hasText: 'Primeira vez:' })).toHaveCount(1);
 // O exercício que saiu do plano ("orfao") não aparece no Detalhe e não quebra a tela.
 await expect(page.getByRole('list', { name: 'Exercícios do treino' }).getByRole('listitem')).toHaveCount(10);
});

test('Treino: cartão de Meu plano mostra o último dia feito', async ({ page }) => {
 const past = addDays(today(), -3);
 await seed(page, { days: { [past]: { workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 4, volume: 960 } } } });
 await expect(cartao(page, 'Upper A')).not.toContainText('ainda não feito');
 await expect(cartao(page, 'Upper A')).toContainText(/há 3 dias|Hoje/);
});

test('Treino: nome longo quebra linha sem rolagem horizontal em 360px', async ({ page }) => {
 await seed(page, { longName: true });
 await expect(page.locator('.tm-card-nome', { hasText: /^Treinoxxxx/ })).toBeVisible();
 expect(await noHScroll(page)).toBe(true);
 await page.goto('#treino/LONG');
 await expect(page.getByRole('heading', { name: /^Treinoxxxx/, level: 1 })).toBeVisible();
 expect(await noHScroll(page)).toBe(true);
});

test('Treino: rota de edição abre o editor do treino', async ({ page }) => {
 await seed(page);
 await page.goto('#treino/UA/editar');
 await expect(page.getByRole('heading', { name: 'Editar Upper A', level: 1 })).toBeAttached();
 await expect(page.getByText('Editar treino', { exact: true })).toBeVisible();
 await expect(page.getByLabel('Nome do treino')).toHaveValue('Upper A');
});

const lum = (rgb: string) => {
 const [r, g, b] = (rgb.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number).map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
 return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const paint = (el: Locator) => el.evaluate(node => {
 let bg = 'rgba(0, 0, 0, 0)', n: Element | null = node;
 while (n) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(.*, 0\)$/.test(c) && c !== 'transparent') { bg = c; break; } n = n.parentElement; }
 return { color: getComputedStyle(node).color, bg };
});

for (const scheme of ['light', 'dark'] as const) {
 test(`Treino: item Apagar do menu ⋮ tem contraste AA (${scheme})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme });
  await seed(page);
  await page.getByRole('button', { name: 'Mais opções de Upper A' }).click();
  const item = page.getByRole('dialog', { name: 'Upper A' }).getByRole('button', { name: 'Apagar', exact: true });
  await expect(item).toBeVisible();
  const { color, bg } = await paint(item);
  expect(color).not.toBe(bg);
  expect(ratio(color, bg)).toBeGreaterThanOrEqual(4.5);
 });
}

test('Treino: Remover do treino (no Editar) tem contraste AA', async ({ page }) => {
 await seed(page); await page.goto('#treino/UA/editar');
 await page.getByRole('button', { name: 'Supino com halteres: mais opções' }).click();
 const item = page.getByRole('dialog', { name: 'Supino com halteres' }).getByRole('button', { name: 'Remover', exact: true });
 const { color, bg } = await paint(item);
 expect(ratio(color, bg)).toBeGreaterThanOrEqual(4.5);
});

test('Treino: busca na Biblioteca acha o exercício pelo nome e diz o grupo', async ({ page }) => {
 await seed(page); await biblioteca(page);
 await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('supino com halteres');
 const item = page.locator('.bib-item').first();
 await expect(item.locator('.bib-nome')).toHaveText('Supino com halteres');
 await expect(item.locator('.bib-grupo')).toHaveText('Peito');
});

test('Treino: detalhe sem tabela editável, meta em texto e sem "por lado repetições"', async ({ page }) => {
 await seed(page); await page.goto('#treino/UA');
 await expect(page.locator('table')).toHaveCount(0);
 await expect(page.locator('.td-presc').first()).toHaveText(/^4 × 5 a 8/);
 await expect(page.getByText(/por lado repetições|\ds repetições/)).toHaveCount(0);
 await expect(page.locator('.td-chips')).toContainText('semana 1 de 12');
});

test('Treino: com treino parcial hoje o detalhe oferece Continuar treino', async ({ page }) => {
 await seed(page, { days: { [today()]: { workout: { sessionId: 'UA', startedAt: 1, status: 'partial', sets: 1, volume: 240 }, log: { supino: [{ kg: '30', reps: '8', done: true }] } } } });
 await page.goto('#treino/UA');
 await expect(page.getByRole('link', { name: 'Continuar treino' })).toBeVisible();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveCount(0);
});

const AVISO = 'Calorias, cargas e metas são estimativas e não substituem nutricionista, médico ou educador físico.';

for (const scheme of ['light', 'dark'] as const) {
 test(`Treino: estados ativos e selecionados têm contraste AA (${scheme})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme });
  await seed(page);
  await page.waitForTimeout(300); // fim de qualquer transição de cor
  const alvos: Locator[] = [page.getByRole('button', { name: 'Meu plano', exact: true })];
  let ativos = 0;
  const conferir = async (a: Locator, nome: string) => {
   if (await a.getAttribute('aria-pressed') !== 'true') return;
   ativos++;
   const { color, bg } = await paint(a);
   expect(ratio(color, bg), `${nome} ativo`).toBeGreaterThanOrEqual(4.5);
  };
  for (const a of alvos) await conferir(a, 'Meu plano');
  await biblioteca(page);
  await page.waitForTimeout(300);
  await conferir(page.getByRole('button', { name: 'Biblioteca', exact: true }), 'Biblioteca');
  await conferir(page.getByRole('button', { name: 'Todos', exact: true }), 'Todos');
  await page.getByRole('button', { name: 'Peito', exact: true }).click();
  await page.waitForTimeout(300);
  await conferir(page.getByRole('button', { name: 'Peito', exact: true }), 'Peito');
  // Os não selecionados também precisam ser legíveis.
  const outro = page.getByRole('button', { name: 'Costas', exact: true });
  const o = await paint(outro);
  expect(ratio(o.color, o.bg), 'filtro não selecionado').toBeGreaterThanOrEqual(4.5);
  expect(ativos).toBe(4);
 });
}

test('Treino: aviso de saúde continua no Perfil e na Evolução (saiu da aba Treino na T1)', async ({ page }) => {
 await seed(page);
 await expect(page.getByText(AVISO, { exact: true })).toHaveCount(0);
 await page.goto('#perfil');
 await expect(page.getByText(AVISO, { exact: true })).toBeVisible();
 await page.goto('#evolucao');
 await expect(page.getByText(AVISO, { exact: true }).first()).toBeAttached();
});

test('Treino: treino sem exercícios mostra aviso e não deixa começar; execução explica', async ({ page }) => {
 await seed(page, { empty: true });
 await page.goto('#treino/VAZIO');
 await expect(page.getByText('Este treino ainda não tem exercícios.')).toBeVisible();
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveAttribute('aria-disabled', 'true');
 expect(await noHScroll(page)).toBe(true);
 await page.goto(`#treino/VAZIO/executar?dia=${today()}`);
 await expect(page.getByText('Este treino não tem exercícios.')).toBeVisible();
 await expect(page.getByRole('link', { name: 'Editar treino' })).toBeVisible();
});

test('Treino: busca sem resultado mostra a lista vazia e apagar a busca traz tudo de volta', async ({ page }) => {
 await seed(page); await biblioteca(page);
 const items = page.locator('.bib-item');
 const total = await items.count();
 await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('zzzzqq');
 await expect(page.getByText('Nenhum exercício encontrado.')).toBeVisible();
 await expect(items).toHaveCount(0);
 await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('');
 await expect(items).toHaveCount(total);
});

test('Treino: Remover do treino (no Editar): Cancelar não muda nada; Salvar remove e mantém o Desfazer', async ({ page }) => {
 await seed(page); await page.goto('#treino/UA/editar');
 const supino = page.getByRole('button', { name: 'Supino com halteres: mais opções' });
 await supino.click();
 await page.getByRole('dialog', { name: 'Supino com halteres' }).getByRole('button', { name: 'Remover', exact: true }).click();
 await expect(supino).toHaveCount(0);
 await page.getByRole('link', { name: 'Cancelar', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UA$/);
 const nomes = page.locator('.td-nome');
 await expect(nomes.first()).toHaveText('Supino com halteres');
 await page.getByRole('link', { name: 'Editar', exact: true }).click();
 await page.getByRole('button', { name: 'Supino com halteres: mais opções' }).click();
 await page.getByRole('dialog', { name: 'Supino com halteres' }).getByRole('button', { name: 'Remover', exact: true }).click();
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/UA$/);
 await expect(nomes.filter({ hasText: /^Supino com halteres$/ })).toHaveCount(0);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(nomes.first()).toHaveText('Supino com halteres');
});

test('Treino: concluído hoje, o detalhe oferece Refazer hoje e o resultado continua abrindo', async ({ page }) => {
 await seed(page, { days: { [today()]: { workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 3, volume: 690 }, acts: { gym: true }, log: { supino: [{ kg: '30', reps: '8', done: true }] } } } });
 await page.goto('#treino/UA');
 await expect(page.getByRole('link', { name: 'Começar treino' })).toHaveCount(0);
 await expect(page.getByRole('link', { name: 'Refazer hoje' })).toHaveAttribute('href', new RegExp(`#treino/UA/executar\\?dia=${today()}`));
 await expect(page.locator('.td-chips')).toContainText(/semana \d+ de 12/);
 await page.goto(`#treino/UA/concluido?dia=${today()}`);
 await expect(page.getByRole('heading', { name: 'Treino concluído!' })).toBeVisible();
});

test('Treino: dois treinos no mesmo dia, um não apaga o outro (cartões, detalhe, resultado)', async ({ page }) => {
 const hoje = today();
 await seed(page, { days: { [hoje]: {
  log: { supino: [{ kg: '30', reps: '8', done: true }] },
  workouts: { UA: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 240 }, UB: { sessionId: 'UB', startedAt: 3, finishedAt: 4, status: 'done', sets: 2, volume: 100 } },
  workout: { sessionId: 'UB', startedAt: 3, finishedAt: 4, status: 'done', sets: 2, volume: 100 },
 } } });
 for (const id of ['UA', 'UB']) {
  await page.goto(`#treino/${id}`);
  await expect(page.getByRole('link', { name: 'Refazer hoje' })).toBeVisible();
  await page.goto(`#treino/${id}/concluido?dia=${hoje}`);
  await expect(page.getByRole('heading', { name: 'Treino concluído!' })).toBeVisible();
 }
 await page.goto('#treino');
 for (const n of ['Upper A', 'Upper B']) await expect(cartao(page, n)).not.toContainText('ainda não feito');
});

test('Treino: menu ⋮ do cartão usa teclado (o foco entra no menu, Tab percorre, Escape devolve o foco)', async ({ page }) => {
 // O menu novo é uma folha de botões (r2/04), não um role=menu: Home/End e setas viraram Tab e Shift+Tab.
 await seed(page);
 const botao = page.getByRole('button', { name: 'Mais opções de Upper A' });
 await botao.focus(); await page.keyboard.press('Enter');
 const menu = page.getByRole('dialog', { name: 'Upper A' });
 await expect(menu.getByRole('button', { name: 'Editar', exact: true })).toBeFocused();
 await page.keyboard.press('Tab');
 await expect(menu.getByRole('button', { name: 'Duplicar', exact: true })).toBeFocused();
 await page.keyboard.press('Shift+Tab');
 await expect(menu.getByRole('button', { name: 'Editar', exact: true })).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(botao).toBeFocused();
});
