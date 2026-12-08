import { useState } from 'react';
import type { Exercise } from '../../../application/repository';
import { restRemaining, type SavedRest } from '../../../domain/restTimer';
import { Frango } from '../../../ui/Frango';
import { Sheet } from '../../../ui/Sheet';
import { clock, FotoExercicio, spoken, TopoExecucao } from './Elementos';

type Props = {
 rest: SavedRest; now: number; doneText: string; editable: boolean; editValue: string;
 next: { id: string; ex: Exercise; index: number; sets: number; suggestion: string } | null;
 after: string; list: () => void; minimize: () => void; advance: () => void; adjust: (delta: number) => void; restart: (sec: number) => void;
};

export function Descanso({ rest, now, doneText, editable, editValue, next, after, list, minimize, advance, adjust, restart }: Props) {
 const [input, setInput] = useState<string | null>(null);
 const left = restRemaining(rest.endsAt, now);
 const percent = left > 0 && rest.total ? Math.min(1, left / rest.total) : 1;
 const approx = left === rest.total ? left : Math.ceil(left / 15) * 15;
 const title = !left ? (next ? `Bora para a série ${next.index}` : 'Descanso terminou') : 'Descanso';
 return <div className="r1-screen r1-rest r1-glow">
  <TopoExecucao title={title} detail={doneText} onList={list} minimize={minimize} />
  <div className="r1-ring-wrap">
   <svg aria-hidden="true" width="280" height="280" viewBox="0 0 280 280" className="r1-ring" fill="none" strokeWidth="12" strokeLinecap="round">
    <circle cx="140" cy="140" r="126" className="r1-ring-track" />
    <circle cx="140" cy="140" r="126" pathLength="1" className="r1-ring-fill" strokeDasharray={`${percent} 1`} transform="rotate(-90 140 140)" />
   </svg>
   <div className="r1-time-center">
    <span className="r1-clock num" role="timer" aria-label={`${left ? 'Faltam' : 'Descanso terminou,'} ${spoken(Math.min(approx, rest.total))} de ${spoken(rest.total)}`}>{clock(left)}</span>
    {editable ? <button type="button" className="r1-total" onClick={() => setInput(editValue)}>de {clock(rest.total)}</button> : <span className="r1-total">de {clock(rest.total)}</span>}
   </div>
   <span className="r1-rest-frango"><Frango pose="cronometro" size={104} className="r1-art-image" /></span>
  </div>
  <div className="r1-rest-controls r1-three-columns">
   <button type="button" aria-label="Tirar 15 segundos" onClick={() => adjust(-15)}>−15 s</button>
   <button type="button" aria-label="Somar 15 segundos" onClick={() => adjust(15)}>+15 s</button>
   <button type="button" className="r1-soft-brand" aria-label="Pular descanso" onClick={advance}>Pular</button>
  </div>
  {next ? <section className="r1-next-card r1-card" aria-label="Próxima série">
   <span className="r1-caption">PRÓXIMA</span>
   <div className="r1-next-detail"><FotoExercicio id={next.id} ex={next.ex} size={56} second />
    <div><strong>Série {next.index} de {next.sets}</strong><small className="r1-muted">{next.ex.n}</small></div>
    <strong className="num">{next.suggestion}</strong>
   </div>
   <div className="r1-next-after r1-row r1-muted"><span>{after}</span><button type="button" className="r1-quiet-button r1-button-label" onClick={list}>Ver treino</button></div>
  </section> : null}
  <div className="r1-bottom"><button type="button" className="r1-action" onClick={advance}>{next ? `Começar série ${next.index} agora` : 'Voltar ao treino'}</button></div>
  {input !== null ? <Sheet title="Descanso (segundos)" onClose={() => setInput(null)} initialFocus="#r1-segundos" className="r1-sheet r1-column">
   <form onSubmit={e => { e.preventDefault(); const sec = Number(input); if (Number.isSafeInteger(sec) && sec > 0) { restart(sec); setInput(null); } }}>
    <label htmlFor="r1-segundos">Segundos</label><input id="r1-segundos" inputMode="numeric" value={input} onChange={e => setInput(e.target.value.replace(/\D/g, ''))} />
    <div className="sheet-actions"><button type="button" className="r1-action r1-outline" onClick={() => setInput(null)}>Cancelar</button><button type="submit" className="r1-action" disabled={!Number(input)}>Salvar</button></div>
   </form>
  </Sheet> : null}
 </div>;
}
