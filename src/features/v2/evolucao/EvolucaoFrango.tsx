import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { ESTAGIOS, SEMANAS_DO_PLANO, semanaMostrada } from '../../../domain/frango';
import { resumoDaSemana, semanaDeAtividades } from '../../../domain/semanaAtividades';
import { Frango } from '../../../ui/Frango';
import { BotaoVoltar } from '../../../ui/v2/v2';
import { todayIso } from '../../treino/util';
import { progressoDoFrango } from './progresso';

/** Evolução do Frango (html/r4/02): semana do plano, a semana de atividades e a trilha dos 4 estágios. */
export function EvolucaoFrango() {
 const { state } = useData();
 if (!state) return null;
 const hoje = todayIso();
 const { semanas, estagio } = progressoDoFrango(state, hoje);
 const numeros: [string, string][] = [[resumoDaSemana(semanaDeAtividades({ days: state.history.days, today: hoje })), 'nesta semana'], [String(semanas), semanas === 1 ? 'semana cumprida' : 'semanas cumpridas']];
 return <div className="v2-pagina ev2">
  <div className="v2-tela ev2-tela">
   <div className="v2-topo"><BotaoVoltar href={hrefFor({ tab: 'evolucao' })} /><span className="v2-topo-titulo">Evolução do Frango</span><span className="v2-topo-espaco" /></div>
   <div className="ev2-col ev2-gap2">
    <h1 className="v2-h1 v2-h1-28">Semana {semanaMostrada(semanas)} de {SEMANAS_DO_PLANO}</h1>
    <span className="v2-sub">Cada semana com os treinos do plano feitos conta.</span>
   </div>
   <dl className="ev2-numeros">
    {numeros.map(([n, t]) => <div key={t} className="ev2-card ev2-numero"><dt className="ev2-mudo ev2-12">{t}</dt><dd className="num">{n}</dd></div>)}
   </dl>
   <ol className="ev2-trilha" aria-label="Estágios do Frango">
    {ESTAGIOS.map(e => {
     const aqui = e === estagio, bloqueado = e.desde > semanas;
     return <li key={e.pose} className={aqui ? 'ev2-card ev2-estagio aqui' : 'ev2-card ev2-estagio'} aria-current={aqui ? 'step' : undefined}>
      <span className="ev2-estagio-img"><Frango pose={e.pose} size={64} alt={e.nome} className={bloqueado ? 'bloqueado' : undefined} /></span>
      <span className="ev2-col ev2-cresce"><span className="ev2-16">{e.nome}</span><span className="ev2-mudo ev2-12">{bloqueado ? 'Ainda bloqueado' : e.desde === 0 ? 'Semana 1' : `${e.desde} semanas`}</span></span>
      {aqui ? <span className="ev2-selo aqui">Você está aqui</span> : bloqueado ? <span className="ev2-mudo ev2-12 ev2-forte">Libera na semana {semanaMostrada(e.desde)}</span> : <span className="ev2-selo">Conquistado</span>}
     </li>;
    })}
   </ol>
   <p className="ev2-nota">Faltou um treino? Nada zera: o que você já fez continua contando.</p>
  </div>
 </div>;
}
