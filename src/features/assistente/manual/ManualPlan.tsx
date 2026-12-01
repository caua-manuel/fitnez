import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useData } from '../../../app/DataProvider';
import { applyManualPlan } from '../../../application/manualPlan';
import {
 DAYS_OPTIONS, answersFromStored, planBlockedReason, validateOnboardingAnswers,
 type DaysPerWeek, type Duration, type Experience, type Goal, type SafetyAnswer,
} from '../../../domain/onboarding';
import { MANUAL_DAY_NAME_MAX, MANUAL_DAY_TYPES, addManualExercise, createManualDraft, editManualPrescription, moveManualExercise, removeManualExercise, resizeManualDraft, updateManualDay, validateManualDraft, type ExerciseCatalog, type ManualDayType, type ManualDraft } from '../../../domain/manualPlan';
import { manualFeedback } from '../../../domain/manualFeedback';
import { manualExerciseAllowed, manualSafety } from '../../../domain/manualSafety';
import { localDayOf } from '../../../domain/planStart';
import { Icon } from '../../../ui/icons';
import { showToast } from '../../../ui/UndoToast';
import { BodyFields, Choice, DURS, EXPS, GOALS, SafetyFields, toggleSafetyAnswer, type Body } from '../AssistantFields';
import { BLOCKED, BLOCKED_TITLE, CLEARANCE_TEXT, WARN } from '../assistantText';
import { DaySelector, EditPrescriptions, OrderExercises, PickExercises, VolumeSummary } from './ManualExercises';
import { ManualReview } from './ManualReview';
import { closeAssistant } from '../store';
import { undoAssistantPlan } from '../undo';
import './manual.css';

type Step = 'safety' | 'body' | 'blocked' | 'warnings' | 'level' | 'days' | 'names' | 'pick' | 'prescription' | 'order' | 'review';
const EMPTY_BODY: Body = { age: '', heightCm: '', weightKg: '' };
const TITLES: Record<Step, string> = {
 safety: 'Alguma destas situações vale para você?',
 body: 'Seus dados para a dieta',
 blocked: BLOCKED_TITLE,
 warnings: 'Antes de continuar',
 level: 'Seu nível e seu tempo',
 days: 'Quantos dias por semana você pode fazer musculação?',
 names: 'Nome e tipo de cada dia',
 pick: 'Exercícios do dia',
 prescription: 'Séries e repetições',
 order: 'Ordem dos exercícios',
 review: 'Revise seu plano',
};

