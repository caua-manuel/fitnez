import { existsSync, readdirSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Frango, type FrangoPose } from '../../src/ui/Frango';

it('renderiza as 24 poses decorativas com tamanho reservado e carregamento sob demanda', () => {
  const files = readdirSync('public/img/frango').filter(file => /^frango-.+\.webp$/.test(file));
  expect(files).toHaveLength(24);
  for (const file of files) {
    const pose = file.slice('frango-'.length, -'.webp'.length) as FrangoPose;
    const html = renderToStaticMarkup(<Frango pose={pose} size={120} />);
    const src = html.match(/src="([^"]+)"/)?.[1];
    expect(src).toBe(`${import.meta.env.BASE_URL}img/frango/${file}`);
    expect(existsSync(`public/${src!.slice(import.meta.env.BASE_URL.length)}`)).toBe(true);
    for (const attr of ['alt=""', 'loading="lazy"', 'decoding="async"', 'width="120"', 'height="120"']) {
      expect(html).toContain(attr);
    }
  }
});
