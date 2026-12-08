import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { E1RM_FOOTNOTE } from '../../../domain/records';
import { ehDoMes, quando, recordesDeCarga } from '../../../domain/recordesCarga';
import { Frango } from '../../../ui/Frango';
import { BotaoVoltar, Miniatura } from '../../../ui/v2/v2';
import { todayIso } from '../../treino/util';

const KG = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** Recordes (html/r4/03): o recorde de carga atual de cada exercício, do mais recente; "Novo" quando é deste mês. */
export function Recordes() {
 const { state } = useData();
 if (!state) return null;
 const hoje = todayIso();
 const plan = state.catalog.plan;
 const lista = recordesDeCarga(state.history.days, plan, hoje);
 const novos = lista.filter(r => ehDoMes(r, hoje)).length;
 return <div className="v2-pagina ev2">
  <div className="ev2-brilho ev2-brilho-pessego" aria-hidden="true" />
  <div className="v2-tela ev2-tela ev2-recordes-tela">
   <div className="v2-topo"><BotaoVoltar href={hrefFor({ tab: 'evolucao' })} /><h1 className="v2-topo-titulo">Recordes</h1><span className="v2-topo-espaco" /></div>
   <div className="ev2-heroi">
    <Frango pose="recorde" size={110} alt="Frango erguendo um troféu" />
    <p className="ev2-col"><span className="ev2-heroi-n">{novos} {novos === 1 ? 'novo' : 'novos'}</span><span className="ev2-mudo ev2-14">{novos === 1 ? 'recorde de carga este mês' : 'recordes de carga este mês'}</span></p>
   </div>
   {lista.length ? <ul className="ev2-lista" aria-label="Recordes de carga">
    {lista.map(r => <li key={r.exId} className="ev2-card ev2-recorde">
     <Miniatura id={r.exId} ex={plan.ex[r.exId]} size={48} raio={14} />
     <span className="ev2-col ev2-cresce">
      <span className="ev2-recorde-nome">{r.nome}{ehDoMes(r, hoje) ? <span className="ev2-novo">Novo</span> : null}</span>
      <span className="ev2-mudo ev2-12">{quando(r.dia, hoje)} · {r.reps} {r.reps === 1 ? 'repetição' : 'repetições'}</span>
     </span>
     <span className="ev2-col ev2-direita"><span className="ev2-recorde-kg num">{KG.format(r.kg)} kg</span><span className="ev2-ganho">+{KG.format(r.ganho)} kg</span></span>
    </li>)}
   </ul> : <p className="ev2-card ev2-vazio-card">Nenhum recorde ainda. Ele aparece quando você passa a maior carga de um exercício.</p>}
   <p className="ev2-mudo ev2-12 ev2-rodape-nota">{E1RM_FOOTNOTE}</p>
  </div>
 </div>;
}
