/** Uma única origem HTTPS em connect-src e no cliente. */
export function resolvePushOrigin(value?: string): string {
 const trimmed = value?.trim();
 if (!trimmed) return '';
 const url = URL.parse(trimmed);
 if (!url || !/^https:\/\/[a-z0-9.-]+\/?$/i.test(trimmed) || !url.hostname.endsWith('.workers.dev')) {
  throw new Error('VITE_PUSH_URL deve ser a origem HTTPS do Worker em workers.dev.');
 }
 return url.origin;
}
