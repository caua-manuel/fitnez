import { storageKey } from '../app/mode';
import type { PushSettings, ReminderTimes } from '../application/repository';

// Issue #31: renova a inscrição do lembrete quando o app abre, no máximo 1 vez por dia. Sem isso o servidor a apagaria em
// 60 dias, mesmo com o app em uso. Falhar aqui não aparece para a pessoa: tenta de novo na próxima abertura.
interface Loja { ler: () => string | null; gravar: (dia: string) => void }
/** Dia da última gravação aceita pelo servidor. Só conveniência: sem ela, renova de novo. */
export const lojaDoAparelho: Loja = {
 ler: () => { try { return localStorage.getItem(storageKey('lembrete-renovado')); } catch { return null; } },
 gravar: dia => { try { localStorage.setItem(storageKey('lembrete-renovado'), dia); } catch { /* sem armazenamento */ } },
};
let emCurso: Promise<void> | null = null;

export function renovarLembrete({ push, hoje, permitido, loja, salvar }: {
 push: PushSettings | undefined; hoje: string; permitido: boolean; loja: Loja; salvar: (code: string, times: ReminderTimes) => Promise<void>;
}): Promise<void> {
 const code = push?.code, times = push?.times ?? {};
 if (!code || !permitido || !(times.treino || times.dieta) || loja.ler() === hoje) return Promise.resolve();
 emCurso ??= salvar(code, times).then(() => loja.gravar(hoje), () => undefined).finally(() => { emCurso = null; });
 return emCurso;
}
