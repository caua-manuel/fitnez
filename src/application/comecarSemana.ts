import { comecarSemana, type AtividadeEscolhida } from '../domain/metaSemana';
import type { DayIso } from '../domain/calendar';
import type { StateV3 } from './repository';

/** Primeiro acesso em duas telas (issue #34): guarda a semana e tira os treinos de exemplo. O catálogo de exercícios fica. */
export function aplicarSemana(state: StateV3, input: { today: DayIso; atividades: readonly AtividadeEscolhida[]; meta: number; esporte?: string }): StateV3 {
 state.settings.semana = comecarSemana(input.today, input.atividades, input.meta, input.esporte);
 const { alt: _alt, ...plan } = state.catalog.plan;
 state.catalog = { ...state.catalog, plan: { ...plan, sess: {}, order: [] }, revision: state.catalog.revision + 1 };
 state.settings.sched = Array.from({ length: 7 }, () => ({ k: 'rest' }));
 return state;
}
