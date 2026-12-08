import { describe, expect, it } from 'vitest';
import { contrast, palette } from '../../src/ui/tokens';

describe.each(['light', 'dark'] as const)('contraste da base visual (%s)', theme => {
  const t = palette[theme];
  it('preserva a leitura nos pares de texto', () => {
    const pairs: [string, string][] = [
      [t.onBrand, t.brand], [t.onBrandSoft, t.brandSoft],
      [t.onLime, t.lime], [t.onLimeSoft, t.limeSoft], [t.onPink, t.pink],
      [t.onWarningSoft, t.warningSoft], [t.brand, t.page],
    ];
    for (const surface of [t.page, t.card, t.field]) {
      pairs.push([t.ink, surface], [t.inkMuted, surface]);
    }
    for (const [text, surface] of pairs) {
      expect(contrast(text, surface), `${text} sobre ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('preserva contraste nos ícones e marcações com flame-ink', () => {
    expect(t.accentBrasa).toBe(t.flameInk);
    for (const surface of [t.page, t.card, t.warningSoft]) {
      expect(contrast(t.flameInk, surface), `flame-ink sobre ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });
});
