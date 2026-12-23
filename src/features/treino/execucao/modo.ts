import { storageKey } from '../../../app/mode';

// Como registrar o treino (issue #27): a lista é o padrão; "série por série" é a tela de antes. Só conveniência, fora do backup.
export type Modo = 'lista' | 'serie';
const CHAVE = storageKey('modo-treino');
export function lerModo(): Modo { try { return localStorage.getItem(CHAVE) === 'serie' ? 'serie' : 'lista'; } catch { return 'lista'; } }
export function gravarModo(m: Modo): void { try { if (m === 'serie') localStorage.setItem(CHAVE, m); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: vale só agora */ } }
