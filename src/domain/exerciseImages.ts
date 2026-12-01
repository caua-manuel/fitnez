/** As cópias prescritas pelo plano manual têm ID próprio e mantêm a referência visual do exercício. */
export function exerciseSourceId(id: string): string {
 return /^manual-ex-\d+-([a-z0-9_][a-z0-9_-]*)$/.exec(id)?.[1] ?? id;
}

export function exerciseImageId(id: string): string {
 const source = exerciseSourceId(id);
 switch (source) {
  case 'hip_b': return 'hip_l';
  case 'salto_b': return 'salto_l';
  case 'copen_b': return 'copen_l';
  default: return source;
 }
}

export function exerciseFrames(id: string): string[] {
 const imageId = exerciseImageId(id);
 if (!/^[a-z0-9_-]+$/.test(imageId)) return [];
 const count = imageId === 'ytw' ? 3 : imageId === 'pescoco' || imageId === 'prancha' ? 1 : 2;
 return Array.from({ length: count }, (_, i) => `${imageId}-${i + 1}.webp`);
}
