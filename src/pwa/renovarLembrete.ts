import { storageKey } from '../app/mode';
import type { PushSettings, ReminderTimes } from '../application/repository';

// Issue #31: renova a inscrição quando o app abre, no máximo 1 vez por dia; sem isso o servidor a apagaria em 60 dias.
// Issue #32: grava também quando muda a pausa do dia ("sem avisos de treino até tal data") e, depois de uma semana sem abrir,
// espera a pessoa dizer se quer retomar. Falhar aqui não aparece: tenta de novo na próxima abertura.

export interface Marca { dia: string; pausa?: string }
interface Loja { ler: () => Marca | null; gravar: (m: Marca) => void }
export const DIAS_PARA_PAUSAR = 7;

/** Última gravação aceita pelo servidor. Só conveniência: sem ela, renova de novo. */
export const lojaDoAparelho: Loja = {
 ler: () => { try { const v = localStorage.getItem(storageKey('lembrete-renovado')); return !v ? null : v.startsWith('{') ? JSON.parse(v) as Marca : { dia: v }; } catch { return null; } },
 gravar: m => { try { localStorage.setItem(storageKey('lembrete-renovado'), JSON.stringify(m)); } catch { /* sem armazenamento */ } },
};

export const temLembrete = (times: ReminderTimes | undefined): boolean => Boolean(times?.treino || times?.dieta || times?.semana);
/** Passou uma semana sem abrir: o servidor já parou de avisar. */
export function avisosPausados(times: ReminderTimes | undefined, marca: Marca | null, hoje: string): boolean {
 return temLembrete(times) && marca !== null && Date.parse(hoje) - Date.parse(marca.dia) >= DIAS_PARA_PAUSAR * 86400000;
}

let emCurso: Promise<void> | null = null;
export function renovarLembrete({ push, hoje, pausa, permitido, loja, salvar }: {
 push: PushSettings | undefined; hoje: string; /** Dia até quando o aviso de treino fica quieto. */ pausa?: string; permitido: boolean; loja: Loja; salvar: (code: string, times: ReminderTimes, pausa?: string) => Promise<void>;
}): Promise<void> {
 const code = push?.code, times = push?.times ?? {}, marca = loja.ler();
 if (!code || !permitido || !temLembrete(times) || avisosPausados(times, marca, hoje)) return Promise.resolve();
 if (marca?.dia === hoje && marca.pausa === pausa) return Promise.resolve();
 emCurso ??= salvar(code, times, pausa).then(() => loja.gravar({ dia: hoje, ...(pausa ? { pausa } : {}) }), () => undefined).finally(() => { emCurso = null; });
 return emCurso;
}
