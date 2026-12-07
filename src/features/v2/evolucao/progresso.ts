import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { estagioDe, semanasCumpridas } from '../../../domain/frango';
import { ofensiva } from '../../../domain/ofensiva';
import { isStartConfirmed } from '../../../domain/planStart';

/**
 * Semanas cumpridas, estágio do Frango e ofensiva, para a Evolução, a Evolução do Frango e o Perfil. A data de partida é
 * a mesma do Início (InicioV2): sem data de início confirmada, conta a partir de hoje.
 */
export function progressoDoFrango(state: StateV3, hoje: DayIso) {
 const s = state.settings;
 const inicio = isStartConfirmed(s) || !s.start || s.start > hoje ? s.start : hoje;
 const entrada = { days: state.history.days, sched: s.sched, start: inicio, today: hoje };
 const semanas = inicio ? semanasCumpridas(entrada) : 0;
 return { semanas, estagio: estagioDe(semanas), ofensiva: ofensiva(entrada) };
}
