import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import type { DayRecord, StateV3 } from '../../../application/repository';
import { addDays, type DayIso } from '../../../domain/calendar';
import { academiaMarcada, desmarcarAcademia, marcarEsporte, marcarTreinoFeito, opcoesDeEsporte, restaurarMarcacao, type EsporteKey } from '../../../domain/marcarAtividade';
import { fazAcademia } from '../../../domain/metaSemana';
import { FREE_SESSION_ID } from '../../../domain/weekStreak';
import { isDone } from '../../../domain/workoutRecord';
import { showToast } from '../../../ui/UndoToast';
import { Folha, IconeV2 } from '../../../ui/v2/v2';

// "Fiz outra coisa" (issue #23): o que foi feito fora da agenda, hoje em 1 toque e ontem em 2.
export function FizOutraCoisa({ state, hoje, noCartao }: { state: StateV3; hoje: DayIso; /** Esporte que já tem botão no cartão do dia. */ noCartao: EsporteKey | null }) {
 const { commit } = useData();
 const [folha, setFolha] = useState(false);
 const ontem = addDays(hoje, -1);
 const titulo = state.catalog.plan.order.length ? 'Fiz outra coisa' : 'O que você fez hoje?';
 const { plan } = state.catalog;
 const esportes = opcoesDeEsporte(state.settings.sched, state.settings.semana);

 /** Grava um dia e oferece desfazer, que devolve o que a marcação mudou. */
 const gravar = (dia: DayIso, texto: string, fn: (rec: DayRecord | undefined) => DayRecord) => {
  const antes = state.history.days[dia] ? structuredClone(state.history.days[dia]) : undefined;
  void commit(s => { s.history.days[dia] = fn(s.history.days[dia]); return s; });
  showToast(texto, () => void commit(s => { const volta = restaurarMarcacao(s.history.days[dia], antes); if (volta) s.history.days[dia] = volta; else delete s.history.days[dia]; return s; }));
 };
 const alternar = (dia: DayIso, key: EsporteKey, nome: string) => {
  const on = state.history.days[dia]?.acts?.[key] !== true;
  gravar(dia, `${dia === hoje ? 'Hoje' : 'Ontem'}: ${nome}${on ? '' : ' desmarcado'}`, r => marcarEsporte(r, key, on));
 };
 // Sem treinos no plano, "Academia" é uma atividade como as outras (issue #34).
 const academia = !plan.order.some(id => plan.sess[id]) && fazAcademia(state.settings), fuiHoje = academiaMarcada(state.history.days[hoje]);
 const alternarAcademia = () => gravar(hoje, `Hoje: Academia${fuiHoje ? ' desmarcada' : ''}`, r => fuiHoje ? desmarcarAcademia(r) : marcarTreinoFeito(r, FREE_SESSION_ID, Date.now()));
 const feitoOntem = (id: string) => isDone(state.history.days[ontem], id);
 const treinos = [...plan.order.filter(id => plan.sess[id]).map(id => ({ id, nome: plan.sess[id]!.name })), { id: FREE_SESSION_ID, nome: academia ? 'Academia' : 'Treino livre' }];

 return <section className="ini-outra" aria-label={titulo}>
  <h2 className="ini-resumo-k">{titulo}</h2>
  <div className="ini-outra-botoes">
   {academia ? <button type="button" aria-pressed={fuiHoje} onClick={alternarAcademia}>{fuiHoje ? <IconeV2 nome="check" size={16} peso={3} /> : null}Academia</button> : null}
   {esportes.filter(e => e.key !== noCartao).map(e => { const on = state.history.days[hoje]?.acts?.[e.key] === true;
    return <button key={e.key} type="button" aria-pressed={on} onClick={() => alternar(hoje, e.key, e.nome)}>{on ? <IconeV2 nome="check" size={16} peso={3} /> : null}{e.nome}</button>; })}
   <button type="button" aria-haspopup="dialog" onClick={() => setFolha(true)}>Ontem…</button>
  </div>
  {folha ? <Folha titulo="O que você fez ontem?" onClose={() => setFolha(false)}>
   <div className="ini-escolha">
    {esportes.map(e => { const on = state.history.days[ontem]?.acts?.[e.key] === true;
     return <button key={e.key} type="button" className="ini-escolha-item" aria-pressed={on} onClick={() => { alternar(ontem, e.key, e.nome); setFolha(false); }}><span className="ini-proximo-nome">{e.nome}</span>{on ? <IconeV2 nome="check" size={18} peso={3} /> : null}</button>; })}
    {treinos.map(t => <button key={t.id} type="button" className="ini-escolha-item" disabled={feitoOntem(t.id)} onClick={() => { gravar(ontem, `Ontem: ${t.nome}`, r => marcarTreinoFeito(r, t.id, Date.now())); setFolha(false); }}>
     <span className="ini-proximo-nome">{t.nome}</span>{feitoOntem(t.id) ? <span className="ini-resumo-s">Feito</span> : null}</button>)}
   </div>
   <p className="v2-folha-texto">O treino entra como feito, sem séries nem cargas. A próxima carga sugerida não muda.</p>
  </Folha> : null}
 </section>;
}
