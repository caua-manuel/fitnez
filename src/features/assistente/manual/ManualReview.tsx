import { manualPrescription, manualSchedule, MANUAL_DAY_TYPES, type ExerciseCatalog, type ManualDraft } from '../../../domain/manualPlan';
import { VOLUME_STATUS_LABEL, type ManualFeedback } from '../../../domain/manualFeedback';
import { Icon } from '../../../ui/icons';
import { SemanaTipo } from '../PlanResumo';

export function ManualReview({ draft, catalog, feedback }: { draft: ManualDraft; catalog: ExerciseCatalog; feedback: ManualFeedback }) {
 const sessions = Object.fromEntries(draft.days.map((day, index) => [String(index), { name: day.name.trim(), ex: [] }]));
 return <>
  <section className="as-block">
   <h2>Treinos da semana</h2>
   <SemanaTipo sched={manualSchedule(draft)} plan={{ sess: sessions }} />
  </section>
  {draft.days.map((day, index) => <section className="as-block" key={index}>
   <h2>{day.name.trim()}</h2>
   <p className="muted">{MANUAL_DAY_TYPES[day.type]}</p>
   <ol className="manual-review-exercises">
    {day.exercises.map(item => {
     const exercise = manualPrescription(draft, item, catalog);
     return <li key={item.key}><strong>{exercise.n}</strong>
      <small className="muted">{exercise.s.join(' / ')} séries · {exercise.r.join(' / ')} repetições</small>
     </li>;
    })}
   </ol>
  </section>)}
  <section className="as-block">
   <h2>Volume semanal</h2>
   <p className="muted">Séries do primeiro bloco.</p>
   <table className="manual-volume">
    <thead><tr><th scope="col">Grupo</th><th scope="col">Séries</th><th scope="col">Faixa</th><th scope="col">Situação</th></tr></thead>
    <tbody>{feedback.volume.map(row => <tr key={row.group}>
     <th scope="row">{row.label}</th><td>{row.sets}</td><td>{row.min}–{row.max}</td>
     <td><span className={`manual-volume-${row.status}`}>{VOLUME_STATUS_LABEL[row.status]}</span></td>
    </tr>)}</tbody>
   </table>
  </section>
  {feedback.warnings.length ? <section className="as-block">
   <h2>Avisos</h2>
   <ul className="as-warn">{feedback.warnings.map((warning, index) =>
    <li key={`${warning.kind}-${index}`}><Icon name="info" size={18} />{warning.text}</li>)}</ul>
  </section> : null}
 </>;
}
