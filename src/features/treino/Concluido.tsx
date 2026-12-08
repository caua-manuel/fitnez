import { useEffect, useRef, useState } from 'react';
import type { WorkoutFeel } from '../../application/repository';
import { useData } from '../../app/DataProvider';
import { isDemo } from '../../app/demo';
import { hasCompletedWorkout, shouldAskPersistence, shouldOfferInstall } from '../../domain/userData';
import { currentInstallMode } from '../../pwa/install';
import { InstalarApp } from '../perfil/InstalarApp';
import { showToast } from '../../ui/UndoToast';
import { hrefFor } from '../../app/router';
import { getWorkout, upsertWorkout } from '../../domain/workoutRecord';
import { Icon } from '../../ui/icons';
import { Frango } from '../../ui/Frango';
import { addDays, mondayOf } from '../../domain/calendar';
import { setsForWeek } from '../../domain/workout';
import { SemanaFaixa } from '../inicio/SemanaFaixa';
import { weekStrip } from '../inicio/semana';
import { inicioQueConta } from '../../domain/planStart';
import { exercicioFeito } from '../../domain/sessionFlow';
import { Glyph } from './glyphs';
import { freeExercises, planWeek, todayIso } from './util';
import { FREE_SESSION_ID, planWorkoutsDone, weeklyGoal, weekStreak } from '../../domain/weekStreak';
import { previousSessionVolume, recordsOfDay, volumeComparison } from '../../domain/records';
import { exercisesWithSwaps } from '../../domain/swap';
import { recordShort } from './recordText';
import './treino.css';
import './execucao/execucao.css';
import './execucao/concluido.css';


