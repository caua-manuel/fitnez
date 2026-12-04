// Com o Vite aberto: node scripts/capturas-redesenho-r0.cjs antes|depois
const { chromium } = require('@playwright/test');
const { mkdir } = require('node:fs/promises');
const assert = require('node:assert/strict');

const etapa = process.argv[2];
assert.ok(['antes', 'depois'].includes(etapa), 'Informe antes ou depois.');
const url = process.env.FITNEZ_CAPTURAS_URL ?? 'http://localhost:5173/Projeto-Treino/';
const day = '2026-11-23';
const out = `docs/handoffs/capturas-redesenho/r0/${etapa}`;

async function capturar() {
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const colorScheme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pt-BR', colorScheme, serviceWorkers: 'block' });
      const page = await context.newPage();
      await page.clock.install({ time: new Date(`${day}T10:00:00`) });
      await page.goto(url);
      await page.getByRole('button', { name: 'Usar o plano padrão' }).click();
      await page.getByRole('heading', { name: 'Quando o plano padrão começa?' }).waitFor();
      await page.getByRole('button', { name: 'Usar o plano padrão' }).click();
      await page.getByRole('link', { name: 'Dieta', exact: true }).waitFor();
      await page.evaluate(async (start) => {
        const { name } = (await indexedDB.databases()).find(db => db.name?.startsWith('treino12'));
        const db = await new Promise((resolve, reject) => {
          const request = indexedDB.open(name);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        await new Promise((resolve, reject) => {
          const transaction = db.transaction('state', 'readwrite');
          const store = transaction.objectStore('state');
          const request = store.get('active');
          request.onsuccess = () => {
            const state = request.result;
            state.settings.start = start;
            store.put(state, 'active');
          };
          transaction.oncomplete = resolve;
          transaction.onerror = () => reject(transaction.error);
        });
        db.close();
      }, day);
      await page.reload();
      for (const [nome, hash] of Object.entries({ inicio: '#inicio', treino: `#treino/UA/executar?dia=${day}`, dieta: '#dieta', perfil: '#perfil' })) {
        await page.goto(url + hash);
        await page.locator('main h1').waitFor({ state: 'attached' });
        if (nome === 'perfil') await page.getByRole('button', { name: 'Editar nome' }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: `${out}/${colorScheme}-${nome}.png`, animations: 'disabled' });
        await page.keyboard.press('Tab');
        assert.ok(await page.evaluate(() => document.activeElement?.matches(':focus-visible')), `Foco em ${nome} (${colorScheme})`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

capturar().catch(error => { console.error(error); process.exitCode = 1; });
