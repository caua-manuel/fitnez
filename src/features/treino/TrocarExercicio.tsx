import { useLayoutEffect, useRef, useState } from 'react';
import type { Exercise } from '../../application/repository';
import { muscleGroupOf } from '../../domain/muscleGroups';
import { NO_SWAP_TEXT } from '../../domain/swap';
import { Sheet } from '../../ui/Sheet';
import { Thumb } from '../../ui/Thumb';

export function TrocarExercicio({ title, catalog, options, extras, swapped, onSwap, onClose }: {
 title: string; catalog: Readonly<Record<string, Exercise>>;
 options: string[]; extras: string[]; swapped: boolean;
 onSwap: (id: string | null) => void; onClose: () => void;
}) {
 const [showMore, setShowMore] = useState(false);
 const first = useRef<HTMLButtonElement>(null);
 const more = useRef<HTMLButtonElement>(null);
 const returnFocus = useRef(false);
 useLayoutEffect(() => {
  if (showMore) first.current?.focus();
  else if (returnFocus.current) more.current?.focus();
 }, [showMore]);
 const choices = showMore ? extras : options;

 return <Sheet title={title} className="ex-tap" onClose={onClose} initialFocus=".sw-list button">
  <div className="sheet-body">
   {choices.length === 0 ? (extras.length ? null : <p>{NO_SWAP_TEXT}</p>) : <ul className="sw-list">
    {choices.map((id, index) => {
     const exercise = catalog[id]!;
     return <li key={id}><button ref={showMore && index === 0 ? first : undefined} type="button" className="button secondary block" onClick={() => onSwap(id)}>
      {showMore ? <Thumb kind="exercise" id={id} group={muscleGroupOf(id, exercise) ?? undefined} size={32} /> : null}{exercise.n}
     </button></li>;
    })}
   </ul>}
   <p className="muted ev-hint">A troca vale só para hoje; o plano não muda.</p>
   {!showMore && extras.length > 0 ? <button ref={more} type="button" className="button secondary block" onClick={() => setShowMore(true)}>Ver mais do mesmo grupo</button> : null}
  </div>
  <div className="sheet-actions">
   {showMore ? <button type="button" className="button secondary" onClick={() => { returnFocus.current = true; setShowMore(false); }}>Voltar</button> : null}
   {swapped ? <button type="button" className="button secondary" onClick={() => onSwap(null)}>Voltar ao original</button> : null}
   <button type="button" className="button secondary" onClick={onClose}>Fechar</button>
  </div>
 </Sheet>;
}
