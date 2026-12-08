import { expect, test, type Page } from '@playwright/test';
import type { StateV3 } from '../../src/application/repository';
import { abrirPerguntas, pa, responder, titulo } from './acoes-primeiro-acesso';

// "Eu mesmo monto" (ADR 018). Até a T2 estes testes abriam o assistente manual antigo (segurança, dados, nível, dias,
// nomes, exercícios, séries, ordem, revisão) e só rodavam com VITE_MANUAL_PLAN=1. A T1 trocou esse caminho pelas telas
// das Divisões (Criar → Montar → Biblioteca → Semana → Revisão → folha de segurança) e a T3 tirou o assistente manual
// do código (ADR 023). Cada teste confere o mesmo que antes nas telas novas e roda em qualquer build.
test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

const bv = (page: Page) => page.getByRole('dialog', { name: 'Oi! Eu sou o Frango.' });
const folha = (page: Page) => page.getByRole('dialog', { name: 'Alguma destas situações vale para você?' });
const nomesMontar = (page: Page) => page.locator('.mo-nome');

async function capture(page: Page, name: string, theme: string) {
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await page.screenshot({ path: `capturas/eu-mesmo-monto/${name}-${theme}.png` });
}

/** App vazio → Boas-vindas → "Eu mesmo monto" → Divisões prontas. */
async function begin(page: Page, theme?: string) {
 await page.goto('./');
 await expect(bv(page).getByRole('button', { name: /^Eu mesmo monto/ })).toBeVisible();
 if (theme) await capture(page, '00-entrada', theme);
 await bv(page).getByRole('button', { name: /^Eu mesmo monto/ }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
}

/** Divisões prontas → a divisão → Usar → Montar → Semana → Revisão. */
async function revisarDivisao(page: Page, nome: string) {
 await page.getByRole('radio', { name: new RegExp(`^${nome.replace(/[/]/g, '\\/')},`) }).click();
 await page.getByRole('button', { name: `Usar ${nome}`, exact: true }).click();
 await expect(page).toHaveURL(/#treino\/montar\/0$/);
 await page.goto('#treino/semana');
 await expect(page.getByRole('heading', { name: 'Quando você treina?' })).toBeVisible();
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/revisar$/);
}

/** Divisões → "Criar minha divisão", com os nomes pedidos (o Criar começa com 3 treinos). */
async function prepareDays(page: Page, dayNames: string[]) {
 await begin(page);
 // T5.6: sem plano, a lista do Treino fica atrás das Boas-vindas; o "Criar minha divisão" é o das Divisões prontas.
 await page.goto('#treino/divisoes');
 await page.getByRole('link', { name: /^Criar minha divisão/ }).click();
 await expect(page).toHaveURL(/#treino\/criar$/);
 await expect(page.getByRole('button', { name: /, toque para renomear$/ })).toHaveCount(3);
 const padrao = ['Treino A', 'Treino B', 'Treino C'];
 for (let i = padrao.length - 1; i >= dayNames.length; i--) await page.getByRole('button', { name: `Remover ${padrao[i]}`, exact: true }).click();
 for (const [i, name] of dayNames.entries()) await renomear(page, padrao[i]!, name);
 await page.getByRole('link', { name: `Continuar com ${dayNames.length} treinos`, exact: true }).click();
 await expect(page.getByRole('heading', { level: 1 })).toHaveText(dayNames[0]!);
}

async function renomear(page: Page, de: string, para: string) {
 await page.getByRole('button', { name: `${de}, toque para renomear`, exact: true }).click();
 await page.getByRole('dialog').getByLabel('Nome do treino').fill(para);
 await page.getByRole('button', { name: 'Salvar nome', exact: true }).click();
}

async function addExercises(page: Page, treino: string, names: string[], busca?: string) {
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await expect(page.getByRole('heading', { name: `Adicionar ao ${treino}`, exact: true })).toBeVisible();
 if (busca) await page.getByPlaceholder('Buscar exercício').fill(busca);
 for (const n of names) await page.getByRole('button', { name: n, exact: true }).click();
 await page.getByRole('button', { name: `Adicionar ${names.length}`, exact: true }).click();
}

for (const theme of ['light', 'dark'] as const) {
 test(`entrada, segurança e rascunho no tema ${theme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: theme });
  await begin(page, theme);
  const before = await savedState(page);
  // Rascunho: os nomes ficam guardados ao sair da tela e voltar (antes: Escape voltava um passo e o nome continuava).
  // T5.6: sem plano, a lista do Treino fica atrás das Boas-vindas; o "Criar minha divisão" é o das Divisões prontas.
  await page.goto('#treino/divisoes');
  await page.getByRole('link', { name: /^Criar minha divisão/ }).click();
  await renomear(page, 'Treino A', 'Meu treino A');
  await page.getByRole('link', { name: 'Continuar com 3 treinos', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Meu treino A');
  await page.goBack();
  await expect(page).toHaveURL(/#treino\/criar$/);
  await expect(page.getByRole('button', { name: 'Meu treino A, toque para renomear', exact: true })).toBeVisible();
  await capture(page, '06-nomes-e-tipos', theme);
  // Segurança: a mesma pergunta, agora na folha de "Salvar plano". Nada pré-marcado; salvar só depois de marcar.
  await page.goto('#treino/divisoes');
  await revisarDivisao(page, 'Upper / Lower');
  await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
  await expect(folha(page)).toBeVisible();
  for (const c of await folha(page).getByRole('checkbox').all()) await expect(c).not.toBeChecked();
  const salvar = folha(page).getByRole('button', { name: 'Salvar plano', exact: true });
  await expect(salvar).toBeDisabled();
  await folha(page).getByLabel('Nenhuma dessas', { exact: true }).check();
  await capture(page, '01-seguranca', theme);
  await salvar.click();
  await expect(page).toHaveURL(/#treino$/);
  // "Manter as metas atuais" era o padrão: o "Eu mesmo monto" não mexe nas metas da dieta.
  await expect.poll(async () => (await savedState(page)).catalog.plan.order.length).toBe(4);
  expect((await savedState(page)).settings.dietTargets).toEqual(before.settings.dietTargets);
 });

 test(`gestação e transtorno no tema ${theme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: theme });
  await begin(page);
  await revisarDivisao(page, 'Push / Pull / Legs');
  await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
  await folha(page).getByLabel('Estou grávida', { exact: true }).check();
  await expect(folha(page).getByRole('alert')).toContainText('Ainda não dá para montar seu plano');
  await expect(folha(page).getByText(/Na gravidez, o treino muda/)).toBeVisible();
  await expect(folha(page).getByRole('link')).toHaveCount(0);
  await expect(folha(page).getByRole('button', { name: 'Salvar plano', exact: true })).toBeDisabled();
  await capture(page, '03-orientacao', theme);
  await folha(page).getByLabel('Estou grávida', { exact: true }).uncheck();
  await folha(page).getByLabel(/transtorno alimentar/).check();
  await expect(folha(page).getByText('O app não vai calcular calorias nem sugerir déficit.', { exact: false })).toBeVisible();
  await capture(page, '03-avisos', theme);
  // Com transtorno alimentar, no máximo 4 dias de treino (antes: 5 e 6 dias não apareciam). A divisão tem 5 dias.
  await folha(page).getByRole('button', { name: 'Salvar plano', exact: true }).click();
  await expect(folha(page).getByRole('alert')).toContainText('Escolha até 4 dias de treino por semana.');
  await expect(folha(page).getByRole('link', { name: 'Mudar os dias' })).toBeVisible();
  expect((await savedState(page)).settings.startConfirmed).toBe(false);
 });
}

