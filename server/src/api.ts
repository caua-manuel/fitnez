export const ORIGIN = 'https://caua-manuel.github.io';
export const TYPES = ['treino', 'dieta', 'semana'] as const;
export type ReminderType = typeof TYPES[number];
export type PushType = ReminderType | 'teste';

export interface Subscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}
export interface Enrollment {
  subscription: Subscription;
  tz: string;
  treino?: string;
  dieta?: string;
  /** Dia da semana (segunda = 0) e horário: "6 19:00". */
  semana?: string;
  /** Sem avisos de treino até esta data, inclusive. O motivo não vem para cá. */
  treinoQuietoAte?: string;
}
export type Action = { kind: 'put'; data: Enrollment } | { kind: 'delete' } | { kind: 'test' };
export interface Backend {
  allow(hash: string, route: string): Promise<boolean>;
  operate(hash: string, action: Action): Promise<number>;
}

const CODE = /^[\w-]{42}[AEIMQUYcgkosw048]$/;
const TIME = /^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/;
const WEEKLY = /^[0-6] (?:[01]\d|2[0-3]):(?:00|15|30|45)$/;
const DATE = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const MAX_BODY = 4096;
const HOSTS = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'push.services.mozilla.com']);

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Validação e hash adaptados do Worker do Capi.
async function readBody(request: Request): Promise<unknown> {
  if (!request.body || request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY);
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return null;
      }
      bytes.set(value, size);
      size += value.length;
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes.subarray(0, size)));
  } catch {
    return null;
  }
}

function readSubscription(value: unknown): Subscription | null {
  if (!object(value) || typeof value.endpoint !== 'string' || !object(value.keys)) return null;
  const { p256dh, auth } = value.keys;
  if (typeof p256dh !== 'string' || !/^B[\w-]{85}[AEIMQUYcgkosw048]$/.test(p256dh)) return null;
  if (typeof auth !== 'string' || !/^[\w-]{21}[AQgw]$/.test(auth)) return null;
  const url = URL.parse(value.endpoint);
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return null;
  if (!HOSTS.has(url.hostname) && !url.hostname.endsWith('.push.apple.com')) return null;
  return { endpoint: url.href, keys: { p256dh, auth } };
}

function readEnrollment(value: unknown): Enrollment | null {
  if (!object(value) || typeof value.tz !== 'string' || !/^[A-Za-z][A-Za-z0-9_+/-]{0,79}$/.test(value.tz)) return null;
  const subscription = readSubscription(value.subscription);
  if (!subscription) return null;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value.tz });
  } catch {
    return null;
  }
  const enrollment: Enrollment = { subscription, tz: value.tz };
  for (const type of TYPES) {
    const time = value[type];
    if (time === undefined) continue;
    if (typeof time !== 'string' || !(type === 'semana' ? WEEKLY : TIME).test(time)) return null;
    enrollment[type] = time;
  }
  if (value.treinoQuietoAte !== undefined) {
    if (typeof value.treinoQuietoAte !== 'string' || !DATE.test(value.treinoQuietoAte)) return null;
    enrollment.treinoQuietoAte = value.treinoQuietoAte;
  }
  return TYPES.some(type => enrollment[type]) ? enrollment : null;
}

async function hashCode(code: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function handleRequest(request: Request, backend: Backend): Promise<Response> {
  const route = new URL(request.url).pathname;
  const methods = route === '/v1/inscricao' ? ['PUT', 'DELETE'] : route === '/v1/teste' ? ['POST'] : [];
  const headers = new Headers({ Vary: 'Origin', 'Cache-Control': 'no-store' });
  const origin = request.headers.get('Origin');
  const reply = (status: number) => new Response(null, { status, headers });
  if (origin && origin !== ORIGIN) return reply(403);
  if (origin === ORIGIN) headers.set('Access-Control-Allow-Origin', ORIGIN);
  if (!methods.length) return reply(404);
  if (request.method === 'OPTIONS') {
    headers.set('Access-Control-Allow-Methods', methods.join(', '));
    headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    return reply(origin === ORIGIN ? 204 : 403);
  }
  if (!methods.includes(request.method)) return reply(405);

  const code = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!code || !CODE.test(code)) return reply(401);
  const hash = await hashCode(code);
  try {
    if (!await backend.allow(hash, route)) return reply(429);
    let action: Action;
    if (request.method === 'PUT') {
      const data = readEnrollment(await readBody(request));
      if (!data) return reply(400);
      action = { kind: 'put', data };
    } else {
      if (request.body) {
        const reader = request.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value.byteLength) {
            await reader.cancel();
            return reply(400);
          }
        }
      }
      action = { kind: request.method === 'DELETE' ? 'delete' : 'test' };
    }
    return reply(await backend.operate(hash, action));
  } catch {
    return reply(503);
  }
}
