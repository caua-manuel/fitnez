import { ORIGIN, type PushType, type Subscription } from './api.ts';

export interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

const encoder = new TextEncoder();
const ec = { name: 'ECDH', namedCurve: 'P-256' };
const ecdsa = { name: 'ECDSA', namedCurve: 'P-256' };
const TTL = 2 * 60 * 60;

const bytes = (text: string): Uint8Array<ArrayBuffer> => new Uint8Array(encoder.encode(text));
const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const encode = (data: Uint8Array) => btoa(String.fromCharCode(...data)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

async function derive(key: CryptoKey, salt: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number) {
  return crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8);
}

// RFC 8291 e RFC 8188. O serviço de push recebe só o tipo cifrado.
export async function encryptPush(
  keys: Subscription['keys'],
  data: Uint8Array,
  sender?: CryptoKeyPair,
  salt: Uint8Array<ArrayBuffer> = new Uint8Array(crypto.getRandomValues(new Uint8Array(16))),
): Promise<Uint8Array<ArrayBuffer>> {
  const ephemeral = sender ?? await crypto.subtle.generateKey(ec, false, ['deriveBits']) as CryptoKeyPair;
  const recipient = decode(keys.p256dh);
  const publicKey = await crypto.subtle.importKey('raw', recipient, ec, false, []);
  const senderPublic = new Uint8Array(await crypto.subtle.exportKey('raw', ephemeral.publicKey) as ArrayBuffer);
  const exchange = { name: 'ECDH', public: publicKey };
  const shared = await crypto.subtle.deriveBits(exchange, ephemeral.privateKey, 256);
  const secret = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
  const info = concat(bytes('WebPush: info\0'), recipient, senderPublic);
  const material = await derive(secret, decode(keys.auth), info, 32);
  const hkdf = await crypto.subtle.importKey('raw', material, 'HKDF', false, ['deriveBits']);
  const cek = await derive(hkdf, salt, bytes('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await derive(hkdf, salt, bytes('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(data, Uint8Array.of(2)));
  const record = Uint8Array.of(0, 0, 16, 0, senderPublic.length);
  return concat(salt, record, senderPublic, new Uint8Array(ciphertext));
}

async function authorization(endpoint: string, keys: VapidKeys): Promise<string> {
  const publicKey = decode(keys.publicKey);
  const key = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256', d: keys.privateKey,
    x: encode(publicKey.subarray(1, 33)), y: encode(publicKey.subarray(33)),
  }, ecdsa, false, ['sign']);
  const header = encode(bytes(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = encode(bytes(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + TTL,
    sub: ORIGIN,
  })));
  const message = `${header}.${claims}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(message));
  return `vapid t=${message}.${encode(new Uint8Array(signature))}, k=${keys.publicKey}`;
}

// Mesmo transporte do Capi, com TTL e urgência do Fitnez.
export async function sendPush(subscription: Subscription, type: PushType, vapid: VapidKeys, fetchPush = fetch): Promise<number> {
  const [body, token] = await Promise.all([
    encryptPush(subscription.keys, bytes(type)),
    authorization(subscription.endpoint, vapid),
  ]);
  const response = await fetchPush(subscription.endpoint, {
    method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(8_000),
    headers: { Authorization: token, TTL: String(TTL), Urgency: 'normal', 'Content-Encoding': 'aes128gcm' },
  });
  await response.body?.cancel().catch(() => undefined);
  return response.status;
}