test('busca, edição e ordem pelos botões e por arraste', async ({ page }) => {
 await prepareDays(page, ['Treino A', 'Treino B']);
 await page.getByRole('link', { name: '+ Adicionar exercício', exact: true }).click();
 await page.getByPlaceholder('Buscar exercício').fill('zzzzzz');
 await expect(page.getByText('Nenhum exercício encontrado.', { exact: false })).toBeVisible();
 await page.getByPlaceholder('Buscar exercício').fill('');
 await page.getByRole('group', { name: 'Filtrar por grupo' }).getByRole('button', { name: 'Peito', exact: true }).click();
 await page.getByRole('button', { name: 'Supino com halteres', exact: true }).click();
 await page.getByRole('button', { name: 'Flexão de braço', exact: true }).click();
 await page.getByRole('button', { name: 'Adicionar 2', exact: true }).click();
 await expect(nomesMontar(page)).toHaveText(['Supino com halteres', 'Flexão de braço']);
 // Treino sem exercício: a Revisão avisa e não deixa salvar (antes: "Escolha ao menos um exercício em Treino A").
 await page.goto('#treino/semana');
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click();
 await expect(page.getByText('Treino B ainda não tem exercícios.')).toBeVisible();
 await expect(page.getByRole('button', { name: 'Salvar plano', exact: true })).toBeDisabled();
 await page.getByRole('link', { name: 'Adicionar exercícios', exact: true }).click();
 await expect(page).toHaveURL(/#treino\/montar\/1$/);
 await addExercises(page, 'Treino B', ['Agachamento com barra'], 'agachamento');
 await expect(nomesMontar(page)).toHaveText(['Agachamento com barra']);
 await page.goto('#treino/montar/0');
 // Séries: de 1 a 12 (antes: "Use de 1 a 12 séries."); repetições mudam e aparecem na pílula.
 await page.getByRole('button', { name: /^Supino com halteres: .*Ajustar séries/ }).click();
 const ajuste = page.getByRole('dialog');
 const mais = ajuste.getByRole('button', { name: 'Mais séries', exact: true });
 for (let i = 0; i < 12 && await mais.isEnabled(); i++) await mais.click();
 await expect(mais).toBeDisabled();
 await expect(ajuste.locator('.v2-contador-valor').first()).toHaveText('12');
 await ajuste.getByRole('button', { name: 'Menos séries', exact: true }).click();
 await ajuste.getByRole('button', { name: 'Mais repetições', exact: true }).click();
 const [series, reps] = (await ajuste.locator('.v2-contador-valor').allTextContents()).map(s => s.trim());
 expect(series).toBe('11');
 await ajuste.getByRole('button', { name: 'Pronto', exact: true }).click();
 await expect(page.getByRole('button', { name: /^Supino com halteres: .*Ajustar séries/ })).toContainText(`${series}`);
 await expect(page.getByRole('button', { name: /^Supino com halteres: .*Ajustar séries/ })).toContainText(reps!.replace(/\s/g, '').split(/[–-]/)[0]!);
 // Ordem pelos botões.
 await page.getByRole('button', { name: /^Supino com halteres, .*mais opções$/ }).click();
 await page.getByRole('dialog').getByRole('button', { name: 'Mover para baixo', exact: true }).click();
 await expect(nomesMontar(page)).toHaveText(['Flexão de braço', 'Supino com halteres']);
 // Ordem por arraste: a alça do Supino até o primeiro item.
 const from = (await page.getByRole('button', { name: 'Arrastar Supino com halteres para mudar a ordem' }).boundingBox())!;
 const to = (await page.getByRole('button', { name: 'Arrastar Flexão de braço para mudar a ordem' }).boundingBox())!;
 await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
 await page.mouse.down();
 await page.mouse.move(to.x + to.width / 2, to.y - 4, { steps: 8 });
 await page.mouse.up();
 await expect(nomesMontar(page)).toHaveText(['Supino com halteres', 'Flexão de braço']);
 // Sair e voltar mantém séries e ordem.
 await page.goto('#treino/montar/1');
 await page.goto('#treino/montar/0');
 await expect(nomesMontar(page)).toHaveText(['Supino com halteres', 'Flexão de braço']);
 await expect(page.getByRole('button', { name: /^Supino com halteres: .*Ajustar séries/ })).toContainText(`${series}`);
});

async function savedState(page: Page): Promise<StateV3> {
 return page.evaluate(async () => {
  const { name } = (await indexedDB.databases()).find(entry => entry.name?.startsWith('treino12'))!;
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
   const open = indexedDB.open(name!);
   open.onsuccess = () => resolve(open.result);
   open.onerror = () => reject(open.error);
  });
  try {
   return await new Promise<StateV3>((resolve, reject) => {
    const read = db.transaction('state').objectStore('state').get('active');
    read.onsuccess = () => resolve(read.result);
    read.onerror = () => reject(read.error);
   });
  } finally { db.close(); }
 });
}

