import type { ReactNode } from 'react';
import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { metaDaSemana, nomeDoEsporte } from '../../../domain/metaSemana';
import { resumoDaSemana, semanaDeAtividades, type Atividade } from '../../../domain/semanaAtividades';
import './sua-semana.css';

// Sua semana (ADR 024): 5 marcas, uma por dia com atividade. Usada no Início e no Treino concluído, sempre com a mesma conta.
// Os nomes ficam aqui: importar treinoV2 levaria o motor do assistente para a carga inicial (scripts/verify-build.ts).
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const nomeDoDia = (d: DayIso) => DIAS[new Date(`${d}T12:00:00Z`).getUTCDay()];
const svg = (d: ReactNode) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const ICONE: Record<Atividade, ReactNode> = {
 academia: svg(<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" />),
 jiu: svg(<><path d="M3 8h18v5H3z" /><path d="M10 8v5M14 8v5M10 13l-3 7M14 13l3 7" /></>),
 volei: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 12a13 13 0 0 1 8-4M12 12a13 13 0 0 1-1 9M12 12a13 13 0 0 1-7-6" /></>),
 esporte: svg(<path d="M13 3L5 14h6l-1 7 8-11h-6z" />),
};

export function SuaSemana({ state, hoje }: { state: StateV3; hoje: DayIso }) {
 const semana = semanaDeAtividades({ days: state.history.days, today: hoje, meta: metaDaSemana(state.settings, hoje) });
 // O nome do esporte ("Futebol", "Corrida") mora na rotina ou em "Sua semana"; o registro do dia guarda só que foi feito.
 const esporte = nomeDoEsporte(state.settings);
 const NOME: Record<Atividade, string> = { academia: 'Academia', jiu: 'Jiu-jitsu', volei: 'Vôlei', esporte };
 const vazias = Math.max(0, semana.meta - semana.feitos);
 return <section className="ss" aria-label="Sua semana">
  <div className="ss-topo"><h2>Sua semana</h2><span className="num">{resumoDaSemana(semana)}</span></div>
  <ol className="ss-marcas" style={{ gridTemplateColumns: `repeat(${Math.max(5, semana.meta)}, minmax(0, 1fr))` }} aria-label="Atividades da semana">
   {semana.dias.slice(0, semana.meta).map(d => <li key={d.day}>
    <span className="ss-bola feita" aria-hidden="true">{ICONE[d.atividades[0]!]}</span>
    <span className="ss-nome" aria-hidden="true">{NOME[d.atividades[0]!]}</span>
    <span className="visually-hidden">{nomeDoDia(d.day)}: {d.atividades.map(a => NOME[a]).join(' e ')}</span>
   </li>)}
   {Array.from({ length: vazias }, (_, i) => <li key={i} aria-hidden="true"><span className="ss-bola" /></li>)}
  </ol>
  {semana.completa ? <p className="ss-feita">Semana feita.</p> : null}
 </section>;
}
