import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirImportacao } from './support/importacao';

// Dados inteiramente sintéticos; não representam backup real do usuário.
// T4 do redesenho v2: reescrito para as telas novas da Dieta (html/r3), com as mesmas verificações de antes.
// O que mudou em cada teste está em docs/handoffs/v2/RELATORIO-T4.md ("Testes antigos").
const json = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const monday = (day: string) => { const [y, m, d] = day.split('-').map(Number); return iso(new Date(y, m - 1, d - ((new Date(y, m - 1, d).getDay() + 6) % 7))); };

function backup(profile?: Record<string, unknown>, days: Record<string, unknown> = {}) {
 const plan = json('plan.json');
 const state = {
  v: 3, revision: 0,
  catalog: { plan: plan.plan, diet: json('diet.json'), recipes: json('recipes.json'), revision: 0 },
  settings: { start: monday(today()), sched: plan.sched, theme: 'auto', ...(profile ? { profile } : {}) },
  history: { days, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null },
 };
 return { v: 3, app: 'treino12', exportedAt: Date.now(), state };
}
async function seed(page: Page, profile?: Record<string, unknown>, days?: Record<string, unknown>) {
 await page.goto('#perfil'); await page.waitForLoadState('networkidle');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup(profile, days))) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
 await page.goto('#dieta');
 await expect(page.getByRole('heading', { name: 'Dieta', level: 1 })).toBeVisible();
}
const noHScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/** Anel de calorias da Dieta do dia: "495 de 2.450 calorias". */
const ring = (page: Page) => page.getByRole('img', { name: / calorias$/ });
const consumido = async (page: Page) => Number((await ring(page).getAttribute('aria-label'))!.split(' de ')[0]!.replace(/\./g, ''));
const meta = async (page: Page) => Number((await ring(page).getAttribute('aria-label'))!.split(' de ')[1]!.replace(/\D/g, ''));
const expectKcal = async (page: Page, n: number) => expect.poll(() => consumido(page)).toBe(n);
const opcao = (page: Page, n: number) => page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio').nth(n);
const status = (page: Page, texto: string) => page.getByRole('status').filter({ hasText: texto });
/** Registra a opção n da refeição pela tela da refeição ("Comi esta opção" volta para a Dieta do dia). */
async function consume(page: Page, meal: string, n: number) {
 await page.goto(`#dieta/${meal}`);
 await opcao(page, n).click();
 await page.getByRole('button', { name: 'Comi esta opção' }).click();
 await expect(page).toHaveURL(/#dieta$/);
}
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return iso(d); };
const salvo = (page: Page) => page.evaluate(async () => { const name = (await indexedDB.databases()).find(d => d.name?.startsWith('treino12:'))!.name!; return new Promise<string>(resolve => { const req = indexedDB.open(name); req.onsuccess = () => { const db = req.result; const get = db.transaction('state').objectStore('state').get('active'); get.onsuccess = () => { db.close(); resolve(JSON.stringify(get.result ?? {})); }; }; }); });

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async ({ page, context }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 const monitor = (p: Page) => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
 monitor(page); context.on('page', monitor);
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem exceções nem erros de console').toEqual([]); });

test('Dieta: tela inicial usa a meta do tipo de dia, avisa e cabe em 360 px', async ({ page }) => {
 await seed(page);
 // T4: a meta do dia fica no anel ("0 de N calorias"); as 5 refeições na lista, todas por registrar.
 const goal = await meta(page);
 expect(goal).toBeGreaterThan(0);
 await expect(ring(page)).toHaveAttribute('aria-label', `0 de ${new Intl.NumberFormat('pt-BR').format(goal)} calorias`);
 const lista = page.getByRole('list', { name: 'Refeições' });
 await expect(lista.getByRole('listitem')).toHaveCount(5);
 await expect(lista.getByRole('button', { name: /^Registrar / })).toHaveCount(5);
 for (const n of ['Café da manhã', 'Almoço', 'Lanche', 'Pós-treino', 'Jantar']) await expect(lista.getByText(new RegExp(`^${n} · `))).toBeVisible();
 await expect(page.getByText('Calorias e proteínas são estimativas', { exact: false })).toBeVisible();
 await expect(page.getByText('próxima fase', { exact: false })).toHaveCount(0);
 expect(goal).not.toBe(2000);
 expect(await noHScroll(page)).toBe(true);
});

test('Dieta: marcar refeição atualiza anel e totais na hora; trocar opção atualiza de novo', async ({ page }) => {
 await seed(page);
 await consume(page, 'cafe', 0);
 await expectKcal(page, 495);
 await expect(page.getByRole('img', { name: 'Café da manhã: registrada' })).toBeVisible();
 await page.goto('#dieta/cafe');
 await opcao(page, 1).click();
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await expectKcal(page, 501);
 await page.goto('#dieta/cafe');
 await page.getByRole('button', { name: 'Desmarcar' }).click();
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await expect(page.getByRole('button', { name: 'Registrar café da manhã' })).toBeVisible();
 await expectKcal(page, 0);
 expect(await noHScroll(page)).toBe(true);
});

test('Dieta: check da lista sem opção mostra os pratos; com opção marca direto', async ({ page }) => {
 await seed(page);
 await page.getByRole('button', { name: 'Registrar almoço' }).click();
 await page.getByRole('dialog').getByRole('link', { name: 'Ver as porções' }).click();
 await expect(page).toHaveURL(/#dieta\/almoco/);
 await opcao(page, 0).click();
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await page.getByRole('button', { name: 'Registrar almoço' }).click();
 await expectKcal(page, 759);
});

test('Dieta: água por toque persiste após recarregar; a creatina já marcada continua salva', async ({ page }) => {
 // A creatina saiu da tela (T4, "Funções sem lugar"); o registro dela não se perde.
 await seed(page, undefined, { [today()]: { diet: { pick: {}, eaten: {}, skip: {}, water: 0, crea: true } } });
 const agua = page.getByRole('region', { name: 'Água' });
 for (let i = 0; i < 3; i++) await agua.getByRole('button', { name: '+ 500 ml' }).click();
 await expect(agua).toContainText(/^1,5 de [\d,]+ L/);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(agua).toContainText(/^1 de [\d,]+ L/);
 // Espera a gravação concluir no IndexedDB (sem sleep) antes de recarregar.
 await expect.poll(() => salvo(page)).toContain('"water":2');
 expect(await salvo(page)).toContain('"crea":true');
 await page.reload();
 await expect(page.getByRole('region', { name: 'Água' })).toContainText(/^1 de [\d,]+ L/);
 expect(await salvo(page)).toContain('"crea":true');
});

test('Dieta: editar opção vale para todos os dias e não altera dia já registrado', async ({ page }) => {
 await seed(page);
 await consume(page, 'cafe', 0);
 await page.goto('#dieta/cafe');
 await page.getByRole('link', { name: 'Gerenciar opções' }).click();
 await expect(page.getByRole('heading', { name: 'Editar opção', level: 1 })).toBeVisible();
 await page.getByLabel('Nome', { exact: true }).fill('Café editado');
 await page.getByLabel('Calorias (kcal)').fill('100,5');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByRole('radio', { name: /Café editado/ })).toBeVisible();
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await expectKcal(page, 495);
 await expect(page.getByRole('list', { name: 'Refeições' })).toContainText('Ovos, pão e leite');
 await page.goto(`#dieta/cafe?dia=${tomorrow()}`);
 await expect(page.getByRole('radio', { name: /Café editado/ })).toBeVisible();
 await expect(page.getByRole('radio', { name: /Café editado/ })).toContainText('101 kcal');
});

test('Dieta: editar opção valida, preserva a entrada e aceita vírgula; Duplicar acrescenta a opção', async ({ page }) => {
 // "Adicionar nova opção" saiu (T4, "Funções sem lugar"): a opção nova nasce de Duplicar e é editada na mesma folha.
 await seed(page);
 await page.goto('#dieta/jantar/gerenciar?opcao=A');
 await page.getByLabel('Nome', { exact: true }).fill('Sopa de legumes');
 await page.getByLabel('Itens, um por linha').fill('');
 await page.getByLabel('Calorias (kcal)').fill('abc');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page.getByText('Informe pelo menos um item', { exact: false })).toBeVisible();
 await expect(page.getByText('use só números', { exact: false })).toBeVisible();
 await expect(page.getByLabel('Nome', { exact: true })).toHaveValue('Sopa de legumes');
 await page.getByLabel('Itens, um por linha').fill('Legumes 300 g\nFrango 100 g');
 await page.getByLabel('Calorias (kcal)').fill('320,5');
 await page.getByLabel('Proteína (g)').fill('28,5');
 await page.getByLabel('Carboidrato (g)').fill('30');
 await page.getByLabel('Gordura (g)').fill('8');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(page).toHaveURL(/#dieta\/jantar$/);
 await page.goto('#dieta/jantar/gerenciar?opcao=A');
 await page.getByRole('button', { name: 'Duplicar' }).click();
 await page.goto('#dieta/jantar');
 const radios = page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio');
 await expect(radios).toHaveCount(4);
 await expect(radios.nth(0)).toContainText('Sopa de legumes');
 await expect(radios.nth(1)).toContainText('Sopa de legumes (cópia)');
 expect(await noHScroll(page)).toBe(true);
});

test('Dieta: excluir pede confirmação e Desfazer restaura a opção', async ({ page }) => {
 await seed(page);
 const radios = page.getByRole('radiogroup', { name: 'Escolha uma opção' }).getByRole('radio');
 await page.goto('#dieta/lanche');
 await expect(radios).toHaveCount(3);
 await page.goto('#dieta/lanche/gerenciar?opcao=B');
 await page.getByRole('button', { name: 'Excluir', exact: true }).click();
 const dialog = page.getByRole('dialog', { name: /^Excluir / });
 await expect(dialog).toContainText('Excluir Sanduíche de peru e queijo?');
 await expect(dialog.getByRole('button', { name: 'Excluir opção' })).toBeVisible();
 await dialog.getByRole('button', { name: 'Excluir opção' }).click();
 await expect(page).toHaveURL(/#dieta\/lanche$/);
 await expect(radios).toHaveCount(2);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(radios).toHaveCount(3);
 await expect(radios.nth(1)).toContainText('Sanduíche de peru e queijo');
});

test('Dieta: as receitas continuam guardadas com ingredientes e passos', async ({ page }) => {
 // "Ver receita" saiu da tela (T4, "Funções sem lugar"); as receitas ficam no aparelho e no backup.
 await seed(page);
 await page.goto('#dieta/lanche');
 await expect(page.getByRole('heading', { name: 'Lanche', level: 1 })).toBeVisible();
 const receitas = JSON.parse(await salvo(page)).catalog.recipes as { n: string; ing: string[]; pas: string[] }[];
 expect(receitas.length).toBeGreaterThan(0);
 const panqueca = receitas.find(r => r.n === 'Panqueca de banana e aveia')!;
 expect(panqueca.ing.length).toBeGreaterThan(0);
 expect(panqueca.pas.length).toBeGreaterThan(0);
});

test('Dieta: tema escuro sem rolagem horizontal nas cinco telas', async ({ page }) => {
 await page.emulateMedia({ colorScheme: 'dark' });
 await seed(page);
 for (const h of ['#dieta', '#dieta/almoco', '#dieta/almoco/gerenciar', '#dieta/metas', '#dieta/fim-do-dia']) { await page.goto(h); await expect(page.locator('main h1')).toBeVisible(); expect(await noHScroll(page)).toBe(true); }
});

test('Dieta: Registrar marca direto com aviso e Desfazer; Desmarcar também avisa; sem opção mostra os pratos', async ({ page }) => {
 await seed(page);
 await page.getByRole('button', { name: 'Registrar café da manhã' }).click();
 await page.getByRole('dialog').getByRole('link', { name: 'Ver as porções' }).click();
 await expect(page).toHaveURL(/#dieta\/cafe$/);
 await opcao(page, 0).click();
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await page.getByRole('button', { name: 'Registrar café da manhã' }).click();
 await expect(status(page, 'Café da manhã: registrado')).toBeVisible();
 await expectKcal(page, 495);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expectKcal(page, 0);
 await page.getByRole('button', { name: 'Registrar café da manhã' }).click();
 await expectKcal(page, 495);
 await page.goto('#dieta/cafe');
 await page.getByRole('button', { name: 'Desmarcar' }).click();
 await expect(status(page, 'Café da manhã: registro desfeito')).toBeVisible();
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await expectKcal(page, 0);
});

test('Dieta: salvar, duplicar e excluir opção mostram confirmação em região de status', async ({ page }) => {
 await seed(page);
 await page.goto('#dieta/jantar/gerenciar?opcao=A');
 await page.getByRole('button', { name: 'Duplicar' }).click();
 await expect(status(page, 'Opção duplicada')).toBeVisible();
 await page.getByLabel('Nome', { exact: true }).fill('Jantar novo');
 await page.getByRole('button', { name: 'Salvar', exact: true }).click();
 await expect(status(page, 'Opção salva')).toBeVisible();
 await page.goto('#dieta/jantar/gerenciar?opcao=B');
 await page.getByRole('button', { name: 'Excluir', exact: true }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Excluir opção' }).click();
 await expect(status(page, 'Opção excluída')).toBeVisible();
});

test('Dieta: textos destrutivos legíveis (contraste AA) nos dois temas', async ({ page }) => {
 for (const scheme of ['light', 'dark'] as const) {
  await page.emulateMedia({ colorScheme: scheme });
  await seed(page);
  await page.goto('#dieta/lanche/gerenciar?opcao=B');
  const lum = (c: string) => { const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = async (loc: ReturnType<Page['locator']>) => loc.evaluate(el => {
   let bg = ''; let n: Element | null = el;
   while (n) { const c = getComputedStyle(n).backgroundColor; if (c && !/rgba\(.*, 0\)|transparent/.test(c)) { bg = c; break; } n = n.parentElement; }
   return { fg: getComputedStyle(el).color, bg };
  });
  const item = page.getByRole('button', { name: 'Excluir', exact: true });
  const a = await ratio(item); const l1 = lum(a.fg), l2 = lum(a.bg);
  expect((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), scheme + ' botão').toBeGreaterThanOrEqual(4.5);
  await item.click();
  const btn = page.getByRole('dialog').getByRole('button', { name: 'Excluir opção' });
  const b = await ratio(btn); const m1 = lum(b.fg), m2 = lum(b.bg);
  expect((Math.max(m1, m2) + 0.05) / (Math.min(m1, m2) + 0.05), scheme + ' confirmar').toBeGreaterThanOrEqual(4.5);
 }
});

test('Dieta: meta de proteína acompanha o peso do perfil (80 kg → 192 g; sem perfil → 185 g)', async ({ page }) => {
 await seed(page);
 const resumo = page.getByRole('region', { name: 'Resumo do dia' });
 await expect(resumo).toContainText('0 g / 185 g');
 await seed(page, { name: 'Perfil sintético', goal: 'recomposicao', weightKg: 80 });
 await expect(resumo).toContainText('0 g / 192 g');
});

test('Dieta: dia futuro não quebra a tela', async ({ page }) => {
 await seed(page);
 await page.goto(`#dieta?dia=${tomorrow()}`);
 await expect(page.getByRole('list', { name: 'Refeições' })).toBeVisible();
 expect(await noHScroll(page)).toBe(true);
});

test('Dieta: trocar opção de refeição já consumida avisa e Desfazer restaura a cópia consumida', async ({ page }) => {
 await seed(page);
 await consume(page, 'almoco', 0);
 await page.goto('#dieta/almoco');
 await opcao(page, 1).click();
 await expect(status(page, 'Opção trocada: Macarrão com carne moída')).toHaveCount(1);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(opcao(page, 0)).toHaveAttribute('aria-checked', 'true');
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await expect(page.getByRole('list', { name: 'Refeições' })).toContainText('Arroz, feijão e frango');
 await expectKcal(page, 759);
});

test('Dieta: Desmarcar consumo tem Desfazer e a barra fixa não cobre a lista', async ({ page }) => {
 await seed(page);
 await consume(page, 'cafe', 0);
 await page.goto('#dieta/cafe');
 // A barra fixa (Registrado neste dia + Desmarcar) fica abaixo do último conteúdo quando se rola até o fim.
 await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
 const barra = (await page.locator('.v2-rodape').boundingBox())!;
 const ultimo = (await page.locator('main .dv2-op').last().boundingBox())!;
 expect(ultimo.y + ultimo.height).toBeLessThanOrEqual(barra.y + 1);
 await page.getByRole('button', { name: 'Desmarcar' }).click();
 await expect(page.getByRole('button', { name: 'Comi esta opção' })).toBeVisible();
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(page.getByText('Registrado neste dia')).toBeVisible();
});

test('Dieta: opções e folha de edição usam teclado (Enter escolhe, Escape fecha)', async ({ page }) => {
 // O menu "Mais ações" saiu (T4): a escolha é um grupo de opções e "Gerenciar opções" abre a folha de edição.
 await seed(page);
 await page.goto('#dieta/lanche');
 await opcao(page, 1).focus(); await page.keyboard.press('Enter');
 await expect(opcao(page, 1)).toHaveAttribute('aria-checked', 'true');
 await expect(opcao(page, 1)).toBeFocused();
 await page.getByRole('link', { name: 'Gerenciar opções' }).focus(); await page.keyboard.press('Enter');
 await expect(page.getByRole('heading', { name: 'Editar opção', level: 1 })).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(page).toHaveURL(/#dieta\/lanche$/);
 await expect(page.getByRole('heading', { name: 'Lanche', level: 1 })).toBeFocused();
});

test('Dieta: a linha do dia e o resumo não quebram em 1280 px', async ({ page }) => {
 await page.setViewportSize({ width: 1280, height: 800 });
 await seed(page);
 const h = await page.getByRole('group', { name: 'Dia da dieta' }).evaluate(el => el.getBoundingClientRect().height);
 expect(h).toBeLessThan(50);
 const anel = (await ring(page).boundingBox())!, resumo = (await page.getByRole('region', { name: 'Resumo do dia' }).boundingBox())!;
 expect(anel.y + anel.height).toBeLessThanOrEqual(resumo.y + resumo.height);
});
