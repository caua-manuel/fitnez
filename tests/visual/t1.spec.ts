// Conferência visual da T1 (PLANO.md, "Conferência objetiva"): cada tela com os dados do desenho, comparada
// com docs/redesenho/telas/rN/<tela>.webp pelo pixelmatch (ADR 022). Falha acima de 8% de pixels diferentes.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import pixelmatch from 'pixelmatch';
import { CHAVE_RASCUNHO, DATA, backupDesenho, rascunhoCriar, rascunhoPush } from '../fixtures/desenho/t1';
import { abrirImportacao } from '../e2e/support/importacao';

const LIMITE = 0.08;
const raiz = new URL('../../', import.meta.url);
const pastaDiff = new URL('docs/handoffs/v2/diff/', raiz);
const pastaCapturas = new URL('test-results/v2-telas/', raiz);
const resultados: Record<string, number> = {};

interface Tela {
 nome: string; ref: string; rota: string;
 rascunho?: () => unknown;
 /** Passos antes da rota (ex.: escolher a divisão pelo próprio app). */
 preparar?: (p: Page) => Promise<unknown>;
 pronta: (p: Page) => Promise<unknown>;
 antes?: (p: Page) => Promise<unknown>;
 /** Recorte (em px CSS, a partir do topo) quando parte da tela não tem referência. */
 recorte?: (p: Page) => Promise<number>;
}

const titulo = (p: Page, nome: string) => expect(p.getByRole('heading', { name: nome, exact: true })).toBeVisible();
/** Escolhe "Upper / Lower + esporte" (a recomendada pelas respostas) e toca em Usar: o app cria o rascunho. */
const usarULE = async (p: Page) => {
 await p.goto('#treino/divisoes');
 await p.getByRole('button', { name: 'Usar Upper / Lower + esporte', exact: true }).click();
 await expect(p).toHaveURL(/#treino\/montar\/0$/);
};
const TELAS: Tela[] = [
 { nome: 'MeusTreinos', ref: 'r2/04-MeusTreinos', rota: '#treino', pronta: p => titulo(p, 'Treino'),
  recorte: async p => (await p.getByRole('link', { name: /Divisões prontas/ }).boundingBox())!.y - 2 },
 { nome: 'DetalheTreino', ref: 'r2/05-DetalheTreino', rota: '#treino/PA', pronta: p => titulo(p, 'Pernas A') },
 { nome: 'EditarTreino', ref: 'r2/06-EditarTreino', rota: '#treino/PA/editar', pronta: p => expect(p.getByLabel('Nome do treino')).toHaveValue('Pernas A') },
 { nome: 'Divisao', ref: 'r5/01-Divisao', rota: '#treino/divisoes', pronta: p => titulo(p, 'Como você quer dividir seus treinos?') },
 { nome: 'PreviaDivisao', ref: 'r5/02-PreviaDivisao', rota: '#treino/divisoes/upper-lower-esporte', pronta: p => titulo(p, 'Upper / Lower + esporte') },
 { nome: 'CriarDivisao', ref: 'r5/03-CriarDivisao', rota: '#treino/criar', rascunho: rascunhoCriar, pronta: p => titulo(p, 'Minha divisão') },
 { nome: 'MontarTreino', ref: 'r5/04-MontarTreino', rota: '#treino/montar/0', preparar: usarULE, pronta: p => expect(p.getByText('Supino reto', { exact: true }).first()).toBeVisible() },
 { nome: 'Biblioteca', ref: 'r5/05-Biblioteca', rota: '#treino/biblioteca/0', rascunho: rascunhoPush, pronta: p => titulo(p, 'Adicionar ao Push'),
  antes: async p => { await p.getByRole('button', { name: 'Face pull', exact: true }).click(); await p.getByRole('button', { name: 'Rosca com barra', exact: true }).click(); } },
 { nome: 'Semana', ref: 'r5/06-Semana', rota: '#treino/semana', preparar: usarULE, pronta: p => titulo(p, 'Quando você treina?') },
 { nome: 'RevisaoPlano', ref: 'r5/07-RevisaoPlano', rota: '#treino/revisar', preparar: async p => { await usarULE(p); await p.goto('#treino/semana'); await titulo(p, 'Quando você treina?'); }, pronta: p => titulo(p, 'Upper / Lower + esporte') },
];

// ---------- imagens: o Chromium decodifica WebP e PNG; o pixelmatch compara no Node ----------
async function pixels(decod: Page, dados: Buffer, tipo: string): Promise<{ w: number; h: number; rgba: Buffer }> {
 const r = await decod.evaluate(async ([b64, mime]) => {
  const img = await createImageBitmap(await (await fetch(`data:${mime};base64,${b64}`)).blob());
  const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, img.width, img.height).data;
  let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode(...d.subarray(i, i + 0x8000));
  return { w: img.width, h: img.height, b64: btoa(s) };
 }, [dados.toString('base64'), tipo] as const);
 return { w: r.w, h: r.h, rgba: Buffer.from(r.b64, 'base64') };
}
async function png(decod: Page, w: number, h: number, rgba: Uint8Array): Promise<Buffer> {
 const b64 = await decod.evaluate(async ([w, h, b64]) => {
  const bin = atob(b64), d = new Uint8ClampedArray(bin.length);
  for (let i = 0; i < bin.length; i++) d[i] = bin.charCodeAt(i);
  const c = new OffscreenCanvas(w, h); c.getContext('2d')!.putImageData(new ImageData(d, w, h), 0, 0);
  const blob = await c.convertToBlob({ type: 'image/png' });
  const u = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
 }, [w, h, Buffer.from(rgba).toString('base64')] as const);
 return Buffer.from(b64, 'base64');
}
const corta = (img: { w: number; rgba: Buffer }, linhas: number) => img.rgba.subarray(0, img.w * linhas * 4);

