import { useMemo, useRef, useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { FREE_SESSION_ID } from '../../../domain/weekStreak';
import { atividadeCurta } from '../../../domain/dayActivity';
import { muscleGroupOf, GROUP_LABEL } from '../../../domain/muscleGroups';
import {
 DIAS_LONGOS, FILTROS_BIBLIOTECA, LETRA_DIA, diaDaSemana, minutosDoTreino, naProximaVez, nomeCurto, passaFiltro, quandoFoiFeito, rascunhoProprio, sessaoDoDia, ultimoFeito,
 type FiltroBiblioteca,
} from '../../../domain/treinoV2';
import { treinoDeHoje } from '../../../domain/sugestao';
import { usePlanEditor } from '../../treino/planActions';
import { normalize, todayIso } from '../../treino/util';
import { ComoFazerSheet } from '../../treino/lazy';
import { Confirmar, IconeV2, MenuAcoes, Miniatura, Segmentado } from '../../../ui/v2/v2';
import { openAssistant } from '../../assistente/store';
import { catalogoDe, definirRascunho, limparEdicao, perfilDe } from './estado';
import { listWorkouts } from '../../../domain/workoutRecord';
import { inicioQueConta } from '../../../domain/planStart';

type Secao = 'plano' | 'biblioteca';
let ultimaSecao: Secao = 'plano';
const SECOES = [{ id: 'plano' as const, label: 'Meu plano' }, { id: 'biblioteca' as const, label: 'Biblioteca' }];
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Aba Treino (r2/04-MeusTreinos): a semana, um cartão por treino e os caminhos para montar. */
export function MeusTreinos() {
 const { state } = useData();
 const [secao, setSecao] = useState<Secao>(ultimaSecao);
 const busca = useRef<HTMLInputElement>(null);
 const escolher = (s: Secao) => { ultimaSecao = s; setSecao(s); };
 if (!state) return null;
 return <div className="v2-tela tm">
  <div className="tm-topo">
   <h1 className="v2-h1 v2-h1-34">Treino</h1>
   <button type="button" className="tm-busca" aria-label="Buscar exercício na biblioteca" onClick={() => { escolher('biblioteca'); requestAnimationFrame(() => busca.current?.focus()); }}><IconeV2 nome="busca" /></button>
  </div>
  <Segmentado rotulo="Seção" opcoes={SECOES} valor={secao} onChange={escolher} />
  {secao === 'plano' ? <MeuPlano /> : <BibliotecaExercicios busca={busca} />}
 </div>;
}

function MeuPlano() {
 const { state } = useData();
 const { duplicate, remove } = usePlanEditor();
 const [menu, setMenu] = useState<string | null>(null);
 const [apagar, setApagar] = useState<string | null>(null);
 if (!state) return null;
 const plan = state.catalog.plan, hoje = todayIso(), diaHoje = diaDaSemana(hoje);
 const sched = state.settings.sched;
 const dias = Array.from({ length: 7 }, (_, i) => { const id = sessaoDoDia(sched, i); return id && plan.sess[id] ? id : null; });
 const treinosNaSemana = dias.filter(Boolean).length;
 const idHoje = treinoDeHoje(state, hoje); // a mesma resposta do Início (issue #24)
 const ids = plan.order.filter(id => plan.sess[id]);
 const primeiroDia = inicioQueConta(state.settings, hoje);
 const feitoHoje = new Set(listWorkouts(state.history.days[hoje]).filter(w => w.status === 'done').map(w => w.sessionId));
 // T5.5: treino que caiu antes do início do plano nesta semana: "na próxima <dia>" em vez de "ainda não feito".
 const quando = (id: string) => { const ult = ultimoFeito(state.history.days, id); return ult ? quandoFoiFeito(ult, hoje) : naProximaVez(dias.flatMap((d, i) => d === id ? [i] : []), hoje, primeiroDia) ?? quandoFoiFeito(ult, hoje); };
 const criar = () => definirRascunho(rascunhoProprio(perfilDe(state)));
 const nomeMenu = menu ? plan.sess[menu]?.name ?? '' : '';
 return <>
  {ids.length === 0 && !dias.some((_, i) => atividadeCurta(sched[i])) ? null : <div className="tm-semana">
   <span className="tm-semana-rotulo">Sua semana · {plural(treinosNaSemana, 'treino', 'treinos')}</span>
   <div className="tm-dias">
    {dias.map((id, i) => { const at = id ? null : atividadeCurta(sched[i]); return <span key={i} className={`tm-dia${id ? ' tem' : at ? ' atividade' : ''}${i === diaHoje ? ' hoje' : ''}`} role="img" aria-label={`${DIAS_LONGOS[i]}: ${id ? plan.sess[id]!.name : at ? at.longo : 'sem treino'}`}>
     <span className="tm-dia-letra" aria-hidden="true">{LETRA_DIA[i]}</span><span className="tm-dia-nome" aria-hidden="true">{id ? nomeCurto(plan.sess[id]!.name) : at ? at.curto : '–'}</span>
    </span>; })}
   </div>
  </div>}
  {ids.map(id => {
   const s = plan.sess[id]!, eHoje = id === idHoje;
   const min = minutosDoTreino(plan, id);
   return <div key={id} className={`tm-card${eHoje ? ' hoje' : ''}`}>
    <a className="tm-card-link" href={hrefFor({ tab: 'treino', view: 'detalhe', id })}>
     <span className="tm-card-l1"><span className="tm-card-nome">{s.name}</span>{eHoje ? <span className="tm-hoje">{feitoHoje.has(id) ? 'Feito' : 'Hoje'}</span> : <span className="tm-quando">{quando(id)}</span>}</span>
     <span className="tm-card-l2">
      <span className="tm-minis">{s.ex.slice(0, 3).map(e => <Miniatura key={e} id={e} ex={plan.ex[e]} size={40} raio={12} classe="tm-mini" />)}</span>
      <span className="tm-card-info">{plural(s.ex.length, 'exercício', 'exercícios')}{min ? ` · ${min} min` : ''}</span>
     </span>
    </a>
    <button type="button" className="tm-mais" aria-label={`Mais opções de ${s.name}`} onClick={() => setMenu(id)}><span aria-hidden="true">⋮</span></button>
   </div>;
  })}
  {ids.length === 0 ? <div className="tm-card tm-comecar"><p className="tm-card-nome">Quer um plano de treino?</p><p>Responda algumas perguntas e receba os treinos prontos. Ou escolha outro caminho abaixo.</p><button type="button" className="v2-btn" onClick={() => openAssistant('refazer')}>Montar meu plano</button></div> : null}
  <a className="tm-card tm-divisoes" href={hrefFor({ tab: 'treino', view: 'divisoes' })}>
   <span className="tm-divisoes-texto">
    <span className="tm-card-nome">Divisões prontas</span>
    <span className="tm-card-info">Upper/Lower, Full body, PPL e mais</span>
    <span className="tm-divisoes-chips" aria-hidden="true"><span className="v2-chip v2-chip-soft">Upper / Lower</span><span className="v2-chip v2-chip-soft">Full body</span><span className="v2-chip v2-chip-soft">Push / Pull / Legs</span></span>
   </span>
   <span className="tm-seta" aria-hidden="true"><IconeV2 nome="direita" /></span>
  </a>
  <div className="tm-botoes">
   <a className="tm-livre" href={hrefFor({ tab: 'treino', view: 'detalhe', id: FREE_SESSION_ID })}>Treino livre</a>
   {ids.length ? <a className="tm-novo" href={hrefFor({ tab: 'treino', view: 'novo' })} onClick={() => limparEdicao(null)}>+ Novo treino</a> : <a className="tm-novo" href={hrefFor({ tab: 'treino', view: 'criar' })} onClick={criar}>Criar a minha</a>}
  </div>
  {ids.length ? <a className="tm-criar" href={hrefFor({ tab: 'treino', view: 'criar' })} onClick={criar}>Criar minha divisão</a> : null}
  {menu ? <MenuAcoes titulo={nomeMenu} onClose={() => setMenu(null)} acoes={[
   { label: 'Editar', onClick: () => { limparEdicao(menu); window.location.hash = hrefFor({ tab: 'treino', view: 'editar', id: menu }); } },
   { label: 'Duplicar', onClick: () => void duplicate(menu) },
   { label: 'Apagar', perigo: true, onClick: () => setApagar(menu) },
  ]} /> : null}
  {apagar ? <Confirmar titulo={`Apagar ${plan.sess[apagar]?.name ?? 'treino'}?`} confirmar="Apagar treino"
   texto="O treino sai do plano. O histórico dos dias em que você treinou fica guardado, e dá para desfazer logo depois."
   onConfirmar={() => void remove(apagar)} onClose={() => setApagar(null)} /> : null}
 </>;
}

/** Segmento "Biblioteca": os exercícios do app, com busca e filtro (só consulta). */
function BibliotecaExercicios({ busca }: { busca: React.RefObject<HTMLInputElement | null> }) {
 const { state } = useData();
 const [texto, setTexto] = useState('');
 const [filtro, setFiltro] = useState<FiltroBiblioteca>('Todos');
 const [guia, setGuia] = useState<string | null>(null);
 const catalogo = useMemo(() => state ? catalogoDe(state) : {}, [state]);
 const vistos = new Set<string>();
 const ids = Object.keys(catalogo).filter(id => {
  const ex = catalogo[id]!, nome = normalize(ex.n);
  if (vistos.has(nome)) return false;
  vistos.add(nome);
  return passaFiltro(muscleGroupOf(id, ex), filtro) && (!texto || nome.includes(normalize(texto)));
 });
 return <>
  <label className="bib-busca"><IconeV2 nome="busca" size={18} /><span className="visually-hidden">Buscar exercício</span>
   <input ref={busca} type="search" placeholder="Buscar exercício" value={texto} onChange={e => setTexto(e.target.value)} />
  </label>
  <div className="bib-filtros" role="group" aria-label="Filtrar por grupo">
   {FILTROS_BIBLIOTECA.map(f => <button key={f} type="button" aria-pressed={f === filtro} onClick={() => setFiltro(f)}>{f}</button>)}
  </div>
  {ids.length ? <div className="bib-grade">
   {ids.map(id => { const ex = catalogo[id]!, g = muscleGroupOf(id, ex); return <button key={id} type="button" className="bib-item" aria-haspopup="dialog" onClick={() => setGuia(id)}>
    <Miniatura id={id} ex={ex} size={96} raio={14} classe="bib-foto" />
    <span className="bib-texto"><span className="bib-nome">{ex.n}</span><span className="bib-grupo">{g ? GROUP_LABEL[g] : 'Exercício'}</span></span>
   </button>; })}
  </div> : <p className="tm-vazio">Nenhum exercício encontrado.</p>}
  {guia && catalogo[guia] ? <ComoFazerSheet exId={guia} name={catalogo[guia]!.n} group={muscleGroupOf(guia, catalogo[guia]!) ?? undefined} onClose={() => setGuia(null)} /> : null}
 </>;
}
