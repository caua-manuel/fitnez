// Comparação visual do redesenho v2 (ADR 022): o Chromium decodifica WebP e PNG; o pixelmatch compara no Node.
// Mesmas regras de tests/visual/t1.spec.ts: 390 px de largura, escala 2, limite de 8% de pixels diferentes.
import { expect, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import pixelmatch from 'pixelmatch';

export const LIMITE = 0.08;
const raiz = new URL('../../', import.meta.url);
export const pastaDiff = new URL('docs/handoffs/v2/diff/', raiz);
const pastaCapturas = new URL('test-results/v2-telas/', raiz);

export async function pixels(decod: Page, dados: Buffer, tipo: string): Promise<{ w: number; h: number; rgba: Buffer }> {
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

export async function png(decod: Page, w: number, h: number, rgba: Uint8Array): Promise<Buffer> {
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

/** Lê a referência do desenho (docs/redesenho/telas/<ref>.webp). */
export const referencia = (decod: Page, ref: string) => pixels(decod, readFileSync(new URL(`docs/redesenho/telas/${ref}.webp`, raiz)), 'image/webp');

/** Captura a página pronta, compara com a referência, grava o diff e devolve a parte diferente (0 a 1). */
export async function comparar(decod: Page, page: Page, ref: { w: number; h: number; rgba: Buffer }, nome: string, resultados: Record<string, number>, arquivo: string): Promise<number> {
 await page.evaluate(async () => { await document.fonts.ready; });
 await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
 await page.mouse.move(0, 0);
 await page.waitForTimeout(300);
 const cap = await pixels(decod, await page.screenshot({ animations: 'disabled', caret: 'hide' }), 'image/png');
 expect([cap.w, cap.h]).toEqual([ref.w, ref.h]);
 const diff = new Uint8Array(ref.w * ref.h * 4);
 const n = pixelmatch(ref.rgba, cap.rgba, diff, ref.w, ref.h, { threshold: 0.1 });
 const parte = n / (ref.w * ref.h);
 resultados[nome] = Math.round(parte * 1000) / 10;
 mkdirSync(pastaDiff, { recursive: true });
 mkdirSync(pastaCapturas, { recursive: true });
 writeFileSync(new URL(`${arquivo}-${nome}.png`, pastaDiff), await png(decod, ref.w, ref.h, diff));
 writeFileSync(new URL(`${arquivo}-${nome}-app.png`, pastaCapturas), await png(decod, cap.w, cap.h, cap.rgba));
 writeFileSync(new URL(`${arquivo}-resultado.json`, pastaDiff), `${JSON.stringify(resultados, null, 1)}\n`);
 return parte;
}