async function abrir(browser: Browser, baseURL: string, h: number) {
 const context = await browser.newContext({ baseURL, viewport: { width: 390, height: h }, deviceScaleFactor: 2, colorScheme: 'light', locale: 'pt-BR' });
 const page = await context.newPage();
 await page.clock.install({ time: DATA });
 await page.goto('#perfil');
 await abrirImportacao(page);
 await page.locator('#backup-file').setInputFiles({ name: 't1-desenho.json', mimeType: 'application/json', buffer: Buffer.from(backupDesenho()) });
 await page.getByRole('button', { name: 'Confirmar importação', exact: true }).click();
 await expect(page.getByText(/Backup importado/)).toBeVisible();
 return { context, page };
}

test.describe.configure({ mode: 'serial' });

for (const tela of TELAS) {
 test(`T1 visual: ${tela.nome}`, async ({ browser, baseURL }) => {
  const decod = await (await browser.newContext()).newPage();
  const ref = await pixels(decod, readFileSync(new URL(`docs/redesenho/telas/${tela.ref}.webp`, raiz)), 'image/webp');
  expect(ref.w).toBe(780);
  const { context, page } = await abrir(browser, baseURL!, ref.h / 2);
  await page.evaluate(([k, v]) => { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); }, [CHAVE_RASCUNHO, tela.rascunho ? JSON.stringify(tela.rascunho()) : ''] as const);
  await page.reload();
  if (tela.preparar) await tela.preparar(page);
  await page.goto(tela.rota);
  await tela.pronta(page);
  if (tela.antes) await tela.antes(page);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  const cap = await pixels(decod, await page.screenshot({ animations: 'disabled', caret: 'hide' }), 'image/png');
  expect([cap.w, cap.h]).toEqual([ref.w, ref.h]);
  const linhas = tela.recorte ? Math.min(ref.h, Math.round((await tela.recorte(page)) * 2)) : ref.h;
  const diff = new Uint8Array(ref.w * linhas * 4);
  const n = pixelmatch(corta(ref, linhas), corta(cap, linhas), diff, ref.w, linhas, { threshold: 0.1 });
  const parte = n / (ref.w * linhas);
  resultados[tela.nome] = Math.round(parte * 1000) / 10;
  mkdirSync(pastaDiff, { recursive: true });
  writeFileSync(new URL(`t1-${tela.nome}.png`, pastaDiff), await png(decod, ref.w, linhas, diff));
  // A captura do app vai para test-results (fora do Git); só a aba Treino inteira fica no relatório,
  // porque o cartão "Divisões prontas" não tem referência (T1-treinos.md, seção 5).
  const capturas = tela.recorte ? pastaDiff : pastaCapturas;
  mkdirSync(capturas, { recursive: true });
  writeFileSync(new URL(`t1-${tela.nome}-${tela.recorte ? 'tela-inteira' : 'app'}.png`, capturas), await png(decod, cap.w, cap.h, cap.rgba));
  writeFileSync(new URL('t1-resultado.json', pastaDiff), `${JSON.stringify(resultados, null, 1)}\n`);
  await context.close();
  await decod.context().close();
  expect(parte, `${tela.nome}: ${(parte * 100).toFixed(1)}% de pixels diferentes (limite 8%)`).toBeLessThanOrEqual(LIMITE);
 });
}
