import { useData } from '../../../app/DataProvider';
import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { combinar, opcoesDeAmanha } from '../../../domain/respostaDoDia';
import { IconeV2 } from '../../../ui/v2/v2';

/** "Amanhã" (issue #25): combinar o dia seguinte na véspera, em 1 toque. Não cumprir não gera aviso. */
export function Amanha({ state, hoje }: { state: StateV3; hoje: DayIso }) {
 const { commit } = useData();
 const escolha = state.history.days[hoje]?.amanha;
 return <section className="ini-outra" aria-label="Amanhã">
  <h2 className="ini-resumo-k">Amanhã</h2>
  <div className="ini-outra-botoes">
   {opcoesDeAmanha(state.settings.sched, state.settings.semana).map(o => <button key={o.key} type="button" aria-pressed={escolha === o.key} onClick={() => void commit(s => { s.history.days[hoje] = combinar(s.history.days[hoje], o.key); return s; })}>
    {escolha === o.key ? <IconeV2 nome="check" size={16} peso={3} /> : null}{o.nome}</button>)}
  </div>
 </section>;
}
