import type { ReactNode } from 'react';
import type { SetEntry } from '../../../domain/workout';
import type { Placeholder } from '../../../domain/setPlaceholder';
import { Menu } from '../../../ui/Menu';
import { CheckDraw } from '../../../ui/motion';
import { useJustTurnedOn } from '../stagger';

type Items = Parameters<typeof Menu>[0]['items'];
type Props = {
 rows: SetEntry[]; active: number | null; exercise: string; kg: string | null; reps: string;
 hint: string | null; problem: string;
 placeholder: (i: number) => Placeholder; menu: (i: number) => Items;
 field: (i: number, field: 'kg' | 'reps', value: string) => void; toggle: (i: number) => void;
 extra: (i: number) => ReactNode;
};

function Mark({ done }: { done: boolean }) {
 const fresh = useJustTurnedOn(done);
 return <span className="r1-mark" aria-hidden="true">{done ? <CheckDraw play={fresh} size={18} /> : null}</span>;
}

export function Series({ rows, active, exercise, kg, reps, hint, problem, placeholder, menu, field, toggle, extra }: Props) {
 let work = 0, warm = 0;
 return <section className="r1-sets" aria-label={`Séries de ${exercise}`}>
  {hint ? <p className="r1-information r1-muted">{hint}</p> : null}
  <div className={`r1-series-row r1-labels r1-caption${kg ? '' : ' r1-no-kg'}`} aria-hidden="true"><span>Série</span>{kg ? <span>kg</span> : null}<span>{reps === 'Repetições' ? 'Reps' : reps}</span><span /></div>
  {rows.map((row, i) => {
   const isWarm = row.kind === 'warm';
   const n = isWarm ? ++warm : ++work;
   const name = isWarm ? `aquecimento ${n}` : `série ${n}`;
   const ph = placeholder(i);
   return <div key={i} className={`r1-set${row.skip ? ' r1-skipped' : row.done ? ' r1-done' : active === i ? ' r1-active' : ''}`} aria-current={active === i ? 'step' : undefined}>
    <div className={`r1-series-row${kg ? '' : ' r1-no-kg'}`}>
     <Menu className="r1-set-number" buttonClassName="r1-number num" label={`Opções ${isWarm ? 'do aquecimento' : 'da série'} ${n}`} trigger={isWarm ? 'A' : n} align="left" items={menu(i)} />
     {row.skip ? <span className="r1-skipped-label">pulada</span> : <>
      {kg ? <input className="num" inputMode="decimal" autoComplete="off" enterKeyHint="next" aria-label={`${kg}, ${name}`} value={row.kg} readOnly={row.done} placeholder={(ph.kg ?? ph.dica.kg).replace('.', ',')} onChange={e => field(i, 'kg', e.target.value)} /> : null}
      <input className="num" inputMode="numeric" autoComplete="off" enterKeyHint="done" aria-label={`${reps}, ${name}`} value={row.reps} readOnly={row.done} placeholder={ph.reps ?? ph.dica.reps} aria-invalid={Boolean(problem && !row.done && !row.reps && !ph.reps)} onChange={e => field(i, 'reps', e.target.value)} />
      <button type="button" className="r1-set-check" aria-label={`${isWarm ? 'Aquecimento' : 'Série'} ${n} concluída`} aria-pressed={row.done} onClick={() => toggle(i)}><Mark done={row.done} /></button>
     </>}
    </div>
    {extra(i)}
   </div>;
  })}
  {problem ? <p className="ex-problem" role="alert">{problem}</p> : null}
 </section>;
}
