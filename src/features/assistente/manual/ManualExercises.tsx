import { useState } from 'react';
import seed from '../../../../data/plan.json';
import { exerciseFrames, exerciseImageId } from '../../../domain/exerciseImages';
import { BLOCKS, MAX_SETS, type DraftErrors, type DraftField } from '../../../domain/exerciseDraft';
import { GROUP_LABEL, MUSCLE_GROUPS, muscleGroupOf, type MuscleGroup } from '../../../domain/muscleGroups';
import { MANUAL_MAX_EXERCISES, manualPrescription, type ExerciseCatalog, type ManualDraft } from '../../../domain/manualPlan';
import { VOLUME_STATUS_LABEL, type ManualFeedback } from '../../../domain/manualFeedback';
import { Icon } from '../../../ui/icons';
import { Sheet } from '../../../ui/Sheet';
import { Thumb } from '../../../ui/Thumb';
import { Campo, Stepper } from '../../treino/Campos';
import { focusFirstInvalid } from '../../treino/Topo';
import { normalize } from '../../treino/util';

function Miniature({ id, group }: { id: string; group: MuscleGroup | null }) {
 const [failed, setFailed] = useState(false);
 const imageId = exerciseImageId(id);
 const file = Object.hasOwn(seed.plan.ex, imageId) ? exerciseFrames(id)[0] : undefined;
 if (!file || failed) return <Thumb kind="exercise" id={id} group={group ?? undefined} size={40} />;
 return <img className="manual-thumb" src={`${import.meta.env.BASE_URL}img/exercise/${file}`} alt="" width={40} height={40} loading="lazy" onError={() => setFailed(true)} />;
}

export function DaySelector({ draft, active, onChange }: { draft: ManualDraft; active: number; onChange: (index: number) => void }) {
 return <div className="as-field manual-filter">
  <label htmlFor="manual-active">Treino do dia</label>
  <select id="manual-active" value={active} onChange={event => onChange(Number(event.target.value))}>
   {draft.days.map((day, index) => <option key={index} value={index}>{day.name.trim()}</option>)}
  </select>
 </div>;
}

export function PickExercises({ draft, day, catalog, available, onAdd, onRemove }: {
 draft: ManualDraft; day: number; catalog: ExerciseCatalog; available: ExerciseCatalog;
 onAdd: (id: string) => void; onRemove: (index: number) => void;
}) {
 const [query, setQuery] = useState('');
 const [group, setGroup] = useState('');
 const chosen = draft.days[day].exercises;
 const atLimit = chosen.length >= MANUAL_MAX_EXERCISES;
 const text = normalize(query);
 const results = Object.entries(available).filter(([id, exercise]) =>
  (!group || muscleGroupOf(id, exercise) === group) && normalize(exercise.n).includes(text));

 return <>
  <section className="manual-selection" aria-label="Exercícios escolhidos">
   <h2>Escolhidos ({chosen.length} de {MANUAL_MAX_EXERCISES})</h2>
   {chosen.length ? <ul className="manual-list">
    {chosen.map((item, index) => {
     const name = catalog[item.sourceId]?.n ?? 'Exercício indisponível';
     return <li key={item.key} className="manual-row">
      <span>{name}</span>
      <button className="as-link" type="button" onClick={() => onRemove(index)} aria-label={`Remover ${name}`}>Remover</button>
     </li>;
    })}
   </ul> : <p className="muted">Escolha pelo menos um exercício.</p>}
  </section>
  <div className="tr-search manual-filter">
   <label htmlFor="manual-search" className="visually-hidden">Buscar exercício</label>
   <Icon name="busca" size={22} className="tr-search-icon" />
   <input id="manual-search" type="search" placeholder="Buscar exercício…" value={query} onChange={event => setQuery(event.target.value)} autoComplete="off" />
  </div>
  <div className="as-field manual-filter">
   <label htmlFor="manual-group">Grupo muscular</label>
   <select id="manual-group" value={group} onChange={event => setGroup(event.target.value)}>
    <option value="">Todos os grupos</option>
    {MUSCLE_GROUPS.map(id => <option key={id} value={id}>{GROUP_LABEL[id]}</option>)}
   </select>
  </div>
  {results.length ? <ul className="manual-results" aria-label="Exercícios da biblioteca">
   {results.map(([id, exercise]) => {
    const muscle = muscleGroupOf(id, exercise);
    return <li key={id}><button type="button" className="button secondary block" disabled={atLimit} aria-label={`Adicionar ${exercise.n}`} onClick={() => onAdd(id)}>
     <Miniature id={id} group={muscle} />
     <span><strong>{exercise.n}</strong>{muscle ? <small>{GROUP_LABEL[muscle]}</small> : null}</span>
     <Icon name="plus" size={18} />
    </button></li>;
   })}
  </ul> : <p className="muted" role="status">Nenhum exercício encontrado.</p>}
 </>;
}

