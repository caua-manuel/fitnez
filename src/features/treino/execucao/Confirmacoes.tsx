import { Sheet } from '../../../ui/Sheet';

export function ConcluirTreino({ done, total, entries, back, finish }: {
 done: number; total: number; entries: { exId: string; name: string; reason: string }[]; back: () => void; finish: () => void;
}) {
 return <Sheet title="Concluir o treino?" onClose={back} initialFocus="[data-back]" className="r1-sheet r1-column r1-confirm">
  <div className="r1-grip" aria-hidden="true" />
  <p>Você fez {done} de {total} exercícios. O que faltou fica registrado como pulado; o seu plano não muda.</p>
  <ul className="r1-pending r1-card">{entries.map(({ exId, name, reason }) => <li key={exId}><span>{name}</span><span className={reason === 'ficou para depois' ? 'r1-pending-later' : 'r1-muted'}>{reason}</span></li>)}</ul>
  <div className="r1-confirm-actions">
   <button type="button" className="r1-action" onClick={back} data-back>Voltar e terminar</button>
   <button type="button" className="r1-action r1-outline" onClick={finish}>Concluir assim mesmo</button>
  </div>
 </Sheet>;
}

export function CancelarTreino({ back, cancel }: { back: () => void; cancel: () => void }) {
 return <Sheet title="Cancelar o treino de hoje?" onClose={back} initialFocus="[data-back]" className="r1-sheet r1-column r1-confirm">
  <div className="r1-grip" aria-hidden="true" />
  <p>Os valores digitados serão descartados.</p>
  <div className="r1-confirm-actions">
   <button type="button" className="r1-action r1-outline" onClick={back} data-back>Continuar treinando</button>
   <button type="button" className="r1-action r1-danger" onClick={cancel}>Cancelar treino</button>
  </div>
 </Sheet>;
}