for (const theme of ['light', 'dark'] as const) test(`aplica três dias e desfaz no tema ${theme}`, async ({ page }) => {
 test.setTimeout(90_000);
 await page.emulateMedia({ colorScheme: theme });
 const names = ['Meu treino A', 'Meu treino B', 'Meu treino C'];
 await prepareDays(page, names);
 const before = await savedState(page);
 await addExercises(page, names[0]!, ['Supino com halteres', 'Flexão de braço']);
 await capture(page, '07-exercicios', theme);
 await page.getByRole('link', { name: `Próximo: ${names[1]}`, exact: true }).click();
 await addExercises(page, names[1]!, ['Stiff com barra ou halteres'], 'stiff');
 await page.getByRole('link', { name: `Próximo: ${names[2]}`, exact: true }).click();
 await addExercises(page, names[2]!, ['Remada curvada ou apoiada no banco'], 'remada');
 await page.goto('#treino/montar/0');
 await page.getByRole('button', { name: /^Supino com halteres: .*Ajustar séries/ }).click();
 await capture(page, '08-editar-series', theme);
 await page.getByRole('dialog').getByRole('button', { name: 'Pronto', exact: true }).click();
 await page.goto('#treino/semana');
 await capture(page, '09-semana', theme);
 await page.getByRole('link', { name: 'Revisar plano', exact: true }).click();
 await expect(page.getByRole('heading', { name: 'Minha divisão', level: 1 })).toBeVisible();
 await expect(page.getByText('Séries por semana', { exact: true })).toBeVisible();
 await capture(page, '10-revisao', theme);
 await page.getByRole('button', { name: 'Salvar plano', exact: true }).click();
 await folha(page).getByLabel('Nenhuma dessas', { exact: true }).check();
 await folha(page).getByRole('button', { name: 'Salvar plano', exact: true }).click();
 await expect(page).toHaveURL(/#treino$/);
 await expect.poll(async () => (await savedState(page)).catalog.plan.order.length).toBe(3);
 const applied = await savedState(page);
 expect(applied.catalog.plan.order.map(id => applied.catalog.plan.sess[id].name)).toEqual(names);
 expect(applied.settings.sched.filter(day => day.k === 'gym')).toHaveLength(3);
 await page.locator('.ui-toast').getByRole('button', { name: 'Desfazer' }).click();
 await expect.poll(async () => (await savedState(page)).catalog.plan).toEqual(before.catalog.plan);
 const undone = await savedState(page);
 expect(undone.settings.sched).toEqual(before.settings.sched);
 expect(undone.settings.dietTargets).toEqual(before.settings.dietTargets);
 expect(undone.history).toEqual(before.history);
});

// Antes: idade 13 no assistente manual bloqueava. Agora a idade é a pergunta 5 do primeiro acesso (T3).
test('idade informada abaixo de 14 bloqueia ao pular as metas', async ({ page }) => {
 await abrirPerguntas(page);
 await responder(page, { idade: '13', dores: 'pular', dieta: 'pular' });
 await expect(titulo(page, 'Ainda não dá para montar seu plano')).toBeFocused();
 await expect(pa(page).getByText(/Abaixo dos 14 anos/)).toBeVisible();
 await expect(pa(page).getByRole('link')).toHaveCount(0);
 await expect(pa(page).getByRole('button', { name: 'Começar', exact: true })).toHaveCount(0);
 expect((await savedState(page)).settings.startConfirmed).toBe(false);
});

// T2: as Boas-vindas v2 (html/r2/03) têm "Eu mesmo monto", que leva às Divisões prontas da aba Treino (ADR 018, revisão da T2).
// O assistente manual antigo ("Alguma destas situações" como tela) continua fora do caminho.
test('produção padrão: Eu mesmo monto leva às Divisões, sem o assistente manual antigo', async ({ page }) => {
 await page.goto('./');
 await expect(bv(page).getByRole('button', { name: /^Montar meu plano/ })).toBeVisible();
 await bv(page).getByRole('button', { name: /^Eu mesmo monto/ }).click();
 await expect(page).toHaveURL(/#treino\/divisoes$/);
 await expect(page.getByRole('heading', { name: /Alguma destas situações/, level: 1 })).toHaveCount(0);
});