function PrescriptionSheet({ draft, day, index, catalog, onSave, onClose }: {
 draft: ManualDraft; day: number; index: number; catalog: ExerciseCatalog;
 onSave: (sets: string[], reps: string[]) => DraftErrors; onClose: () => void;
}) {
 const exercise = manualPrescription(draft, draft.days[day].exercises[index], catalog);
 const [sets, setSets] = useState(() => exercise.s.map(String));
 const [reps, setReps] = useState(() => exercise.r);
 const [errors, setErrors] = useState<DraftErrors>({});
 return <Sheet title={exercise.n} onClose={onClose} initialFocus="#manual-sets-0">
  <form noValidate onSubmit={event => {
   event.preventDefault();
   const result = onSave(sets, reps);
   setErrors(result);
   if (Object.keys(result).length) focusFirstInvalid(); else onClose();
  }}>
   <div className="sheet-body">
    {BLOCKS.map((block, i) => {
     const setsError = errors[`sets${i}` as DraftField];
     return <fieldset key={block.label} className="manual-prescription">
      <legend>{block.label} · {block.weeks}</legend>
      <div className="manual-prescription-row">
       <Campo id={`manual-sets-${i}`} label={`Séries do bloco ${i + 1}`} error={setsError}>{props =>
        <Stepper id={props.id} label={`séries do bloco ${i + 1}`} value={sets[i]} onChange={value => setSets(values => values.map((s, at) => at === i ? value : s))}
         min={1} max={MAX_SETS} invalid={!!setsError} describedBy={props['aria-describedby']} />}
       </Campo>
       <Campo id={`manual-reps-${i}`} label={`Repetições do bloco ${i + 1}`} error={errors[`reps${i}` as DraftField]}>{props =>
        <input {...props} type="text" value={reps[i]} onChange={event => setReps(values => values.map((r, at) => at === i ? event.target.value : r))} />}
       </Campo>
      </div>
     </fieldset>;
    })}
   </div>
   <div className="sheet-actions">
    <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
    <button type="submit" className="button">Salvar</button>
   </div>
  </form>
 </Sheet>;
}

export function EditPrescriptions({ draft, day, catalog, onSave }: {
 draft: ManualDraft; day: number; catalog: ExerciseCatalog;
 onSave: (index: number, sets: string[], reps: string[]) => DraftErrors;
}) {
 const [edit, setEdit] = useState<number | null>(null);
 return <>
  <ul className="manual-list" aria-label="Séries e repetições dos exercícios">
   {draft.days[day].exercises.map((item, i) => {
    const exercise = manualPrescription(draft, item, catalog);
    return <li key={item.key} className="manual-row">
     <div><h2>{exercise.n}</h2><p className="muted">{exercise.s.join(' / ')} séries · {exercise.r.join(' / ')}</p></div>
     <button type="button" className="as-link" aria-label={`Editar séries e repetições de ${exercise.n}`} onClick={() => setEdit(i)}>Editar</button>
    </li>;
   })}
  </ul>
  {edit !== null ? <PrescriptionSheet draft={draft} day={day} index={edit} catalog={catalog}
   onSave={(sets, reps) => onSave(edit, sets, reps)} onClose={() => setEdit(null)} /> : null}
 </>;
}

export function OrderExercises({ draft, day, catalog, onMove }: { draft: ManualDraft; day: number; catalog: ExerciseCatalog; onMove: (from: number, to: number) => void }) {
 const items = draft.days[day].exercises;
 const [announcement, setAnnouncement] = useState('');
 const focusMove = (key: number) => requestAnimationFrame(() =>
  document.querySelector<HTMLButtonElement>(`[data-manual-key="${key}"] button:not(:disabled)`)?.focus());
 const move = (from: number, to: number) => {
  if (from === to || to < 0 || to >= items.length) return;
  onMove(from, to);
  setAnnouncement(`${catalog[items[from].sourceId].n}, posição ${to + 1} de ${items.length}.`);
 };
 return <>
  <ol className="manual-list" aria-label="Ordem dos exercícios">
   {items.map((item, index) => {
    const name = catalog[item.sourceId].n;
    const moveByButton = (offset: number) => {
     const to = index + offset;
     move(index, to);
     if (to === 0 || to === items.length - 1) focusMove(item.key);
    };
    return <li className="manual-order" key={item.key} data-manual-key={item.key} data-manual-index={index}>
     <div className="manual-row">
      <h2>{name}</h2>
      <span className="manual-grip" aria-hidden="true" onPointerDown={event => {
       event.preventDefault();
       event.currentTarget.setPointerCapture(event.pointerId);
      }}
       onPointerUp={event => {
        const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-manual-index]');
        if (row) { move(index, Number(row.dataset.manualIndex)); focusMove(item.key); }
       }}><Icon name="mais" size={24} /></span>
     </div>
     <div className="manual-order-actions">
      <button type="button" className="button secondary" aria-label={`Subir ${name}`} disabled={index === 0} onClick={() => moveByButton(-1)}>Subir</button>
      <button type="button" className="button secondary" aria-label={`Descer ${name}`} disabled={index === items.length - 1} onClick={() => moveByButton(1)}>Descer</button>
     </div>
    </li>;
   })}
  </ol>
  <p className="visually-hidden" role="status">{announcement}</p>
 </>;
}

export function VolumeSummary({ volume }: Pick<ManualFeedback, 'volume'>) {
 const inRange = volume.filter(row => row.status === 'dentro').length;
 const absent = volume.filter(row => row.status === 'ausente').length;
 return <details className="manual-volume-preview">
  <summary className="muted"><span aria-live="polite">Volume semanal · {inRange} na faixa, {volume.length - inRange - absent} fora, {absent} ausentes</span></summary>
  <dl>{volume.map(row => <div key={row.group}><dt>{row.label}</dt>
   <dd><span className={`manual-volume-${row.status}`}>{row.sets} · {VOLUME_STATUS_LABEL[row.status]}</span></dd>
  </div>)}</dl>
 </details>;
}