function durationText(ms: number): string {
 const min = Math.round(ms / 60000);
 if (min < 1) return '< 1 min';
 if (min < 60) return `${min} min`;
 return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

/**
 * Primeiro treino concluído (ADR 011, 1.2 e 1.4): pede o armazenamento persistente sem texto extra e decide,
 * uma vez, se oferece o cartão de instalar. Os dois pedidos ficam registrados em meta.prompts e não voltam.
 */
function useFirstWorkoutPrompts(): boolean {
 const { state, protection, repository, run } = useData();
 const [offer, setOffer] = useState(false);
 const decided = useRef(false);
 useEffect(() => {
  if (decided.current || !state || !protection) return;
  decided.current = true;
  const demo = isDemo(), firstWorkoutDone = hasCompletedWorkout(state.history.days), prompts = state.meta.prompts;
  const ask = shouldAskPersistence({ prompts, persistence: protection.persistence, demo, firstWorkoutDone });
  const show = shouldOfferInstall({ prompts, installMode: currentInstallMode(), demo, firstWorkoutDone });
  setOffer(show);
  if (!ask && !show) return;
  void run(async () => {
   if (ask) {
    await repository.protection({ requestPersistence: true });
    await repository.markPrompt({ prompt: 'persist', expectedRevision: (await repository.read()).revision });
   }
   if (show) await repository.markPrompt({ prompt: 'install', expectedRevision: (await repository.read()).revision });
  });
 }, [state, protection, repository, run]);
 return offer;
}


export function Concluido({ id, day: dayParam }: { id: string; day?: string }) {
 const { state, commit, busy } = useData();
 const offer = useFirstWorkoutPrompts();
 const [dismissed, setDismissed] = useState(false);
 if (!state) return null;
 const day = dayParam ?? todayIso();
 const days = state.history.days, rec = days[day], w = getWorkout(rec, id);
 const plan = state.catalog.plan;
 if (!w || w.status !== 'done') {
  return <section className="card"><p>Não há treino concluído para este dia.</p><a className="tr-back" href={hrefFor({ tab: 'treino', view: 'detalhe', id })}>← Voltar ao treino</a></section>;
 }
 const free = id === FREE_SESSION_ID;
 const name = free ? 'Treino livre' : plan.sess[id]?.name ?? 'Treino';
 const ids = free ? freeExercises(state, day) : exercisesWithSwaps(plan.sess[id]?.ex ?? [], rec);
 const exercises = ids.filter(e => exercicioFeito(rec?.log?.[e])).length; // T5.5: mesma regra da confirmação
 const week = planWeek(state, day);
 const planned = ids.reduce((n, e) => {
  const origin = Object.keys(rec?.swaps ?? {}).find(key => rec?.swaps?.[key] === e);
  const ex = plan.ex[origin ?? e] ?? plan.ex[e];
  return n + (ex ? setsForWeek(ex, week).sets : 0);
 }, 0);
 const duration = durationText((w.finishedAt ?? w.startedAt) - w.startedAt);
 const recs = recordsOfDay(days, plan, day, ids);
 const best = recs[0];
 const bestText = best ? recordShort('', best).trim() : '';
 const cmp = volumeComparison(w.volume, free ? null : previousSessionVolume(days, id, day));
 const recText = recs.slice(0, 3).map(r => recordShort(plan.ex[r.exId]?.n ?? 'Exercício', r)).join(' · ') + (recs.length > 3 ? ' e mais ' + (recs.length - 3) : '');
 const { sched, start } = state.settings;
 const today = todayIso();
 const continuity = weekStreak({ days, sched, start, today });
 const monday = mondayOf(today);
 const done = Array.from({ length: 7 }, (_, i) => planWorkoutsDone(days[addDays(monday, i)])).reduce((a, b) => a + b, 0);
 const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(day + 'T12:00:00')).replace('-feira', '');
 const setFeel = (feel: WorkoutFeel) => void commit(d => {
  const record = d.history.days[day], last = getWorkout(record, id);
  if (!last) return d;
  const { feel: before, ...without } = last;
  d.history.days[day] = upsertWorkout(record, before === feel ? without : { ...without, feel });
  return d;
 });
 const share = () => {
  if (typeof navigator.share === 'function') void navigator.share({ text: 'Treino concluído no Fitnez: ' + name + ', ' + duration + ', ' + w.sets + (w.sets === 1 ? ' série.' : ' séries.') }).catch(() => undefined);
 };
 return <section className="r1-screen r1-complete r1-glow">
  <header className="r1-complete-hero">
   <Frango pose={best ? 'recorde' : 'comemorando'} size={150} className="r1-art-image" />
   <h2>Treino concluído!</h2>
   <p>{!free && plan.sess[id] ? <a aria-label={'Ver detalhes de ' + name} href={hrefFor({ tab: 'treino', view: 'detalhe', id })}>{name}</a> : name} · {date}</p>
   <span className="visually-hidden">{name} · salvo neste aparelho</span>
  </header>
  <ul className="r1-result-grid" aria-label="Resumo do treino">
   <li className="r1-card r1-result-card r1-column"><span className="r1-muted">Tempo</span><strong className="num">{duration}</strong></li>
   <li className="r1-card r1-result-card r1-column"><span className="r1-muted">Séries</span><strong className="num">{w.sets} de {planned}</strong></li>
   <li className="r1-card r1-result-card r1-column"><span className="r1-muted">Volume <span className="visually-hidden">Total levantado</span></span><strong className="num">{w.volume.toLocaleString('pt-BR')} kg</strong>
    {cmp.pct !== null ? <small className="r1-muted">{cmp.pct > 0 ? '+' : cmp.pct < 0 ? '−' : ''}{Math.abs(cmp.pct)}% em relação à última vez</small> : null}</li>
   {best ? <li className="r1-card r1-result-card r1-column r1-lime r1-record" aria-label={`Recordes de hoje: ${recText}`}><span>Recorde · {plan.ex[best.exId]?.n}</span><strong className="num">{bestText}</strong></li>
    : <li className="r1-card r1-result-card r1-column"><span className="r1-muted">Exercícios</span><strong className="num">{exercises} de {ids.length}</strong></li>}
  </ul>
  {recs.length > 1 ? <p className="ex-pr ok-pr"><Glyph name="trofeu" size={18} /><span><strong>Recordes de hoje:</strong> {recText}</span></p> : null}
  <section className="r1-result-week r1-card r1-result-card">
   <h3 className="r1-row"><Icon name="fogo" size={24} look="fill" />{continuity.show ? 'Semana ' + continuity.count + ' seguida' : 'Esta semana: ' + done + ' de ' + weeklyGoal(sched) + ' treinos'}</h3>
   <SemanaFaixa days={weekStrip({ sched, plan, days, today, firstDay: inicioQueConta(state.settings, today) }).map(d => ({ ...d, short: d.short.charAt(0) }))} />
  </section>
  <div className="r1-feeling"><strong>Como foi o treino?</strong>
   <div className="r1-three-columns" role="group" aria-label="Como foi o treino">
    {([['leve', 'Leve'], ['medida', 'Na medida'], ['pesado', 'Pesado']] as const).map(([key, label]) => <button key={key} type="button" className="r1-button-label" disabled={busy} aria-pressed={w.feel === key} onClick={() => setFeel(key)}>{label}</button>)}
   </div>
  </div>
  <div className="r1-result-actions">
   {typeof navigator.share === 'function' ? <button type="button" className="r1-action r1-outline" onClick={share}>Compartilhar</button> : null}
   <a className="r1-action" href={hrefFor({ tab: 'inicio' })}>Pronto</a>
  </div>
  {offer && !dismissed ? <section className="ok-install" aria-labelledby="ok-install-t">
   <h3 id="ok-install-t">Deixe o Fitnez na tela inicial</h3>
   <p>Abre mais rápido e funciona sem internet, como um app.</p>
   <div className="ok-install-acts">
    <InstalarApp label="Instalar" />
    <button type="button" className="link-button ok-install-later" onClick={() => { setDismissed(true); showToast('Você pode instalar depois, em Perfil.'); }}>Agora não</button>
   </div>
  </section> : null}
 </section>;
}
