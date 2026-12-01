import { createECDH } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const pair = createECDH('prime256v1');
pair.generateKeys();
const publicKey = pair.getPublicKey().toString('base64url');
const privateKey = Buffer.concat([Buffer.alloc(32 - pair.getPrivateKey().length), pair.getPrivateKey()]).toString('base64url');
await writeFile(new URL('../.dev.vars', import.meta.url), `VAPID='${JSON.stringify({ publicKey, privateKey })}'\n`, { flag: 'wx' });
process.stdout.write(publicKey + '\n');
