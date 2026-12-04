import { useEffect, useState } from 'react';
import type { StateV3 } from '../../../application/repository';
import { hrefFor } from '../../../app/router';
import { restRemaining } from '../../../domain/restTimer';
import { getWorkout } from '../../../domain/workoutRecord';
import { restEndHaptic } from '../../../pwa/haptics';
import { notifyRestEnd } from '../../../pwa/notifications';
import { todayIso } from '../util';
import { clock, FotoExercicio, spoken } from './Elementos';
import { elapsed, readOpen, readRest, writeOpen } from './sessaoAberta';
import './barraTreino.css';

export function BarraTreino({ state }: { state: StateV3 | null }) {
 const [now, tick] = useState(Date.now);
 const open = readOpen();
 const id = open?.id, day = open?.day;
 const workout = state && id && day === todayIso() ? getWorkout(state.history.days[day], id) : null;
 useEffect(() => {
  if (workout?.status !== 'partial') return;
  const timer = setInterval(() => tick(Date.now()), 500);
  return () => clearInterval(timer);
 }, [workout?.status]);
 const rest = id && day ? readRest(id, day, now) : null;
 const endAt = rest?.kind === 'terminado' ? rest.rest.endsAt : null;
 const restName = rest && rest.kind !== 'nada' && state ? state.catalog.plan.ex[rest.rest.exId]?.n : undefined;
 useEffect(() => {
  if (!endAt || workout?.status !== 'partial' || !open || open.restAlert === endAt || !restName) return;
  writeOpen({ ...open, restAlert: endAt }); restEndHaptic();
  void notifyRestEnd(restName).catch(() => undefined);
 }, [endAt, open, restName, workout?.status]);
 if (!state || !open || !id || !day || workout?.status !== 'partial') return null;
 const plan = state.catalog.plan, ex = plan.ex[open.exId];
 if (!ex) return null;
 const name = plan.sess[id]?.name ?? 'Treino livre';
 const position = `exercício ${open.position} de ${open.total}`;
 const left = rest && rest.kind !== 'nada' ? restRemaining(rest.rest.endsAt, now) : null;
 const time = elapsed((open.pausedAt ?? now) - workout.startedAt - open.pausedMs);
 const activity = left !== null ? 'descanso' : open.series ? `série ${open.series}` : position;
 return <a className="r1-open-workout r1-column" href={hrefFor({ tab: 'treino', view: 'executar', id, day, ...(open.picked ? { ex: open.picked } : {}) })}
  aria-label={`Voltar ao treino em andamento: ${name}, ${position}, ${ex.n}, ${activity}${left !== null ? ` ${spoken(left)}` : ''}`}>
  <div className="r1-open-row r1-row"><FotoExercicio id={open.exId} ex={ex} size={44} />
   <span className="r1-open-name r1-column"><strong>{name} · {position}</strong><small>{ex.n} · {activity}</small></span>
   <span className="r1-open-time num">{left !== null ? clock(left) : time}</span>
  </div>
  <span className="r1-open-segments" aria-hidden="true">{Array.from({ length: open.total }, (_, i) => <span key={i} data-position={i < open.position - 1 ? 'done' : i === open.position - 1 ? 'current' : 'pending'} />)}</span>
 </a>;
}
