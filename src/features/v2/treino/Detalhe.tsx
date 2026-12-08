import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { addDays, phaseOf, rirSequence } from '../../../domain/calendar';
import { isLower, muscleGroupOf } from '../../../domain/muscleGroups';
import { suggestNext } from '../../../domain/progression';
import { lastPerformance, setsForWeek, type SetEntry } from '../../../domain/workout';
import { getWorkout, isDone } from '../../../domain/workoutRecord';
import { minutosDoTreino, prescricaoDetalhe } from '../../../domain/treinoV2';
import type { Exercise, StateV3 } from '../../../application/repository';
import { formatKg, planWeek, todayIso } from '../../treino/util';
import { BotaoVoltar, IconeV2, Miniatura, Rodape } from '../../../ui/v2/v2';
import { limparEdicao } from './estado';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** T5.5: sem histórico de carga, uma frase só no topo da lista (no lugar de "Carga sugerida: –" em cada exercício). */
export const PRIMEIRA_VEZ = 'Primeira vez: escolha uma carga em que sobrem 2 repetições';

/** Carga sugerida para hoje (a mesma sugestão que o app já calcula); sem carga ou sem histórico, null. */
function cargaDeHoje(state: StateV3, id: string, ex: Exercise, week: number, today: string): string | null {
 const days = state.history.days;
 if (ex.m !== 'kg' && ex.m !== 'kgs') return null;
 const last = lastPerformance(days, id, addDays(today, 1));
 if (!last) return null;
 const history: SetEntry[][] = Object.keys(days).sort().map(d => (days[d]?.log?.[id] ?? []).map(r => ({ kg: String(r.kg ?? ''), reps: String(r.reps ?? ''), done: r.done === true })));
 const sug = suggestNext({ ex, week, history, lower: isLower(muscleGroupOf(id, ex)) });
 return sug.kg !== null && sug.reason !== 'sem-historico' ? `${formatKg(sug.kg)} kg` : null;
}

/** Detalhe do treino (r2/05-DetalheTreino). */
export function Detalhe({ id }: { id: string }) {
 const { state } = useData();
 if (!state) return null;
 const plan = state.catalog.plan, s = plan.sess[id];
 if (!s) return <div className="v2-tela"><div className="v2-topo"><BotaoVoltar href={hrefFor({ tab: 'treino', view: 'lista' })} /></div><p className="td-vazio">Treino não encontrado.</p></div>;
 const today = todayIso(), week = planWeek(state, today);
 const phase = phaseOf(state.settings.start, today, rirSequence(plan));
 const min = minutosDoTreino(plan, id);
 const rirSemana = phase.kind === 'week' ? phase.rir : '';
 const rec = state.history.days[today];
 const feito = isDone(rec, id), andamento = getWorkout(rec, id)?.status === 'partial';
 const cargas = new Map(s.ex.map(e => { const ex = plan.ex[e]; return [e, ex ? cargaDeHoje(state, e, ex, week, today) : null] as const; }));
 const comCarga = s.ex.filter(e => { const m = plan.ex[e]?.m; return m === 'kg' || m === 'kgs'; });
 const algumaSemHistorico = comCarga.some(e => !cargas.get(e)), algumaSugestao = comCarga.some(e => cargas.get(e));
 return <div className="v2-pagina">
  <div className="td-brilho" aria-hidden="true" />
  <div className="v2-tela td com-rodape">
   <div className="v2-topo">
    <BotaoVoltar href={hrefFor({ tab: 'treino', view: 'lista' })} label="Voltar aos treinos" />
    <a className="td-editar" href={hrefFor({ tab: 'treino', view: 'editar', id })} onClick={() => limparEdicao(id)}><IconeV2 nome="lapis" size={16} />Editar</a>
   </div>
   <div className="td-cabeca">
    <h1 className="v2-h1 v2-h1-34">{s.name}</h1>
    <div className="td-chips">
     <span>{plural(s.ex.length, 'exercício', 'exercícios')}</span>
     {min ? <span>cerca de {min} min</span> : null}
     {phase.kind === 'week' ? <span>semana {phase.week + 1} de 12</span> : null}
    </div>
   </div>
   {algumaSemHistorico ? <p className="td-primeira" role="note">{PRIMEIRA_VEZ}</p> : null}
   {s.ex.length ? <ol className="td-lista v2-card" aria-label="Exercícios do treino">
    {s.ex.map((exId, i) => {
     const ex = plan.ex[exId];
     if (!ex) return <li key={exId} className="td-linha"><span className="td-num">{i + 1}</span><span className="td-texto"><span className="td-nome">Exercício removido</span></span></li>;
     const p = setsForWeek(ex, week);
     // T5.4: exercício sem RIR na divisão (semRir) não recebe o RIR da semana.
     const rir = ex.rir ?? (ex.semRir ? '' : rirSemana);
     return <li key={exId} className="td-linha">
      <span className="td-num" aria-hidden="true">{i + 1}</span>
      <Miniatura id={exId} ex={ex} size={52} raio={14} />
      <span className="td-texto">
       <span className="td-nome">{ex.n}</span>
       <span className="td-presc">{prescricaoDetalhe(p.sets, p.reps, ex.smin)}{rir ? ` · RIR ${rir}` : ''}</span>
       {ex.nota ? <span className="td-nota">{ex.nota}</span> : null}
      </span>
      {cargas.get(exId) ? <span className="td-kg"><span className="visually-hidden">Carga sugerida: </span>{cargas.get(exId)}</span> : null}
     </li>;
    })}
   </ol> : <p className="td-vazio">Este treino ainda não tem exercícios. Toque em Editar para adicionar.</p>}
   {algumaSugestao ? <p className="td-legenda">A carga ao lado é a sugestão para hoje.</p> : null}
  </div>
  <Rodape classe="td-rodape">
   {!s.ex.length ? <span className="v2-btn" role="link" aria-disabled="true">Começar treino</span>
    : <a className="v2-btn" href={hrefFor({ tab: 'treino', view: 'executar', id, day: today })}>{feito ? 'Refazer hoje' : andamento ? 'Continuar treino' : 'Começar treino'}</a>}
  </Rodape>
 </div>;
}
