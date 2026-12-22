import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { estagioDe, semanasCumpridas } from '../../../domain/frango';
import { inicioQueConta } from '../../../domain/planStart';

/**
 * Semanas cumpridas e estágio do Frango, para a Evolução, a Evolução do Frango e o Perfil. A data de partida é
 * a mesma do Início (InicioV2): sem data de início confirmada, conta a partir de hoje.
 */
export function progressoDoFrango(state: StateV3, hoje: DayIso) {
 const s = state.settings;
 const inicio = inicioQueConta(s, hoje);
 const semanas = inicio ? semanasCumpridas({ days: state.history.days, sched: s.sched, start: inicio, today: hoje }) : 0;
 return { semanas, estagio: estagioDe(semanas) };
}
