import { mondayOf } from './calendar';
import type { DayIso } from './calendar';

const pad = (n: number) => String(n).padStart(2, '0');

/** Data civil local (do aparelho) de um instante em milissegundos. */
export function localDayOf(ms: number): DayIso {
 const d = new Date(ms);
 return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Início padrão do plano de um usuário novo: a segunda-feira da semana de hoje. */
export function defaultPlanStart(nowMs: number): DayIso {
 return mondayOf(localDayOf(nowMs));
}

/**
 * A data de início foi escolhida (ou veio de dados já existentes)?
 * Só `startConfirmed === false` significa "padrão, ainda não escolhida".
 * Estado sem o campo (versões anteriores, backups) conta como confirmado.
 */
export function isStartConfirmed(settings: { startConfirmed?: unknown } | null | undefined): boolean {
 return settings?.startConfirmed !== false;
}

type ComInicio = { start: string; startConfirmed?: boolean; firstDay?: string };

/**
 * T5.5: primeiro dia que conta do plano. As semanas do plano contam da segunda (`start`), mas quem começa numa terça não
 * faltou na segunda: os dias antes de `firstDay` não gastam escudo, não aparecem como perdidos nem como protegidos.
 * `firstDay` só vale dentro da semana de `start` (um valor antigo, de outra data de início, é ignorado).
 */
export function primeiroDiaDoPlano(settings: ComInicio): DayIso {
 const f = settings.firstDay;
 return typeof f === 'string' && f > settings.start && mondayOf(f) === settings.start ? f : settings.start;
}

/**
 * Grava a segunda `monday` como início do plano, escolhida em `today`. Se o plano começa na semana de hoje, o primeiro dia
 * que conta é hoje (`firstDay`). Reconfirmar o mesmo início já confirmado não mexe no primeiro dia.
 */
export function gravarInicio(settings: ComInicio, monday: DayIso, today: DayIso): void {
 const mesmo = settings.start === monday && isStartConfirmed(settings);
 settings.start = monday;
 settings.startConfirmed = true;
 if (mesmo) return;
 if (monday < today && mondayOf(today) === monday) settings.firstDay = today;
 else delete settings.firstDay;
}

/**
 * Dia a partir do qual a ofensiva, o escudo e as semanas contam (Início, Concluído, Evolução e Perfil). Sem data de
 * início confirmada (primeira abertura), conta a partir de hoje: não gasta escudo em dias antes de a pessoa chegar.
 */
export function inicioQueConta(settings: ComInicio, hoje: DayIso): DayIso {
 const primeiro = primeiroDiaDoPlano(settings);
 return isStartConfirmed(settings) || !settings.start || primeiro > hoje ? primeiro : hoje;
}
