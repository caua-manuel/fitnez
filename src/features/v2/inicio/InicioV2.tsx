import { lazy, Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import type { DayRecord, StateV3 } from '../../../application/repository';
import { addDays, mondayOf, phaseOf, rirSequence, type DayIso } from '../../../domain/calendar';
import { activityFor, type Activity } from '../../../domain/dayActivity';
import { treinoDaRotina } from '../../../domain/divisoes';
import { adiadoTexto, motivoDaSugestao, esporteDeHoje, sugerirTreino, sugestaoDeHoje, type Adiado } from '../../../domain/sugestao';
import { dataDoTopo, gruposDoTreino, saudacao } from '../../../domain/inicioV2';
import { academiaMarcada, marcarEsporte, restaurarMarcacao, type EsporteKey } from '../../../domain/marcarAtividade';
import { semanasTexto } from '../../../domain/frango';
import { nomeDoEsporte, semPlanoMontado } from '../../../domain/metaSemana';
import { openAssistant } from '../../assistente/store';
import { inicioQueConta } from '../../../domain/planStart';
import { combinadoPara, diaFechado, responder, type Resposta } from '../../../domain/respostaDoDia';
import { diaRespondido } from '../../../domain/aberturas';
import { amanhaPrimeiro } from '../../../domain/proximaRefeicao';
import { FEEL_VALUES, feelAriaLabel, feelLegend } from '../../../domain/jiujitsu';
import { DIAS_LONGOS, diaDaSemana, minutosDoTreino, quandoFoiFeito, ultimoFeito } from '../../../domain/treinoV2';
import { FREE_SESSION_ID } from '../../../domain/weekStreak';
import { getWorkout, listWorkouts } from '../../../domain/workoutRecord';
import { Frango, type FrangoPose } from '../../../ui/Frango';
import { progressoDoFrango } from '../evolucao/progresso';
import { atividadesDoDia } from '../../../domain/semanaAtividades';
import { SuaSemana } from '../semana/SuaSemana';
import { FizOutraCoisa } from './FizOutraCoisa';
import { Amanha } from './Amanha';
import { ProximaRefeicao } from './ProximaRefeicao';
import { showToast } from '../../../ui/UndoToast';
import { Folha, Miniatura } from '../../../ui/v2/v2';
import { DataInicioSheet, useSetPlanStart } from '../../perfil/DataInicioSheet';
import { matchingOpen } from '../../treino/execucao/sessaoAberta';
import { freeExercises, todayIso } from '../../treino/util';
import './inicio-v2.css';

// Início do redesenho v2 (T2): nasce de html/r2/01-Inicio (dia de treino) e html/r2/02-InicioDescanso.
// Só o que está no desenho; o que o Início antigo tinha a mais está em "Funções sem lugar" (RELATORIO-T2).

export interface Atualizacao { aplicar: () => void; ocupado: boolean }

const SETA = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const ddmm = (d: DayIso) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

const AvisosPausados = import.meta.env.VITE_PUSH_URL && import.meta.env.VITE_PUSH_PUBLIC_KEY ? lazy(() => import('./AvisosPausados')) : null;

// ---------- topo, atualização e semana ----------
function Topo({ hoje, titulo }: { hoje: DayIso; titulo: string }) {
 return <div className="ini-topo">
  <div className="ini-topo-texto"><span className="ini-data">{dataDoTopo(hoje)}</span><h1 className="ini-h1">{titulo}</h1></div>
 </div>;
}

function FaixaAtualizacao({ atualizacao }: { atualizacao: Atualizacao }) {
 return <div className="ini-atualizar" role="status">
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v8M8 11l4 4 4-4" /></svg>
  <span className="ini-atualizar-texto"><span className="ini-atualizar-t">Atualização disponível</span><span className="ini-atualizar-s">Leva 2 segundos. Seus dados ficam.</span></span>
  <button type="button" disabled={atualizacao.ocupado} onClick={atualizacao.aplicar}>Atualizar</button>
 </div>;
}

// ---------- cartão Hoje ----------
function Cartao({ chip, titulo, linhas, acao, arte, children, rotulo }: { chip: string; titulo: string; linhas: readonly string[]; acao?: ReactNode; arte: ReactNode; children?: ReactNode; rotulo: string }) {
 return <section className="ini-card ini-hoje" aria-label={rotulo}>
  <div className="ini-hoje-texto">
   <span className="ini-chip">{chip}</span>
   <h2 className="ini-hoje-nome">{titulo}</h2>
   {linhas.filter(Boolean).map(l => <span key={l} className="ini-linha">{l}</span>)}
   {children}
   {acao}
  </div>
  <div className="ini-arte">{arte}</div>
 </section>;
}

function CartaoTreino({ state, id, dia, primeiroDoPlano, onComecarPlano, sugestao }: { state: StateV3; id: string; dia: DayIso; primeiroDoPlano?: boolean; onComecarPlano?: () => void;
 /** "E hoje?" (issue #24): o motivo da sugestão e a troca. */ sugestao?: { dias: number | null; adiado: Adiado | null; trocar: () => void; naoHoje: ReactNode } }) {
 const plan = state.catalog.plan;
 const livre = id === FREE_SESSION_ID;
 const sess = livre ? null : plan.sess[id];
 if (!livre && !sess) return <section className="ini-card ini-hoje" aria-label="Hoje"><div className="ini-hoje-texto">
  <span className="ini-chip">Hoje</span><h2 className="ini-hoje-nome">Treino removido</h2>
  <span className="ini-linha">Este treino não existe mais no seu plano.</span>
  <a className="ini-botao" href={hrefFor({ tab: 'treino', view: 'lista' })}>Ver treinos</a>
 </div></section>;
 const ids = livre ? freeExercises(state, dia) : sess!.ex.filter(e => plan.ex[e]);
 const w = getWorkout(state.history.days[dia], id);
 // R2 seção 0.2: a mesma fonte da barra do treino aberto (exercício atual e "Continuar treino").
 const aberto = w?.status === 'partial' ? matchingOpen(id, dia) : null;
 const atual = aberto ? plan.ex[aberto.exId] : null;
 const min = livre ? null : minutosDoTreino(plan, id);
 const linha1 = [plural(ids.length, 'exercício', 'exercícios'), min ? `cerca de ${min} min` : ''].filter(Boolean).join(' · ');
 const linha2 = atual && aberto ? `Agora: ${atual.n} · exercício ${aberto.position} de ${aberto.total}` : livre ? '' : gruposDoTreino(plan, id);
 const executar = hrefFor({ tab: 'treino', view: 'executar', id, day: dia, ...(aberto?.picked ? { ex: aberto.picked } : {}) });
 const acao = onComecarPlano ? <button type="button" className="ini-botao" aria-haspopup="dialog" onClick={onComecarPlano}>Começar treino</button>
  : w?.status === 'done' ? <a className="ini-botao" href={hrefFor({ tab: 'treino', view: 'concluido', id, day: dia })}>Ver resultado</a>
  : <a className="ini-botao" href={executar}>{w?.status === 'partial' ? 'Continuar treino' : 'Começar treino'}</a>;
 const nome = livre ? 'Treino livre' : sess!.name;
 return <Cartao rotulo={nome} chip={w?.status === 'done' ? 'Feito' : primeiroDoPlano ? 'Primeiro treino' : sugestao ? 'E hoje?' : 'Hoje'} titulo={nome} linhas={[linha1, linha2]}
  acao={sugestao ? <>{acao}<div className="ini-respostas"><button type="button" aria-haspopup="dialog" onClick={sugestao.trocar}>Trocar</button>{sugestao.naoHoje}</div></> : acao}
  arte={<Frango pose={progressoDoFrango(state, todayIso()).estagio.pose} size={124} />}>
  {sugestao ? <p className="ini-motivo">{motivoDaSugestao(sugestao.dias)}</p> : null}
  {sugestao?.adiado ? <p className="ini-linha">{adiadoTexto(plan, sugestao.adiado)}</p> : null}
 </Cartao>;
}

// ---------- tela ----------
export default function InicioV2({ atualizacao }: { atualizacao: Atualizacao | null }) {
 const { state, commit } = useData();
 const [escolher, setEscolher] = useState<boolean | string>(false); // o texto é o treino sugerido, que não se repete na escolha
 // T5.1 f: antes do início do plano, "Começar treino" confirma o início nesta semana e abre o treino (`id`); sem treino, só confirma.
 const [confirmarInicio, setConfirmarInicio] = useState<{ id: string | null } | null>(null);
 const [reiniciar, setReiniciar] = useState(false);
 const setStart = useSetPlanStart();
 if (!state) return null;
 const hoje = todayIso();
 const plan = state.catalog.plan;
 const rec: DayRecord = state.history.days[hoje] ?? {};
 const semTreinos = semPlanoMontado(state.settings); // semana sem plano (issue #34): não há 12 semanas para contar
 const phase = semTreinos ? { kind: 'week' as const, weekday: diaDaSemana(hoje) } : phaseOf(state.settings.start, hoje, rirSequence(plan));
 const hojeIdx = diaDaSemana(hoje);
 const nome = (state.settings.profile?.name as string | undefined) ?? null;
 const treinosHoje = listWorkouts(rec).filter(w => w.sessionId === FREE_SESSION_ID || plan.sess[w.sessionId]);
 const gymAt = (i: number) => { const id = treinoDaRotina(state.settings.sched, i); return id && plan.sess[id] ? id : null; }; // fonte única (T5.2)

 const edit = (fn: (r: DayRecord) => void) => void commit((s: StateV3) => { fn(s.history.days[hoje] ?? (s.history.days[hoje] = {})); return s; });
 const marcar = (key: EsporteKey, on: boolean) => void commit((s: StateV3) => { s.history.days[hoje] = marcarEsporte(s.history.days[hoje], key, on); return s; });
 const desmarcar = (key: EsporteKey, texto: string) => {
  const antes = structuredClone(rec);
  marcar(key, false);
  showToast(texto, () => void commit((s: StateV3) => { s.history.days[hoje] = restaurarMarcacao(s.history.days[hoje], antes) ?? {}; return s; }));
 };
 // "Hoje não" (issue #25): resposta completa, com o mesmo tamanho das outras e sem mudar número nenhum.
 const dizer = (resp: Resposta) => void commit((s: StateV3) => { s.history.days[hoje] = responder(s.history.days[hoje], resp); return s; });
 const naoHoje = <button type="button" onClick={() => dizer('nao')}>Hoje não</button>;
 const combinado = combinadoPara(state.history.days, hoje);
 const quando = (id: string) => { const u = ultimoFeito(state.history.days, id); return u ? ` · ${quandoFoiFeito(u, hoje)}` : ''; };
 const outros = (exceto: string | null) => treinosHoje.filter(w => w.sessionId !== exceto).map(w => <CartaoTreino key={w.sessionId} state={state} id={w.sessionId} dia={hoje} />);

 let titulo = saudacao(nome);
 let noCartao: EsporteKey | null = null; // o esporte do cartão do dia não se repete em "Fiz outra coisa"
 let conteudo: ReactNode;
 if (phase.kind === 'pre') {
  const primeiro = gymAt(hojeIdx) ?? Array.from({ length: 7 }, (_, i) => gymAt(i)).find(Boolean) ?? plan.order.find(id => plan.sess[id]) ?? null;
  conteudo = primeiro ? <CartaoTreino state={state} id={primeiro} dia={hoje} primeiroDoPlano={!gymAt(hojeIdx)} onComecarPlano={() => setConfirmarInicio({ id: primeiro })} />
   : <section className="ini-card ini-hoje" aria-label="Plano"><div className="ini-hoje-texto"><span className="ini-chip">Plano</span><h2 className="ini-hoje-nome">Seu plano ainda não tem treinos</h2>
    <button type="button" className="ini-botao" aria-haspopup="dialog" onClick={() => setConfirmarInicio({ id: null })}>Começar o plano hoje</button></div></section>;
 } else if (phase.kind === 'done') {
  const alcancadas = progressoDoFrango(state, hoje).semanas; // o fim depende da data; o texto, do que foi feito (issue #33)
  conteudo = <section className="ini-card ini-hoje" aria-label="Fim das 12 semanas"><div className="ini-hoje-texto">
   <span className="ini-chip">12 semanas</span><h2 className="ini-hoje-nome">O plano chegou ao fim</h2>
   <span className="ini-linha">{alcancadas ? `Você tem ${semanasTexto(alcancadas)}. ` : ''}Seus registros continuam guardados.</span>
   <button type="button" className="ini-botao" aria-haspopup="dialog" onClick={() => setReiniciar(true)}>Reiniciar o plano</button>
  </div><div className="ini-arte"><Frango pose={alcancadas ? 'comemorando' : 'acenando'} size={118} /></div></section>;
 } else {
  // O combinado na véspera vale mais do que a rotina (ADR 026).
  const esporte = esporteDeHoje(state, hoje), daRotina = activityFor({ sched: state.settings.sched, weekday: phase.weekday, override: rec.over, alt: plan.alt });
  const act: Activity = daRotina.kind === esporte ? daRotina : esporte === 'bjj' ? { kind: 'bjj', gi: false } : esporte === 'volei' ? { kind: 'volei' }
   : esporte === 'esporte' ? { kind: 'esporte', label: nomeDoEsporte(state.settings) } : daRotina.kind === 'gym' ? daRotina : { kind: 'rest' };
  if (diaFechado(state.history.days, hoje)) conteudo = <button type="button" className="ini-card ini-fechado" onClick={() => dizer('vou')}>
   <span className="ini-proximo-texto"><span className="ini-proximo-nome">Fechado. Até amanhã.</span><span className="ini-resumo-s">Mudou de ideia? Toque para reabrir.</span></span><Frango pose="descansando" size={56} /></button>;
  else if (act.kind === 'gym' || act.kind === 'rest') {
   // Issue #24: o treino não vem mais do dia da semana. O que já foi aberto ou feito hoje vem antes de qualquer sugestão.
   const sug = sugestaoDeHoje(state, hoje);
   if (semTreinos && academiaMarcada(rec)) conteudo = <section className="ini-card ini-fechado" aria-label="Hoje">
    <span className="ini-proximo-texto"><span className="ini-proximo-nome">Dia feito.</span><span className="ini-resumo-s">Academia marcada.</span></span><Frango pose="comemorando" size={56} /></section>;
   else if (treinosHoje.length) conteudo = outros(null);
   else if (atividadesDoDia(rec).length) conteudo = <button type="button" className="ini-card ini-fechado" aria-haspopup="dialog" onClick={() => setEscolher(true)}>
    <span className="ini-proximo-texto"><span className="ini-proximo-nome">Dia feito.</span><span className="ini-resumo-s">Quer treinar também? Toque para escolher.</span></span><Frango pose="comemorando" size={56} /></button>;
   else if (rec.over && plan.sess[rec.over]) conteudo = <CartaoTreino state={state} id={rec.over} dia={hoje} />;
   else if (sug.tipo === 'treino') conteudo = <CartaoTreino state={state} id={sug.id} dia={hoje} sugestao={{ dias: sug.dias, adiado: sug.adiado, trocar: () => setEscolher(sug.id), naoHoje }} />;
   else if (sug.tipo === 'sem-treinos') conteudo = <section className="ini-card ini-hoje" aria-label="Plano"><div className="ini-hoje-texto"><span className="ini-chip">E hoje?</span><h2 className="ini-hoje-nome">Marque o que você fizer</h2>
    <span className="ini-linha">Quer um treino pronto, com cargas e séries?</span>
    <div className="ini-respostas"><button type="button" onClick={() => semTreinos ? openAssistant('refazer') : void (window.location.hash = hrefFor({ tab: 'treino', view: 'divisoes' }))}>Montar um treino</button>{naoHoje}</div></div></section>;
   else if (sug.tipo === 'pernas') conteudo = <section className="ini-card ini-hoje" aria-label="Hoje, sem academia"><div className="ini-hoje-texto">
    <span className="ini-chip">E hoje?</span><h2 className="ini-hoje-nome">Hoje, sem academia</h2><span className="ini-linha">{adiadoTexto(plan, sug.adiado)}</span>
    <div className="ini-respostas"><button type="button" aria-haspopup="dialog" onClick={() => setEscolher(true)}>Treinar hoje</button>{naoHoje}</div></div><div className="ini-arte"><Frango pose="descansando" size={118} /></div></section>;
   else {
    titulo = 'Dia de recarregar';
    let proximo: { dia: number; id: string } | null = null;
    for (let n = 1; n <= 7 && !proximo; n++) { const d = addDays(hoje, n); const id = gymAt(diaDaSemana(d)); if (id && phaseOf(state.settings.start, d, rirSequence(plan)).kind === 'week') { const s = sugerirTreino({ plan, sched: state.settings.sched, days: state.history.days, today: d, inicio: inicioQueConta(state.settings, hoje) }); proximo = { dia: diaDaSemana(d), id: s.tipo === 'treino' ? s.id : id }; } }
    const prox = proximo ? plan.sess[proximo.id]! : null;
    const primeiroEx = prox?.ex.find(e => plan.ex[e]);
    conteudo = <>
     <section className="ini-card ini-descanso" aria-label="Hoje é dia de descanso">
      <div className="ini-descanso-arte"><Frango pose="descansando" size={150} alt="Frango dormindo tranquilo" /></div>
      <h2>Hoje é dia de descanso</h2>
      <p>Recuperar também faz parte do plano.</p>
      <div className="ini-respostas"><button type="button" aria-haspopup="dialog" onClick={() => setEscolher(true)}>Treinar hoje</button>{naoHoje}</div>
     </section>
     {proximo && prox ? <a className="ini-card ini-proximo" href={hrefFor({ tab: 'treino', view: 'detalhe', id: proximo.id })}>
      <span className="ini-proximo-arte">{primeiroEx ? <Miniatura id={primeiroEx} ex={plan.ex[primeiroEx]} size={44} raio={14} /> : null}</span>
      <span className="ini-proximo-texto"><span className="ini-resumo-k">{DIAS_LONGOS[proximo.dia]}</span><span className="ini-proximo-nome">{prox.name} · {plural(prox.ex.filter(e => plan.ex[e]).length, 'exercício', 'exercícios')}</span></span>
      {SETA}
     </a> : null}
    </>;
   }
  } else {
   const chave = act.kind;
   noCartao = chave;
   const feito = rec.acts?.[chave] === true;
   const nomeAt = chave === 'bjj' ? 'Jiu-jitsu' : chave === 'volei' ? 'Vôlei' : act.label;
   const pose: FrangoPose = chave === 'bjj' ? 'jiujitsu' : chave === 'volei' ? 'volei' : 'estagio-2';
   const botao = chave === 'bjj' ? 'Fiz a aula' : chave === 'volei' ? 'Joguei hoje' : 'Marcar como feito';
   const registrado = chave === 'bjj' ? 'Aula registrada.' : chave === 'volei' ? 'Jogo registrado.' : 'Atividade registrada.';
   const tirar = chave === 'bjj' ? ['Desmarcar aula', 'Aula desmarcada'] : chave === 'volei' ? ['Desmarcar jogo', 'Jogo desmarcado'] : ['Desmarcar atividade', 'Atividade desmarcada'];
   const alt = act.kind === 'volei' && act.altSessionId && plan.sess[act.altSessionId] && !getWorkout(rec, act.altSessionId) ? act.altSessionId : null;
   conteudo = <>
    <Cartao rotulo={nomeAt} chip={feito ? 'Feito' : combinado === chave ? 'Combinado' : 'Hoje'} titulo={nomeAt} linhas={[act.kind === 'bjj' && daRotina.kind === 'bjj' ? (act.gi ? 'Com kimono' : 'Sem kimono') : '']}
     arte={<Frango pose={pose} size={118} />}
     acao={feito ? <button type="button" className="ini-link" onClick={() => desmarcar(chave, tirar[1]!)}>{tirar[0]}</button> : <><button type="button" className="ini-botao" onClick={() => marcar(chave, true)}>{botao}</button><div className="ini-respostas"><button type="button" aria-haspopup="dialog" onClick={() => setEscolher(true)}>Trocar</button>{naoHoje}</div></>}>
     {feito ? <p className="ini-ok" role="status">{registrado}</p> : null}
     {feito && chave === 'bjj' ? <div className="ini-sensacao" role="group" aria-label="Como terminou">
      <span className="ini-linha">Como terminou ({feelLegend()})</span>
      <div className="ini-sensacao-botoes">{FEEL_VALUES.map(n => <button key={n} type="button" aria-label={feelAriaLabel(n)} aria-pressed={rec.feel === n} onClick={() => edit(r => { r.feel = n; })}>{n}</button>)}</div>
     </div> : null}
     {alt ? <a className="ini-link" href={hrefFor({ tab: 'treino', view: 'executar', id: alt, day: hoje })}>Sem jogo? Fazer {plan.sess[alt]!.name}</a> : null}
    </Cartao>
    {outros(null)}
   </>;
  }
 }

 const agora = new Date();
 const amanha = <Amanha key="amanha" state={state} hoje={hoje} />, refeicao = semTreinos ? null : <ProximaRefeicao key="refeicao" state={state} hoje={hoje} />;
 return <div className="ini-pagina">
  <div className="ini-brilho" aria-hidden="true" />
  <div className="ini">
   <Topo hoje={hoje} titulo={titulo} />
   {atualizacao ? <FaixaAtualizacao atualizacao={atualizacao} /> : null}
   {AvisosPausados && state.settings.notifications?.push?.code ? <Suspense fallback={null}><AvisosPausados state={state} hoje={hoje} /></Suspense> : null}
   <SuaSemana state={state} hoje={hoje} />
   {conteudo}
   <FizOutraCoisa state={state} hoje={hoje} noCartao={noCartao} />
   {amanhaPrimeiro({ respondido: diaRespondido(rec), minuto: agora.getHours() * 60 + agora.getMinutes() }) ? <>{amanha}{refeicao}</> : <>{refeicao}{amanha}</>}
  </div>
  {escolher ? <Folha titulo="Treinar hoje" onClose={() => setEscolher(false)}>
   <div className="ini-escolha">
    {plan.order.filter(id => plan.sess[id] && id !== escolher).map(id => <a key={id} className="ini-escolha-item" href={hrefFor({ tab: 'treino', view: 'executar', id, day: hoje })} onClick={() => setEscolher(false)}>
     <span className="ini-proximo-texto"><span className="ini-proximo-nome">{plan.sess[id]!.name}</span><span className="ini-resumo-s">{plural(plan.sess[id]!.ex.filter(e => plan.ex[e]).length, 'exercício', 'exercícios')}{quando(id)}</span></span>{SETA}
    </a>)}
    <a className="ini-escolha-item" href={hrefFor({ tab: 'treino', view: 'detalhe', id: FREE_SESSION_ID })} onClick={() => setEscolher(false)}>
     <span className="ini-proximo-texto"><span className="ini-proximo-nome">Treino livre</span><span className="ini-resumo-s">Você escolhe os exercícios</span></span>{SETA}
    </a>
   </div>
  </Folha> : null}
  {confirmarInicio ? <Folha titulo="Começar o plano nesta semana?" rotuloFechar="Cancelar" onClose={() => setConfirmarInicio(null)}
   rodape={<button type="button" className="v2-btn" onClick={() => void setStart(hoje).then(ok => {
    if (!ok) return;
    const id = confirmarInicio.id;
    setConfirmarInicio(null);
    if (id) window.location.hash = hrefFor({ tab: 'treino', view: 'executar', id, day: hoje });
   })}>{confirmarInicio.id ? 'Começar treino' : 'Começar o plano'}</button>}>
   <p className="v2-folha-texto">O plano passa a começar na segunda-feira, {ddmm(mondayOf(hoje))}. Hoje passa a ser o dia {hojeIdx + 1} da semana 1. Nenhum registro é apagado. Dá para mudar a data depois, em Perfil.</p>
  </Folha> : null}
  {reiniciar ? <DataInicioSheet today={hoje} onClose={() => setReiniciar(false)} /> : null}
 </div>;
}
