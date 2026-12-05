/** As cópias prescritas pelo plano manual têm ID próprio e mantêm a referência visual do exercício. */
export function exerciseSourceId(id: string): string {
 return /^manual-ex-\d+-([a-z0-9_][a-z0-9_-]*)$/.exec(id)?.[1] ?? id;
}

/**
 * Exercícios novos das divisões do dono (src/domain/divisoes.ts) usam a ilustração mais próxima que já existe.
 * Os que não têm ilustração parecida ficam fora daqui e mostram a inicial.
 */
export const IMAGEM_PROXIMA: Readonly<Record<string, string>> = {
 supino_maquina: 'supino', barra_pronada: 'barra', rosca_scott: 'rosca_a', rosca_martelo: 'rosca_b',
 tri_frances_cabo: 'tri_a', hack: 'agach', flex_sentada: 'mesa', inclinado_maquina: 'inclinado',
 puxada_neutra: 'puxada', remada_unilateral: 'remada_b', crossover: 'cruc', lat_maquina: 'lat_b',
 rosca_cabo: 'rosca_a', rosca_inclinada: 'rosca_a', step_baixo: 'afundo', remada_serrote: 'remada_b',
 tri_barra_v: 'tri_a', desenv_maquina: 'press_b', desenv_halter: 'press_b', puxada_supinada: 'puxada',
 remada_cavalinho: 'remada_a', rosca_barra_w: 'rosca_b', agach_guiado: 'agach', passada_reversa: 'afundo',
 tri_testa: 'tri_b',
};

export function exerciseImageId(id: string): string {
 const source = exerciseSourceId(id);
 switch (source) {
  case 'hip_b': return 'hip_l';
  case 'salto_b': return 'salto_l';
  case 'copen_b': return 'copen_l';
  default: return source;
 }
}

/** Ilustração mostrada: a do próprio exercício ou, para os novos das divisões, a mais próxima (IMAGEM_PROXIMA). */
export function ilustracaoId(id: string): string {
 const source = exerciseSourceId(id);
 return Object.hasOwn(IMAGEM_PROXIMA, source) ? IMAGEM_PROXIMA[source] : exerciseImageId(id);
}

export function exerciseFrames(id: string): string[] {
 const imageId = ilustracaoId(id);
 if (!/^[a-z0-9_-]+$/.test(imageId)) return [];
 const count = imageId === 'ytw' ? 3 : imageId === 'pescoco' || imageId === 'prancha' ? 1 : 2;
 return Array.from({ length: count }, (_, i) => `${imageId}-${i + 1}.webp`);
}
