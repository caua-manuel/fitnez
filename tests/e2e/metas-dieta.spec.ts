import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Dados inteiramente sintéticos; não representam backup real do usuário.
// T4 do redesenho v2: as metas passaram da folha "Suas metas diárias" para a tela Metas de dieta (html/r3/04,
// rota #dieta/metas), com "−  valor  +". Cada teste foi reescrito com a mesma verificação; o que mudou está em
// docs/handoffs/v2/RELATORIO-T4.md ("Testes antigos").
const json = (f: string) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monday = (day: string) => { const [y, m, d] = day.split('-').map(Number); return iso(new Date(y, m - 1, d - ((new Date(y, m - 1, d).getDay() + 6) % 7))); };

const DAYS = ['perna', 'academia', 'jiujitsu', 'volei', 'descanso'] as const;
const targets = (over: { kcal?: number; carbs?: number; waterL?: number; proteinG?: number | null } = {}) => ({
 days: Object.fromEntries(DAYS.map(d => [d, { kcal: over.kcal ?? 2300, carbs: over.carbs ?? 280 }])),
 proteinG: over.proteinG ?? null, fatG: 55, waterL: over.waterL ?? 3,
});

function backup(today: string, extra: Record<string, unknown> = {}) {
 const plan = json('plan.json');
 const state = {
  v: 3, revision: 0,
  catalog: { plan: plan.plan, diet: json('diet.json'), recipes: json('recipes.json'), revision: 0 },
  settings: { start: monday(today), sched: plan.sched, theme: 'auto', ...extra },
  history: { days: {}, measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null },
 };
 return { v: 3, app: 'treino12', exportedAt: Date.now(), state };
}
async function seed(page: Page, today: string, extra: Record<string, unknown> = {}) {
 await page.goto('#perfil'); await page.waitForLoadState('networkidle');
 await expect(page.getByText('Salvo neste aparelho', { exact: true })).toBeVisible();
 await page.getByRole('button', { name: /Backup e restauração/ }).click();
 await page.locator('#backup-file').setInputFiles({ name: 'fixture-SINTETICO.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup(today, extra))) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText('Backup importado.', { exact: false })).toBeVisible();
 await page.goto('#dieta');
 await expect(page.getByRole('heading', { name: 'Dieta', level: 1 })).toBeVisible();
}

/** O "selo" de meta de exemplo agora é o ponto no link Metas da Dieta. */
const linkMetas = (page: Page) => page.getByRole('link', { name: /^Metas/ });
const comSelo = (page: Page) => expect(linkMetas(page)).toHaveAccessibleName('Metas (meta de exemplo)');
const semSelo = (page: Page) => expect(linkMetas(page)).toHaveAccessibleName('Metas');
/** A meta do dia é lida no anel da Dieta ("0 de 2.300 calorias"). */
const metaDiaria = (page: Page) => page.getByRole('img', { name: / calorias$/ });
const metaKcal = async (page: Page) => Number((await metaDiaria(page).getAttribute('aria-label'))!.split(' de ')[1]!.replace(/\D/g, ''));
const agua = (page: Page) => page.getByRole('region', { name: 'Água' });
const kcal = (page: Page) => page.getByRole('region', { name: 'Calorias por dia' });
const macros = (page: Page) => page.getByRole('region', { name: 'Macros e água' });
const grupo = (page: Page, nome: 'Dia de treino' | 'Dia de descanso') => page.getByRole('group', { name: 'Tipo de dia' }).getByRole('button', { name: nome });
const valor = (page: Page, nome: string) => macros(page).getByRole('button', { name: `Diminuir ${nome}` }).locator('xpath=following-sibling::*[1]');
async function openMetas(page: Page) {
 await linkMetas(page).click();
 await expect(page).toHaveURL(/#dieta\/metas$/);
 await expect(page.getByRole('heading', { name: 'Metas de dieta', level: 1 })).toBeAttached();
}
async function salvar(page: Page) {
 await page.getByRole('button', { name: 'Salvar metas' }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await expect(page.getByText('Metas salvas').first()).toBeVisible();
}
const metasGravadas = (page: Page) => page.evaluate(async () => {
 const dbs = await indexedDB.databases(); const name = dbs.find(d => d.name?.startsWith('treino12:'))?.name; if (!name) return null;
 return new Promise<unknown>(resolve => { const req = indexedDB.open(name); req.onerror = () => resolve(null); req.onsuccess = () => { const db = req.result; const get = db.transaction('state').objectStore('state').get('active'); get.onsuccess = () => { db.close(); resolve((get.result as any)?.settings?.dietTargets ?? null); }; get.onerror = () => { db.close(); resolve(null); }; }; });
});

test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page, context }) => {
 const errors: string[] = []; (page as any).__errors = errors;
 const monitor = (p: Page) => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
 monitor(page); context.on('page', monitor);
});
test.afterEach(async ({ page }) => { expect((page as any).__errors, 'Sem exceções nem erros de console').toEqual([]); });

test('Metas: quem já usa o app vê a meta de exemplo e "Salvar metas" remove o selo', async ({ page }) => {
 await seed(page, iso(new Date()));
 await comSelo(page);
 await openMetas(page);
 await expect(page.getByText('Estes são valores de exemplo do plano. Ajuste para o seu caso: ao salvar, eles passam a ser as suas metas.')).toBeVisible();
 await expect(page.getByText('Metas de exemplo, para ajustar ao seu perfil.')).toHaveCount(0);
 await salvar(page);
 await semSelo(page);
 // Só recarrega depois de a meta estar gravada no IndexedDB: recarregar logo após o clique perde a gravação assíncrona (causa da falha intermitente do CI).
 await expect.poll(() => metasGravadas(page).then(Boolean), { message: 'meta gravada no IndexedDB antes do reload' }).toBe(true);
 await page.reload();
 await expect(page.getByRole('heading', { name: 'Dieta', level: 1 })).toBeVisible();
 await semSelo(page);
});

test('Metas: ajustar muda os números da Dieta e da água', async ({ page }) => {
 await seed(page, iso(new Date()));
 const antes = await metaKcal(page);
 await openMetas(page);
 // +100 kcal nos dois grupos: a meta de hoje sobe 100, seja hoje treino ou descanso.
 for (const g of ['Dia de treino', 'Dia de descanso'] as const) {
  await grupo(page, g).click();
  await kcal(page).getByRole('button', { name: 'Aumentar calorias' }).click();
  await kcal(page).getByRole('button', { name: 'Aumentar calorias' }).click();
 }
 await expect(valor(page, 'Proteína')).toHaveText('185 g');
 await macros(page).getByRole('button', { name: 'Aumentar Proteína' }).click();
 await expect(valor(page, 'Proteína')).toHaveText('190 g');
 await macros(page).getByRole('button', { name: 'Aumentar Água' }).click();
 await expect(valor(page, 'Água')).toHaveText('3,5 L');
 await salvar(page);
 await semSelo(page);
 await expect.poll(() => metaKcal(page)).toBe(antes + 100);
 await expect(page.getByRole('region', { name: 'Resumo do dia' })).toContainText('0 g / 190 g');
 await expect(agua(page)).toContainText(/de 3,5 L/);
 // Perfil: resumo das metas
 await page.goto('#perfil');
 await expect(page.getByRole('link', { name: /^Metas de dieta/ })).toContainText('Metas personalizadas');
});

test('Metas: valor fora do limite não pode ser escolhido nem salvo', async ({ page }) => {
 // Com "−  +" não há como digitar 999 kcal: o botão para no limite (gordura: 20 g; calorias: 1.000 a 6.000).
 await seed(page, iso(new Date()));
 await openMetas(page);
 const menos = macros(page).getByRole('button', { name: 'Diminuir Gordura' });
 while (await menos.isEnabled()) await menos.click();
 await expect(valor(page, 'Gordura')).toHaveText('20 g');
 await expect(menos).toBeDisabled();
 await expect(page.getByText('Gordura abaixo de 30 g por dia', { exact: false })).toBeVisible();
 await salvar(page);
 await expect.poll(async () => ((await metasGravadas(page)) as any)?.versions?.at(-1)?.targets?.fatG).toBe(20);
});

test('Metas: água só de 0,5 em 0,5 L, até o limite', async ({ page }) => {
 await seed(page, iso(new Date()));
 await openMetas(page);
 const mais = macros(page).getByRole('button', { name: 'Aumentar Água' });
 const vistos: string[] = [];
 while (await mais.isEnabled()) { await mais.click(); vistos.push((await valor(page, 'Água').textContent())!); }
 expect(vistos).toEqual(['3,5 L', '4 L', '4,5 L', '5 L', '5,5 L', '6 L']);
 await macros(page).getByRole('button', { name: 'Diminuir Água' }).click();
 await expect(valor(page, 'Água')).toHaveText('5,5 L');
});

test('Metas: macros incoerentes só avisam e deixam salvar', async ({ page }) => {
 await seed(page, iso(new Date()));
 await openMetas(page);
 for (let i = 0; i < 10; i++) await kcal(page).getByRole('button', { name: 'Diminuir calorias' }).click();
 await expect(page.getByText(/^Proteína, carboidrato e gordura somam cerca de [\d.]+ kcal, diferente das calorias informadas \([\d.]+ kcal\)\. Você pode salvar assim\.$/)).toBeVisible();
 await salvar(page);
});

test('Metas: o carboidrato mostra as calorias e a parte do dia; sair sem salvar não grava', async ({ page }) => {
 // "Completar o carboidrato" saiu (T4, "Funções sem lugar"); a linha mostra quanto o carboidrato pesa no dia.
 await seed(page, iso(new Date()));
 await openMetas(page);
 const linha = macros(page).getByText(/^[\d.]+ kcal · \d+%$/).nth(1);
 const antes = Number((await linha.textContent())!.split(' kcal')[0]!.replace(/\./g, ''));
 await macros(page).getByRole('button', { name: 'Aumentar Carboidrato' }).click();
 await expect.poll(async () => Number((await linha.textContent())!.split(' kcal')[0]!.replace(/\./g, ''))).toBe(antes + 20);
 await page.getByRole('link', { name: 'Voltar para a Dieta' }).click();
 await expect(page).toHaveURL(/#dieta$/);
 await comSelo(page);
 expect(await metasGravadas(page)).toBeNull();
});

test('Metas: Desfazer depois de salvar volta à versão anterior', async ({ page }) => {
 // "Restaurar padrão" saiu (T4, "Funções sem lugar"); o Desfazer do aviso "Metas salvas" volta as metas de antes.
 await seed(page, iso(new Date()), { dietTargets: { schema: 1, versions: [{ from: '2026-01-05', targets: targets({ kcal: 2300, waterL: 4 }) }] } });
 await semSelo(page);
 await expect(metaDiaria(page)).toHaveAccessibleName(/de 2\.300 calorias/);
 await openMetas(page);
 for (const g of ['Dia de treino', 'Dia de descanso'] as const) {
  await grupo(page, g).click();
  await kcal(page).getByRole('button', { name: 'Aumentar calorias' }).click();
 }
 await salvar(page);
 await expect(metaDiaria(page)).toHaveAccessibleName(/de 2\.350 calorias/);
 await page.getByRole('button', { name: 'Desfazer' }).click();
 await expect(metaDiaria(page)).toHaveAccessibleName(/de 2\.300 calorias/);
 await semSelo(page);
});

test('Metas: a meta de um dia passado preserva a versão do momento', async ({ page }) => {
 await page.clock.setFixedTime(new Date(2026, 10, 16, 12, 0, 0)); // segunda-feira, 16/11/2026
 await seed(page, '2026-11-16', { dietTargets: { schema: 1, versions: [{ from: '2026-11-13', targets: targets({ waterL: 4 }) }] } });
 await expect(agua(page)).toContainText(/ de 4 L/);
 await openMetas(page);
 await macros(page).getByRole('button', { name: 'Diminuir Água' }).click();
 await salvar(page);
 await expect(agua(page)).toContainText(/ de 3,5 L/);
 await page.goto('#dieta?dia=2026-11-15'); // véspera: ainda vale a versão de 13/11
 await expect(agua(page)).toContainText(/ de 4 L/);
 await page.goto('#dieta?dia=2026-11-12'); // antes de qualquer versão: meta de exemplo
 await expect(agua(page)).toContainText(/ de 3 L/);
 await page.goto('#dieta');
 await expect(agua(page)).toContainText(/ de 3,5 L/);
});

test('Metas: Perfil abre a mesma tela e o texto de proteína acompanha a meta', async ({ page }) => {
 await seed(page, iso(new Date()), { profile: { name: '', goal: '', weightKg: 80 } });
 await page.goto('#perfil');
 const linha = page.getByRole('link', { name: /^Metas de dieta/ });
 await expect(linha).toContainText('Meta de exemplo');
 await expect(page.getByText('Meta de proteína: 192 g por dia, 2,4 g por kg')).toBeVisible();
 await linha.click();
 await expect(page).toHaveURL(/#dieta\/metas$/);
 await expect(valor(page, 'Proteína')).toHaveText('192 g');
 for (let i = 0; i < 6; i++) await macros(page).getByRole('button', { name: 'Diminuir Proteína' }).click();
 await expect(valor(page, 'Proteína')).toHaveText('162 g');
 await salvar(page);
 await page.goto('#perfil');
 await expect(page.getByText('Meta de proteína: 162 g por dia (definida por você)')).toBeVisible();
 await expect(linha).toContainText('Metas personalizadas');
});

test('Metas: a tela abre explicando o que é, com os valores de hoje e o aviso de saúde curto', async ({ page }) => {
 await seed(page, iso(new Date()), { profile: { name: '', goal: '', weightKg: 80 } });
 await openMetas(page);
 await expect(page.getByText('Estes são valores de exemplo do plano. Ajuste para o seu caso: ao salvar, eles passam a ser as suas metas.')).toBeVisible();
 await expect(grupo(page, 'Dia de treino')).toHaveAttribute('aria-pressed', 'true');
 await expect(grupo(page, 'Dia de descanso')).toHaveAttribute('aria-pressed', 'false');
 await expect(kcal(page)).toContainText(/\d\.\d{3}/);
 await expect(valor(page, 'Proteína')).toHaveText('192 g');
 await expect(valor(page, 'Gordura')).toHaveText('55 g');
 await expect(valor(page, 'Água')).toHaveText('3 L');
 await expect(macros(page)).toContainText('todos os dias');
 await expect(page.getByText('As mudanças valem a partir de hoje. Os dias anteriores não mudam.')).toBeVisible();
 // O aviso de saúde abre curto e expande por "Saiba mais".
 const saude = page.getByRole('region', { name: 'Aviso de saúde' });
 await expect(saude.locator('p').first()).toHaveText('Estas metas são estimativas e valores de exemplo. O app não substitui nutricionista ou médico. Antes de mudar muito a sua alimentação, converse com um profissional.');
 await expect(saude.getByText(/transtorno alimentar/)).toBeHidden();
 await saude.getByRole('button', { name: 'Saiba mais' }).click();
 await expect(saude.getByRole('button', { name: 'Mostrar menos' })).toHaveAttribute('aria-expanded', 'true');
 await expect(saude.getByText(/transtorno alimentar/)).toBeVisible();
 await expect(page.getByRole('link', { name: 'Voltar para a Dieta' })).toBeVisible();
 await expect(page.getByRole('button', { name: 'Salvar metas' })).toBeVisible();
});

test('Metas: o que muda no dia de descanso fica ao trocar de grupo e é salvo junto', async ({ page }) => {
 // Os blocos recolhidos por tipo de dia saíram (T4): os dois grupos ficam em "Dia de treino | Dia de descanso".
 await seed(page, iso(new Date()));
 await openMetas(page);
 await grupo(page, 'Dia de descanso').click();
 const carbo = valor(page, 'Carboidrato');
 const antes = Number((await carbo.textContent())!.replace(/\D/g, ''));
 await macros(page).getByRole('button', { name: 'Aumentar Carboidrato' }).click();
 await macros(page).getByRole('button', { name: 'Aumentar Carboidrato' }).click();
 await grupo(page, 'Dia de treino').click();
 await grupo(page, 'Dia de descanso').click();
 await expect(carbo).toHaveText(`${antes + 10} g`);
 await salvar(page);
 await expect.poll(async () => ((await metasGravadas(page)) as any)?.versions?.at(-1)?.targets?.days?.descanso?.carbs).toBe(antes + 10);
});
