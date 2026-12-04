import type { Exercise } from '../../../application/repository';
import type { ExerciseStatus } from '../../../domain/sessionFlow';
import { Menu, type MenuItem } from '../../../ui/Menu';
import { Icon } from '../../../ui/icons';
import { Sheet } from '../../../ui/Sheet';
import { FotoExercicio } from './Elementos';

export type ItemTreino = { id: string; ex: Exercise; status: ExerciseStatus; summary: string };
const labels: Partial<Record<ExerciseStatus, string>> = { feito: 'Feito', depois: 'Depois', pulado: 'Pulado' };

type Props = {
 name: string; summary: string; items: ItemTreino[]; active: string; options: MenuItem[]; finish: boolean;
 close: () => void; select: (id: string) => void; unskip: (id: string) => void;
 skip: () => void; later: () => void; swap?: () => void; onFinish: () => void;
};

export function ListaTreino({ name, summary, items, active, options, finish, close, select, unskip, skip, later, swap, onFinish }: Props) {
 return <Sheet title={name} onClose={close} initialFocus="[data-r1-close]" className="r1-sheet r1-column r1-lista">
  <div className="r1-grip" aria-hidden="true" />
  <header className="r1-list-top r1-row r1-muted">
   <span>{summary}</span>
   <Menu label="Mais opções do treino" items={options} trigger={<Icon name="mais" size={20} />} buttonClassName="r1-round r1-unadorned" />
   <button type="button" className="r1-close r1-button-label r1-soft-brand" aria-label="Fechar lista e voltar ao exercício" onClick={close} data-r1-close>Fechar</button>
  </header>
  <ul className="r1-list" aria-label="Exercícios do treino">
   {items.map(({ id, ex, status, summary: detail }) => {
    const current = id === active;
    const label = current && status !== 'pulado' ? 'Agora' : labels[status];
    return <li key={id} className={`r1-ex-item r1-column r1-ex-${status.split(' ')[0]}${current ? ' r1-ex-current' : ''}`}>
     <button type="button" className="r1-ex-select r1-row r1-quiet-button" onClick={() => select(id)}>
      <FotoExercicio id={id} ex={ex} size={48} />
      <span className="r1-ex-detail r1-column"><strong>{ex.n}</strong><small className="r1-muted">{detail}</small></span>
      {label ? <span className={status === 'feito' ? 'r1-pill r1-lime' : 'r1-pill r1-soft-brand'}>{label}</span> : <Icon name="seta" size={16} />}
     </button>
     {status === 'pulado' ? <button type="button" className="r1-close r1-button-label r1-soft-brand" onClick={() => unskip(id)}>Desfazer</button> : current && status !== 'feito' ? <div className="r1-ex-options">
      <button type="button" className="r1-button-label" onClick={skip}>Pular</button><button type="button" className="r1-button-label" onClick={later}>Fazer depois</button>
      {swap ? <button type="button" className="r1-button-label" onClick={swap}>Trocar só hoje</button> : null}
     </div> : null}
    </li>;
   })}
  </ul>
  <footer className="r1-list-footer">
   {!finish ? <p id="r1-finish-help" className="r1-muted">Conclua ao menos uma série para concluir o treino.</p> : null}
   <button type="button" className="r1-action r1-outline" disabled={!finish} aria-describedby={finish ? undefined : 'r1-finish-help'} onClick={onFinish}>Concluir treino</button>
  </footer>
 </Sheet>;
}
