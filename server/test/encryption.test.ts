import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encryptPush, sendPush } from '../src/web-push.ts';
import { subscription, vapid } from './rfc8291.ts';

test('reproduz byte por byte o vetor da RFC 8291', async () => {
  const raw = Buffer.from(vapid.publicKey, 'base64url');
  const algorithm = { name: 'ECDH', namedCurve: 'P-256' };
  const keys = {
    publicKey: await crypto.subtle.importKey('raw', raw, algorithm, true, []),
    privateKey: await crypto.subtle.importKey('jwk', {
      kty: 'EC', crv: 'P-256', d: vapid.privateKey,
      x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url'),
    }, algorithm, false, ['deriveBits']),
  };
  const data = Buffer.from('V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24', 'base64url');
  const salt = Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url');
  const result = await encryptPush(subscription.keys, data, keys, salt);
  const header = 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
  const cipher = '8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ';
  assert.deepEqual(Buffer.from(result), Buffer.concat([Buffer.from(header, 'base64url'), Buffer.from(cipher, 'base64url')]));
});

test('envia com VAPID, TTL de 2 h, urgência normal e sem seguir redirecionamento', async () => {
  const status = await sendPush(subscription, 'treino', vapid, async (url, options) => {
    assert.equal(url, subscription.endpoint);
    assert.equal(options.headers.TTL, '7200');
    assert.equal(options.headers.Urgency, 'normal');
    assert.equal(options.headers['Content-Encoding'], 'aes128gcm');
    assert.match(options.headers.Authorization, /^vapid t=.+, k=.+$/);
    assert.equal(options.redirect, 'manual');
    return new Response(null, { status: 410 });
  });
  assert.equal(status, 410);
});
