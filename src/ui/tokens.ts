const visual = {
  light: {
    brand: '#6155F5',
    onBrand: '#FFFFFF',
    brandSoft: '#ECEAFE',
    onBrandSoft: '#3B2FD0',
    lavender: '#D2CFFC',
    lime: '#D7F75E',
    onLime: '#22290A',
    limeSoft: '#F3FDCF',
    onLimeSoft: '#435A00',
    pink: '#F483C7',
    onPink: '#3A0F2C',
    peach: '#FFEBDC',
    flame: '#FF8A00',
    flameInk: '#DB6A00',
    crest: '#F2353B',
    glowLilac: '#A79FFF59',
    glowPeach: '#FFC4A266',
    page: '#F7F6FD',
    card: '#FFFFFF',
    field: '#EFEEF7',
    ink: '#212529',
    inkMuted: '#5C636B',
    border: '#E4E2F0',
    danger: '#C62835',
    warningSoft: '#FFF1E0',
    onWarningSoft: '#7A4300',
    input: '#767680', destructiveSoft: '#FDE4E7',
  },
  dark: {
    brand: '#8F86FF',
    onBrand: '#15141C',
    brandSoft: '#2A2650',
    onBrandSoft: '#CFCBFF',
    lavender: '#3D3A66',
    lime: '#D7F75E',
    onLime: '#22290A',
    limeSoft: '#2A3310',
    onLimeSoft: '#D7F75E',
    pink: '#F483C7',
    onPink: '#3A0F2C',
    peach: '#2E2620',
    flame: '#FFA43D',
    flameInk: '#FFA43D',
    crest: '#F2353B',
    glowLilac: '#A79FFF59',
    glowPeach: '#FFC4A266',
    page: '#15141C',
    card: '#1E1D27',
    field: '#272633',
    ink: '#F2F1F8',
    inkMuted: '#A9A7B8',
    border: '#2E2C3B',
    danger: '#FF7C8B',
    warningSoft: '#3A2A12',
    onWarningSoft: '#FFC98A',
    input: '#7A7A83', destructiveSoft: '#3D1B24',
  },
} as const;

function withAliases(colors: typeof visual.light | typeof visual.dark) {
  return {
    ...colors,
    primary: colors.brand,
    ring: colors.brand,
    accentTreino: colors.brand,
    accentEvolucao: colors.brand,
    primaryForeground: colors.onBrand,
    background: colors.page,
    secondary: colors.field,
    accentSoft: colors.field,
    foreground: colors.ink,
    mutedForeground: colors.inkMuted,
    success: colors.onLimeSoft,
    accentDieta: colors.onLimeSoft,
    successSoft: colors.limeSoft,
    warning: colors.onWarningSoft,
    destructive: colors.danger,
    accentBrasa: colors.flameInk,
  };
}

export const palette = { light: withAliases(visual.light), dark: withAliases(visual.dark) };
export type TokenName = keyof typeof palette.light;

/** Valores de forma e tipografia de styles.css. */
export const scale = {
  radius: { card: 24, control: 14, button: 999, sheet: 32, full: 999 },
  shadow: { card: '0 6px 24px rgba(97,85,245,0.08)', float: '0 12px 32px rgba(33,37,41,0.14)', button: 'none' },
  border: { hairline: '1px solid #E4E2F0', field: '#767680' },
  surface: { page: '#F7F6FD', soft: '#EFEEF7' },
  weight: { regular: 600, medium: 500, semibold: 600, bold: 700, display: 800 },
  sheetWidth: 430,
  /** Trilho do interruptor desligado: >= 3:1 contra fundo, cartão e superfícies (WCAG 1.4.11). */
  switchOff: { light: '#767680', dark: '#7A7A83' },
} as const;

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
