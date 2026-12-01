import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useData } from '../../../app/DataProvider';
import {
 DAYS_OPTIONS, answersFromStored, planBlockedReason, validateOnboardingAnswers,
 type DaysPerWeek, type Duration, type Experience, type Goal, type SafetyAnswer,
} from '../../../domain/onboarding';
import { MANUAL_DAY_NAME_MAX, MANUAL_DAY_TYPES, createManualDraft, resizeManualDraft, updateManualDay, type ManualDayType, type ManualDraft } from '../../../domain/manualPlan';
import { manualSafety } from '../../../domain/manualSafety';
import { Icon } from '../../../ui/icons';
import { BodyFields, Choice, DURS, EXPS, GOALS, SafetyFields, toggleSafetyAnswer, type Body } from '../AssistantFields';
import { BLOCKED, BLOCKED_TITLE, CLEARANCE_TEXT, WARN } from '../assistantText';
import './manual.css';

type Step = 'safety' | 'body' | 'blocked' | 'warnings' | 'level' | 'days' | 'names';
const EMPTY_BODY: Body = { age: '', heightCm: '', weightKg: '' };
const TITLES: Record<Step, string> = {
 safety: 'Alguma destas situações vale para você?',
 body: 'Seus dados para a dieta',
 blocked: BLOCKED_TITLE,
 warnings: 'Antes de continuar',
 level: 'Seu nível e seu tempo',
 days: 'Quantos dias por semana você pode fazer musculação?',
 names: 'Nome e tipo de cada dia',
};

export default function ManualPlan({ onExit, backRef }: { onExit: () => void; backRef: RefObject<(() => boolean) | null> }) {
 const { state } = useData();
 const [base] = useState(() => ({ ...answersFromStored(state?.settings.onboarding), activities: [], food: undefined }));
 const [step, setStep] = useState<Step>('safety');
 const [selected, setSelected] = useState<SafetyAnswer[]>([]);
 const [body, setBody] = useState<Body>(EMPTY_BODY);
 const [goal, setGoal] = useState<Goal | null>(null);
 const [cleared, setCleared] = useState(false);
 const [experience, setExperience] = useState<Experience>(base.experience);
 const [duration, setDuration] = useState<Duration>(base.duration);
 const [draft, setDraft] = useState<ManualDraft | null>(null);
 const [tried, setTried] = useState(false);
 const heading = useRef<HTMLHeadingElement>(null);
 const choice = { ...base, safety: selected, goal: goal ?? base.goal, experience, duration };
 const checked = validateOnboardingAnswers({ ...choice, body });
 const errors = checked.ok ? {} : checked.errors;
 const safeguards = checked.ok ? manualSafety(checked.value) : null;
 const immediateBlock = planBlockedReason(choice);
 const blocked = immediateBlock ?? safeguards?.blocked;
 const needsWarnings = !!(safeguards?.warnings.length || safeguards?.requiresClearance);
 const time = safeguards && !safeguards.durations.includes(duration) ? 'medio' : duration;
 const go = (to: Step) => { setTried(false); setStep(to); };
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
    onChange={event => setDraft(updateManualDay(draft, index, { name: event.target.value }))} />
  </div>
  <div className="as-field">
   <label htmlFor={`manual-type-${index}`}>Tipo do treino {index + 1}</label>
   <select id={`manual-type-${index}`} value={day.type}
    onChange={event => setDraft(updateManualDay(draft, index, { type: event.target.value as ManualDayType }))}>
    {Object.entries(MANUAL_DAY_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
   </select>
  </div>
 </fieldset>);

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
  {step !== 'blocked' && step !== 'names' ? <div className="as-foot">
   {missingSafety ? <p className={tried ? 'in-error' : 'muted'} role={tried ? 'alert' : undefined}>Marque uma opção para continuar.</p> : null}
   <button type="button" className="button block" aria-disabled={missingSafety || (step === 'warnings' && safeguards?.requiresClearance && !cleared) || undefined} onClick={next}>Continuar</button>
  </div> : null}
 </div>;
}
