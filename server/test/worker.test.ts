import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { handleRequest } from '../src/api.ts';
import { dueReminders, runSchedule } from '../src/schedule.ts';
import { createLimits } from '../src/limits.ts';
import { subscription } from './rfc8291.ts';

const origin = 'https://caua-manuel.github.io';
const code = 'A'.repeat(43);
const now = Date.parse('2026-11-25T13:00:00Z');
const request = (method, path, body, authorization = code, site = origin) => new Request(origin + path, {
  method, headers: { Origin: site, Authorization: authorization ? 'Bearer ' + authorization : '', 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const row = { hash: 'hash', subscription, tz: 'America/Sao_Paulo', treino: '10:00', dieta: '10:00', ultimoEnvio: {}, atualizado: now };

test('autorização, CORS, corpo, validação e exclusão sem revelar inscrição', async () => {
  const calls = [];
  const backend = { allow: async () => true, operate: async (hash, action) => { calls.push([hash, action]); return 204; } };
  const put = (body) => handleRequest(request('PUT', '/v1/inscricao', body), backend);
  const good = { subscription, tz: row.tz, treino: '10:00' };
  assert.equal((await handleRequest(request('DELETE', '/v1/inscricao', undefined, ''), backend)).status, 401);
  assert.equal((await handleRequest(request('DELETE', '/v1/inscricao'), backend)).status, 204);
  assert.equal((await handleRequest(request('DELETE', '/v1/inscricao', undefined, code, 'https://outro.test'), backend)).status, 403);
  assert.equal((await put({ ...good, treino: '10:05' })).status, 400);
  assert.equal((await put({ ...good, tz: '+03:00' })).status, 400);
  assert.equal((await put({ ...good, extra: 'a'.repeat(4096) })).status, 400);
  assert.equal((await put({ ...good, subscription: { ...subscription, endpoint: 'https://web.push.apple.com.exemplo.test/id' } })).status, 400);
  const response = await put(good);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
  assert.match(calls[1][0], /^[a-f0-9]{64}$/);
  assert.deepEqual(calls[1][1], { kind: 'put', data: good });
  assert.equal((await handleRequest(request('POST', '/v1/teste'), backend)).status, 204);
});

test('aceita o fluxo vazio recebido pelo runtime nas rotas sem corpo', async () => {
  const backend = { allow: async () => true, operate: async () => 204 };
  for (const [method, path] of [['DELETE', '/v1/inscricao'], ['POST', '/v1/teste']]) {
    const headers = { Origin: origin, Authorization: 'Bearer ' + code };
    const empty = new ReadableStream({ start(controller) { controller.close(); } });
    assert.equal((await handleRequest(new Request(origin + path, { method, headers, body: empty, duplex: 'half' }), backend)).status, 204);
    assert.equal((await handleRequest(request(method, path, { unexpected: true }), backend)).status, 400);
  }
});

test('limites de 30 por código/hora e 120 por rota/minuto', async () => {
  const buckets = new Map();
  const limit = createLimits((key, window, expires, max) => {
    const stored = buckets.get(key);
    const total = stored?.window === window ? stored.total + 1 : 1;
    buckets.set(key, { window, total });
    return total <= max;
  });
  for (let i = 0; i < 30; i++) assert.equal(limit('codigo', '/v1/inscricao', now), true);
  assert.equal(limit('codigo', '/v1/teste', now), false);
  for (let i = 0; i < 90; i++) assert.equal(limit('outro' + i, '/v1/inscricao', now), true);
  assert.equal(limit('mais', '/v1/inscricao', now), false);
  assert.equal(limit('mais', '/v1/inscricao', now + 60_000), true);
  assert.equal(limit('codigo', '/v1/teste', now + 3_600_000), true);
  assert.equal((await handleRequest(request('POST', '/v1/teste'), { allow: async () => false })).status, 429);
});

test('cron respeita fuso, janela inclusive no começo do dia, remoção e concorrência', async () => {
  assert.deepEqual(dueReminders({ ...row, dieta: undefined }, now), [['treino', '2026-11-25']]);
  assert.deepEqual(dueReminders({ ...row, tz: 'UTC' }, now), []);
  assert.deepEqual(dueReminders({ ...row, treino: '23:45', dieta: undefined }, now + 13 * 3_600_000 + 55 * 60_000), [['treino', '2026-11-25']]);
  let stored = structuredClone(row);
  const sent = [];
  const store = { list: () => [stored], reserve: (old, next) => {
    if (old !== stored) return false;
    stored = next;
    return true;
  }, remove: () => { stored = undefined; } };
  const send = async (_, type) => { sent.push(type); return 201; };
  await Promise.all([runSchedule(store, now, now, send), runSchedule(store, now, now, send)]);
  assert.deepEqual(sent, ['treino', 'dieta']);
  assert.deepEqual(stored.ultimoEnvio, { treino: '2026-11-25', dieta: '2026-11-25' });
});

test('cron exclui 404, 410 e inscrições com 60 dias sem atualização', async () => {
  const records = [row, { ...row, hash: 'outra' }, { ...row, hash: 'antiga', atualizado: now - 60 * 86_400_000 }];
  const removed = [];
  await runSchedule({ list: () => records, reserve: () => true, remove: (record) => removed.push(record.hash) }, now, now,
    async (record) => record.hash === 'hash' ? 404 : 410);
  assert.deepEqual(removed.sort(), ['antiga', 'hash', 'outra']);
});

test('Worker sem console, logs ou traces', async () => {
  for (const file of await readdir(new URL('../src/', import.meta.url))) {
    assert.doesNotMatch(await readFile(new URL('../src/' + file, import.meta.url), 'utf8'), /\bconsole\b/);
  }
  const config = await readFile(new URL('../wrangler.toml', import.meta.url), 'utf8');
  for (const key of ['observability', 'observability.logs', 'observability.traces']) {
    assert.ok(config.includes('[' + key + ']\nenabled = false'));
  }
});

// Issue #32 (ADR 027)
test('resumo semanal e data de silêncio: aceita só o formato certo e guarda só isso', async () => {
  const saved = [];
  const backend = { allow: async () => true, operate: async (_, action) => { saved.push(action); return 204; } };
  const put = (body) => handleRequest(request('PUT', '/v1/inscricao', { subscription, tz: row.tz, ...body }), backend);
  assert.equal((await put({ semana: '6 19:00' })).status, 204);
  assert.equal((await put({ treino: '10:00', treinoQuietoAte: '2026-11-25', motivo: 'hoje não', treinoFeito: 'Lower' })).status, 204);
  assert.deepEqual(saved[1].data, { subscription, tz: row.tz, treino: '10:00', treinoQuietoAte: '2026-11-25' });
  for (const bad of [{ semana: '19:00' }, { semana: '7 19:00' }, { treino: '10:00', treinoQuietoAte: 'amanhã' }, { treinoQuietoAte: '2026-11-25' }]) assert.equal((await put(bad)).status, 400);
});

test('silêncio do dia vale só para o treino; o semanal sai no dia certo', () => {
  assert.deepEqual(dueReminders({ ...row, treinoQuietoAte: '2026-11-25' }, now), [['dieta', '2026-11-25']]);
  assert.deepEqual(dueReminders({ ...row, treinoQuietoAte: '2026-11-24' }, now).map(([type]) => type), ['treino', 'dieta']);
  const weekly = { ...row, treino: undefined, dieta: undefined, semana: '2 10:00' }; // 25/11/2026 é quarta
  assert.deepEqual(dueReminders(weekly, now), [['semana', '2026-11-25']]);
  assert.deepEqual(dueReminders(weekly, now + 86_400_000), []);
});

test('uma semana sem abrir o app pausa sem apagar; voltar a atualizar retoma', async () => {
  const run = async (days) => {
    const sent = [], removed = [];
    await runSchedule({ list: () => [{ ...row, atualizado: now - days * 86_400_000 }], reserve: () => true, remove: (r) => removed.push(r) }, now, now, async (_, type) => { sent.push(type); return 201; });
    return [sent.length, removed.length];
  };
  assert.deepEqual(await run(6), [2, 0]);
  assert.deepEqual(await run(7), [0, 0]);
  assert.deepEqual(await run(0), [2, 0]);
});
