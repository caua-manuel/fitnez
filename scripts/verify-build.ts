import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { Script } from 'node:vm';
import { loadEnv } from 'vite';
import { resolvePushOrigin } from './push-origin.ts';
import { resolveBasePath } from './base-path.ts';
import { verificarRecursoRemoto, verificarSegurancaHtml } from './csp-check.ts';
import { arquivosIniciais, entradasDinamicasDaDemo, importsEstaticosDaDemo, medir, resumoOrcamento, verificarDemoForaDoHtml, verificarOrcamento } from './build-budget.ts';

const base = resolveBasePath(process.env);
const worker = await readFile('dist/sw.js', 'utf8');
assert.doesNotMatch(worker, /__APP_BASE__|__CACHE_PREFIX__|__CACHE_NAME__|__PRECACHE_LIST__/);
new Script(worker);
function constant(name: string): unknown {
  const found = worker.match(new RegExp(`^const ${name} = (.*);$`, 'm'));
  assert.ok(found, `Constante ${name} não encontrada no worker gerado.`);
  return JSON.parse(found[1]);
}
assert.equal(constant('BASE'), base);
const prefix = `treino12:${encodeURIComponent(base)}:`;
assert.equal(constant('PREFIX'), prefix);
assert.match(String(constant('CACHE')), new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-f0-9]{16}$`));
const urls = constant('PRECACHE');
assert.ok(Array.isArray(urls) && urls.length > 1, 'Precache vazio.');
assert.equal(new Set(urls).size, urls.length, 'URLs duplicadas no precache.');
async function files(directory: string, relative = ''): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(join(directory, entry.name), `${relative}${entry.name}/`)
    : [`${relative}${entry.name}`]))).flat();
}
const artifact = await files('dist');
const exerciseFrame = /^img\/exercise\/[a-z0-9_-]+-[123]\.webp$/;
const frango = /^img\/frango\/frango-[a-z0-9-]+\.webp$/;
const marca = /^img\/marca\/fitnez-(?:logo(?:-claro)?|simbolo)\.svg$/;
const fontesPublicas = /^fonts\/(?:figtree-latin(?:-ext)?-wght-normal\.woff2|Figtree-OFL\.txt|nunito-latin-wght-normal\.woff2|OFL-Nunito\.txt)$/;
assert.ok(artifact.every(file => exerciseFrame.test(file) || frango.test(file) || marca.test(file) || fontesPublicas.test(file) || /^(?:assets\/[^/]+\.(?:js|css)|img\/(?:meal|exercise|hero)\/[A-Za-z0-9-]+\.jpg|index\.html|sw\.js|manifest\.webmanifest|(?:icon-(?:192|512|maskable-512)|apple-touch-icon)\.png)$/.test(file)), 'Arquivo inesperado no artefato público.');
assert.equal(artifact.filter(file => frango.test(file)).length, 24, 'Poses do Frango ausentes no build.');
assert.ok(artifact.includes('fonts/nunito-latin-wght-normal.woff2'), 'Nunito ausente no build.');
for (const url of urls) {
  assert.equal(typeof url, 'string');
  assert.ok(url.startsWith(base) && !url.includes('..'), `URL fora da base: ${url}`);
  const relative = url.slice(base.length) || 'index.html';
  assert.ok(artifact.includes(relative), `Recurso ausente no build: ${relative}`);
}
for (const file of artifact) {
  const expected = !exerciseFrame.test(file) && !frango.test(file) && !['sw.js', 'index.html'].includes(file)
    && (!fontesPublicas.test(file) || file === 'fonts/nunito-latin-wght-normal.woff2');
  assert.equal(urls.includes(`${base}${file}`), expected, `Recurso com precache incorreto: ${file}`);
}
assert.ok(urls.includes(base));
const precacheSizes = await Promise.all(urls.map(url => stat(join('dist', url.slice(base.length) || 'index.html'))));
const precacheBytes = precacheSizes.reduce((bytes, file) => bytes + file.size, 0);
console.log(`Precache: ${precacheBytes} bytes em ${urls.length} URLs, sem os WebP dos exercícios ou do Frango.`);
const manifest = JSON.parse(await readFile('dist/manifest.webmanifest', 'utf8'));
for (const field of ['id', 'start_url', 'scope']) assert.equal(manifest[field], base);
for (const icon of manifest.icons) assert.ok(urls.includes(icon.src), `Ícone sem precache: ${icon.src}`);
assert.ok(urls.includes(`${base}apple-touch-icon.png`), 'Ícone da Apple sem precache.');
// Atalhos do ícone: dentro da base do Pages, apontando para uma rota com hash, ícones no precache.
assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3, 'Manifesto sem atalhos.');
for (const s of manifest.shortcuts) {
  assert.match(String(s.url), new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}#[a-z]+(?:/[a-z_]+)*$`), `Atalho fora da base: ${s.url}`);
}
// O atalho "Treino de hoje" abre a execução do dia (rota que resolve o treino), não só o Início.
assert.ok(manifest.shortcuts.some((s: { name?: string; url?: unknown }) => s.name === 'Treino de hoje' && String(s.url) === `${base}#treino/_/hoje`), 'Atalho "Treino de hoje" sem a rota da execução.');
for (const s of manifest.shortcuts) {
  for (const icon of s.icons ?? []) assert.ok(urls.includes(icon.src), `Ícone de atalho sem precache: ${icon.src}`);
}
const html = await readFile('dist/index.html', 'utf8');
assert.ok(html.includes(`href="${base}manifest.webmanifest"`));
const pushOrigin = resolvePushOrigin(loadEnv('production', process.cwd(), 'VITE_').VITE_PUSH_URL);
const falhas = verificarSegurancaHtml(html, pushOrigin);
for (const file of artifact.filter(file => /\.(?:css|webmanifest)$/.test(file))) {
  falhas.push(...verificarRecursoRemoto(file, await readFile(join('dist', file), 'utf8')));
}
assert.equal(falhas.length, 0, `Verificação de segurança do build falhou:\n- ${falhas.join('\n- ')}`);
assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i);
// Orçamento de peso em três medidas (carga inicial, total e cada chunk sob demanda), em gzip.
// Números e regras: docs/decisoes/011-pronto-para-amigos-e-ferramentas-da-academia.md,
// seção "Orçamento de peso (revisão do ADR 006)". Estourar exige nova revisão no ADR, não só aqui.
const iniciais = arquivosIniciais(html, base);
const guiaChunks = artifact.filter(file => /^assets\/(?:ComoFazer|como-fazer)-[^/]+\.(?:js|css)$/.test(file));
assert.ok(guiaChunks.some(file => file.endsWith('.js')), 'A folha Como fazer precisa de um chunk sob demanda.');
assert.ok(guiaChunks.every(file => !iniciais.includes(file)), 'Como fazer entrou na carga inicial.');
assert.ok(iniciais.some(file => file.endsWith('.js')), 'Nenhum script de assets/ citado no index.html.');
for (const file of iniciais) assert.ok(artifact.includes(file), `index.html cita arquivo ausente: ${file}`);
const scriptsIniciais = await Promise.all(iniciais.filter(file => file.endsWith('.js')).map(file => readFile(join('dist', file), 'utf8')));
assert.ok(scriptsIniciais.every(code => !/punho_cotovelo|treino_curto/.test(code)), 'O motor do assistente entrou na carga inicial.');
const tamanhos: Record<string, number> = {};
for (const file of artifact.filter(file => /^assets\/[^/]+\.(?:js|css)$/.test(file))) {
  tamanhos[file] = gzipSync(await readFile(join('dist', file))).length;
}
const medidas = medir(tamanhos, iniciais);
const falhasOrcamento = verificarOrcamento(medidas);
for (const linha of resumoOrcamento(medidas)) console.log(linha);
assert.equal(falhasOrcamento.length, 0, `Orçamento de peso estourado (ADR 011):\n- ${falhasOrcamento.join('\n- ')}`);
// Isolamento da demonstração (ADR 011): fora de src/demo/ só import() dinâmico, e nenhum chunk
// do gerador aparece no index.html. Passa também enquanto src/demo/ não existe.
const fontes = (await files('src')).filter(file => /\.(?:[cm]?[jt]sx?)$/.test(file)).map(file => `src/${file}`);
const falhasDemo: string[] = [];
const entradasDemo: string[] = [];
for (const file of fontes) {
  const codigo = await readFile(file, 'utf8');
  for (const especificador of importsEstaticosDaDemo(file, codigo)) {
    falhasDemo.push(`${file} importa estaticamente ${especificador}; use import() dinâmico.`);
  }
  entradasDemo.push(...entradasDinamicasDaDemo(file, codigo));
}
falhasDemo.push(...verificarDemoForaDoHtml(entradasDemo, iniciais));
assert.equal(falhasDemo.length, 0, `Isolamento da demo falhou (ADR 011):\n- ${falhasDemo.join('\n- ')}`);
console.log(`Demo isolada: ${entradasDemo.length} import() dinâmico(s) para src/demo/; nenhum import estático; nada no index.html.`);
console.log(`Artefato verificado: base ${base}; ${artifact.length} arquivos; ${urls.length} URLs de precache; CSP de produção.`);