export default function ManualPlan({ onExit, backRef }: { onExit: () => void; backRef: RefObject<(() => boolean) | null> }) {
 const { state, repository, run, busy, error } = useData();
 const [expectedRevision] = useState(() => state?.revision ?? 0);
 const [base] = useState(() => ({ ...answersFromStored(state?.settings.onboarding), activities: [], food: undefined }));
 const [step, setStep] = useState<Step>('safety');
 const [selected, setSelected] = useState<SafetyAnswer[]>([]);
 const [body, setBody] = useState<Body>(EMPTY_BODY);
 const [goal, setGoal] = useState<Goal | null>(null);
 const [cleared, setCleared] = useState(false);
 const [experience, setExperience] = useState<Experience>(base.experience);
 const [duration, setDuration] = useState<Duration>(base.duration);
 const [draft, setDraft] = useState<ManualDraft | null>(null);
 const [catalog] = useState<ExerciseCatalog>(() => state?.catalog.plan.ex ?? {});
 const [activeDay, setActiveDay] = useState(0);
 const [tried, setTried] = useState(false);
 const [failed, setFailed] = useState(false);
 const heading = useRef<HTMLHeadingElement>(null);
 const choice = { ...base, safety: selected, goal: goal ?? base.goal, experience, duration };
 const checked = validateOnboardingAnswers({ ...choice, body });
 const errors = checked.ok ? {} : checked.errors;
 const safeguards = checked.ok ? manualSafety(checked.value) : null;
 const immediateBlock = planBlockedReason(choice);
 const blocked = immediateBlock ?? safeguards?.blocked;
 const needsWarnings = !!(safeguards?.warnings.length || safeguards?.requiresClearance);
 const time = safeguards && !safeguards.durations.includes(duration) ? 'medio' : duration;
 const editingExercises = step === 'pick' || step === 'prescription' || step === 'order';
 const available = draft && checked.ok && editingExercises
  ? Object.fromEntries(Object.entries(catalog).filter(([id]) => manualExerciseAllowed(id, checked.value))) : catalog;
 const draftErrors = draft ? validateManualDraft(draft, available) : null;
 const feedback = draft && (editingExercises || step === 'review') ? manualFeedback(draft, catalog) : null;
 const go = (to: Step) => { setTried(false); setFailed(false); setStep(to); };
 useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [step]);

 const goBack = () => {
  switch (step) {
   case 'safety': onExit(); return false;
   case 'body': go('safety'); break;
   case 'blocked': go(immediateBlock ? 'safety' : 'body'); break;
   case 'warnings': go('body'); break;
   case 'level': go(needsWarnings ? 'warnings' : 'body'); break;
   case 'days': go('level'); break;
   case 'names': go('days'); break;
   case 'pick': go('names'); break;
   case 'prescription': go('pick'); break;
   case 'order': go('prescription'); break;
   case 'review': go('order'); break;
  }
  return true;
 };
 useEffect(() => {
  backRef.current = goBack;
  return () => { backRef.current = null; };
 });

 const afterBody = (value: Body, target: Goal | null) => {
  const normalized = validateOnboardingAnswers({ ...choice, goal: target ?? base.goal, body: value });
  if (!normalized.ok) { setTried(true); return; }
  const safety = manualSafety(normalized.value);
  go(safety.blocked ? 'blocked' : safety.warnings.length ? 'warnings' : 'level');
 };

 const next = () => {
  if (step === 'safety') {
   if (selected.length) go(immediateBlock ? 'blocked' : 'body'); else setTried(true);
  } else if (step === 'body') afterBody(body, goal);
  else if (step === 'warnings' && (!safeguards?.requiresClearance || cleared)) go('level');
  else if (step === 'level' && safeguards) {
   setDraft(previous => {
    if (!previous) return createManualDraft(safeguards.experience, time, Math.min(base.daysPerWeek, safeguards.maxDays) as DaysPerWeek, base.place);
    const resized = previous.days.length > safeguards.maxDays ? resizeManualDraft(previous, safeguards.maxDays as DaysPerWeek) : previous;
    if (previous.experience === safeguards.experience && previous.duration === time) return resized;
    return { ...resized, experience: safeguards.experience, duration: time };
   });
   setDuration(time);
   go('days');
  } else if (step === 'days') go('names');
  else if (step === 'names') {
   if (draftErrors?.names.some(Boolean)) { setTried(true); return; }
   setActiveDay(0);
   go('pick');
  } else if (step === 'pick' && draftErrors) {
   const missing = draftErrors.exercises.findIndex(Boolean);
   if (missing >= 0) { setActiveDay(missing); setTried(true); return; }
   go('prescription');
  } else if (step === 'prescription') go('order');
  else if (step === 'order') go('review');
 };

 const apply = async () => {
  if (!draft || !checked.ok || busy || safeguards?.blocked || (safeguards?.requiresClearance && !cleared)) return;
  setFailed(false);
  const saved = await run(() => applyManualPlan(repository, {
   draft, answers: { ...checked.value, daysPerWeek: draft.days.length, duration: draft.duration },
   today: localDayOf(Date.now()), expectedRevision,
   clearanceConfirmed: cleared, dietRequested: goal !== null,
  }));
  if (!saved) { setFailed(true); return; }
  closeAssistant();
  if (window.location.hash !== '#inicio') window.location.hash = '#inicio';
  showToast('Plano pronto. Bom treino.', () => void run(() => undoAssistantPlan(repository), 'Plano anterior restaurado.'));
 };

 let content: ReactNode;
 const missingSafety = step === 'safety' && !selected.length;
 if (step === 'safety') content = <>
  <p className="muted">Marque todas as que valerem. Essa resposta só ajusta o plano e não é guardada.</p>
  <SafetyFields selected={selected} onToggle={option => { setSelected(current => toggleSafetyAnswer(current, option)); setCleared(false); }} />
 </>;
 if (step === 'body') content = <>
  <BodyFields body={body} errors={errors} tried={tried} onChange={patch => { setBody(previous => ({ ...previous, ...patch })); setCleared(false); }} />
  <fieldset>
   <legend className="as-legend">Objetivo para a dieta (opcional)</legend>
   <Choice name="objetivo-manual" checked={goal === null} onChange={() => setGoal(null)}>Manter as metas atuais</Choice>
   {GOALS.map(([key, label]) => <Choice key={key} name="objetivo-manual" checked={goal === key} onChange={() => setGoal(key)}>{label}</Choice>)}
  </fieldset>
 </>;
 if (step === 'blocked' && blocked) content = <p>{BLOCKED[blocked]}</p>;
 if (step === 'warnings') content = <>
  <ul className="as-warn">{safeguards?.warnings.map(warning => <li key={warning}><Icon name="info" size={18} />{WARN[warning]}</li>)}</ul>
  {safeguards?.requiresClearance ? <Choice name="liberacao" type="checkbox" checked={cleared} onChange={() => setCleared(value => !value)}>{CLEARANCE_TEXT}</Choice> : null}
 </>;
 if (step === 'level') content = <>
  <fieldset>
   <legend className="as-legend">Há quanto tempo você treina musculação?</legend>
   {EXPS.map(([key, label]) => <Choice key={key} name="experiencia-manual" checked={experience === key} onChange={() => setExperience(key)}>{label}</Choice>)}
  </fieldset>
  <fieldset>
   <legend className="as-legend">Quanto tempo você tem por treino?</legend>
   {DURS.filter(([key]) => safeguards?.durations.includes(key)).map(([key, label]) =>
    <Choice key={key} name="tempo-manual" checked={time === key} onChange={() => setDuration(key)}>{label}</Choice>)}
  </fieldset>
 </>;
 if (step === 'days' && draft && safeguards) content = <fieldset aria-labelledby="as-h" className="as-row">
  {DAYS_OPTIONS.filter(n => n <= safeguards.maxDays).map(n => <Choice key={n} name="dias-manual" checked={draft.days.length === n} onChange={() => setDraft(resizeManualDraft(draft, n))}>{n}<span className="visually-hidden"> dias</span></Choice>)}
 </fieldset>;
 if (step === 'names' && draft) content = draft.days.map((day, index) => <fieldset key={index} className="manual-day">
  <legend className="as-legend">Treino {index + 1}</legend>
  <div className="as-field">
   <label htmlFor={`manual-name-${index}`}>Nome do treino {index + 1}</label>
   <input id={`manual-name-${index}`} maxLength={MANUAL_DAY_NAME_MAX} value={day.name}
    aria-invalid={tried && !!draftErrors?.names[index] || undefined}
    aria-describedby={tried && draftErrors?.names[index] ? `manual-name-error-${index}` : undefined}
    onChange={event => setDraft(updateManualDay(draft, index, { name: event.target.value }))} />
   {tried && draftErrors?.names[index] ? <p className="in-error" id={`manual-name-error-${index}`}>{draftErrors.names[index]}</p> : null}
  </div>
  <div className="as-field">
   <label htmlFor={`manual-type-${index}`}>Tipo do treino {index + 1}</label>
   <select id={`manual-type-${index}`} value={day.type}
    onChange={event => setDraft(updateManualDay(draft, index, { type: event.target.value as ManualDayType }))}>
    {Object.entries(MANUAL_DAY_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
   </select>
  </div>
 </fieldset>);
 if (editingExercises && draft) content = <>
  <DaySelector draft={draft} active={activeDay} onChange={setActiveDay} />
  {step === 'pick' ? <PickExercises draft={draft} day={activeDay} catalog={catalog} available={available}
   onAdd={id => setDraft(addManualExercise(draft, activeDay, id, available))}
   onRemove={index => setDraft(removeManualExercise(draft, activeDay, index))} /> : null}
  {step === 'prescription' ? <EditPrescriptions draft={draft} day={activeDay} catalog={catalog}
   onSave={(index, sets, reps) => {
    const result = editManualPrescription(draft, activeDay, index, sets, reps);
    setDraft(result.draft);
    return result.errors;
   }} /> : null}
  {step === 'order' ? <OrderExercises draft={draft} day={activeDay} catalog={catalog}
   onMove={(from, to) => setDraft(moveManualExercise(draft, activeDay, from, activeDay, to))} /> : null}
 </>;
 if (step === 'review' && draft && feedback) content = <ManualReview draft={draft} catalog={catalog} feedback={feedback} />;

 return <div className="as manual" role="dialog" aria-modal="true" aria-labelledby="as-h" onKeyDown={event => {
  if (event.key === 'Escape') { event.preventDefault(); goBack(); }
 }}>
  <div className="as-top">
   <button type="button" className="as-link" onClick={goBack}><Icon name="voltar" size={20} />Voltar</button>
   {step === 'body' ? <button type="button" className="as-link" onClick={() => {
    setGoal(null); setCleared(false); afterBody(body, null);
   }}>Pular</button> : null}
  </div>
  <div className="as-body" key={step}>
   <h1 id="as-h" ref={heading} tabIndex={-1}>{TITLES[step]}</h1>
   {content}
  </div>
  {step !== 'blocked' ? <div className="as-foot">
   {editingExercises && feedback ? <VolumeSummary volume={feedback.volume} /> : null}
   {missingSafety ? <p className={tried ? 'in-error' : 'muted'} role={tried ? 'alert' : undefined}>Marque uma opção para continuar.</p> : null}
   {step === 'pick' && tried && draftErrors?.exercises[activeDay] ? <p className="in-error" role="alert">{draftErrors.exercises[activeDay]}</p> : null}
   {step === 'review' ? <>
    {failed ? <p className="in-error" role="alert">{error}</p> : null}
    <button type="button" className="button block" disabled={busy} onClick={() => void apply()}>{busy ? 'Salvando…' : 'Aplicar plano'}</button>
   </> : <button type="button" className="button block" aria-disabled={missingSafety || (step === 'warnings' && safeguards?.requiresClearance && !cleared) || undefined} onClick={next}>Continuar</button>}
  </div> : null}
 </div>;
}
