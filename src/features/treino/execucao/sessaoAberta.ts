import { storageKey } from '../../../app/mode';
import { restoreRest, type SavedRest } from '../../../domain/restTimer';

const REST_KEY = storageKey('descanso');
const OPEN_KEY = storageKey('treino-aberto');

type OpenWorkout = {
 id: string; day: string; exId: string; picked?: string; position: number; total: number;
 series: number; pausedAt: number | null; pausedMs: number; restAlert?: number;
};

export function readOpen(): OpenWorkout | null {
 try { return JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? 'null') as OpenWorkout | null; }
 catch { return null; }
}

export function writeOpen(value: OpenWorkout | null) {
 try {
  if (value) sessionStorage.setItem(OPEN_KEY, JSON.stringify(value)); else sessionStorage.removeItem(OPEN_KEY);
 } catch { /* Conveniência, sem alterar o treino guardado. */ }
}

export function matchingOpen(id: string, day: string): OpenWorkout | null {
 const open = readOpen();
 return open?.id === id && open.day === day ? open : null;
}

export function readRest(id: string, day: string, now = Date.now()) {
 try { return restoreRest(localStorage.getItem(REST_KEY), { id, day, now }); }
 catch { return { kind: 'nada' } as const; }
}

export function writeRest(id: string, day: string, rest: SavedRest | null) {
 try {
  if (rest) localStorage.setItem(REST_KEY, JSON.stringify({ ...rest, id, day }));
  else {
   const old = JSON.parse(localStorage.getItem(REST_KEY) ?? 'null');
   if (old?.id === id && old.day === day) localStorage.removeItem(REST_KEY);
  }
 } catch { /* Conveniência, sem alterar o treino guardado. */ }
}

export function elapsed(ms: number): string {
 const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, '0');
 return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
