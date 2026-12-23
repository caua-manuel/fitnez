import { storageKey } from '../../../app/mode';

// Mostrar a próxima refeição no Início (issue #30). Preferência deste aparelho, fora do backup.
const CHAVE = storageKey('inicio-sem-comida');
export function mostraComida(): boolean { try { return localStorage.getItem(CHAVE) !== '1'; } catch { return true; } }
export function gravarComida(mostrar: boolean): void { try { if (mostrar) localStorage.removeItem(CHAVE); else localStorage.setItem(CHAVE, '1'); } catch { /* sem armazenamento: vale só agora */ } }
