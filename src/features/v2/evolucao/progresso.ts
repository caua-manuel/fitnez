import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { estagioDe, nasUltimas12, semanasAlcancadas } from '../../../domain/frango';
import { metaEm } from '../../../domain/metaSemana';
import { inicioQueConta } from '../../../domain/planStart';

/**
 * Semanas alcançadas e estágio do Frango, para a Evolução, a Evolução do Frango e o Perfil. A data de partida é
 * a mesma do Início (InicioV2): sem data de início confirmada, conta a partir de hoje.
 */
export function progressoDoFrango(state: StateV3, hoje: DayIso) {
 const s = state.settings;
 const inicio = inicioQueConta(s, hoje);
 const lista = semanasAlcancadas({ days: state.history.days, sched: s.sched, start: inicio || hoje, today: hoje, meta: seg => metaEm(s.semana, seg) });
 return { semanas: lista.length, ultimas12: nasUltimas12(lista, hoje), estagio: estagioDe(lista.length) };
}
