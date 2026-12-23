import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { ajustarExercicio, cargaTexto, concluirExercicio, desfazerExercicio, fizMais, passoDaCarga, passoDasRepeticoes, resumoDoExercicio } from '../../../domain/registroRapido';
import { restRemaining, type SavedRest } from '../../../domain/restTimer';
import { canFinish, pending, progress, queue } from '../../../domain/sessionFlow';
import { extraSwapOptions, setDaySwap, swapOptions } from '../../../domain/swap';
import { isLower, muscleGroupOf } from '../../../domain/muscleGroups';
import { isWarm, parseNumber, setsForWeek } from '../../../domain/workout';
import { getWorkout, removePartialWorkout, upsertWorkout } from '../../../domain/workoutRecord';
import { restEndHaptic } from '../../../pwa/haptics';
import { notifyRestEnd } from '../../../pwa/notifications';
import { useWakeLock } from '../../../pwa/wakeLock';
import { Icon } from '../../../ui/icons';
import { Folha, IconeV2, MenuAcoes } from '../../../ui/v2/v2';
import { ComoFazerSheet, HistoricoRapido } from '../lazy';
import { TrocarExercicio } from '../TrocarExercicio';
import { planWeek, todayIso } from '../util';
import { CancelarTreino, ConcluirTreino } from './Confirmacoes';
import { clock } from './Elementos';
import { DEFAULT_REST, dayExIds, exContext, fecharLinhas, gravarTreino, hasKgField, plannedSets, type Fluxo, type Linhas } from './registro';
import { elapsed, matchingOpen, readRest, writeOpen, writeRest } from './sessaoAberta';
import '../treino.css';
import './execucao.css';
import './modo-lista.css';

// Modo academia (issue #27, ADR 025): o treino inteiro numa lista, 1 toque por exercício. As linhas vêm sempre do registro
// salvo, então fechar o app no meio não perde nada. A gravação é a mesma do "série por série" (registro.ts).

function useAgora(ms: number) { const [t, set] = useState(Date.now); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, [ms]); return t; }
function Tempo({ inicio }: { inicio: number }) { return <>{elapsed(useAgora(1000) - inicio)}</>; }

/** Faixa do descanso: só aparece quando a pessoa pede e não cobre a lista. */
function Descansando({ rest, nome, fechar }: { rest: SavedRest; nome: string; fechar: () => void }) {
 const falta = restRemaining(rest.endsAt, useAgora(500)), avisou = useRef(falta === 0);
 useEffect(() => { if (falta > 0 || avisou.current) return; avisou.current = true; restEndHaptic(); void notifyRestEnd(nome).catch(() => undefined); }, [falta, nome]);
 return <div className="ml-descanso"><span>{falta ? 'Descanso' : 'Descanso terminou'}</span><strong className="num" role="timer">{clock(falta)}</strong><button type="button" onClick={fechar}>Fechar</button></div>;
}

export function ModoLista({ id, day: dayParam, serieASerie }: { id: string; day?: string; serieASerie: () => void }) {
 const { state, commit } = useData();
 const day = dayParam ?? todayIso();
 const [inicio] = useState(Date.now);
 const [ajuste, setAjuste] = useState<string | null>(null);
 const [folha, setFolha] = useState<{ tipo: 'guia' | 'historico' | 'trocar'; ex: string } | null>(null);
 const [menu, setMenu] = useState(false);
 const [fim, setFim] = useState<'concluir' | 'cancelar' | null>(null);
 const [rest, setRest] = useState<SavedRest | null>(() => { const r = readRest(id, day); return r.kind === 'ativo' ? r.rest : null; });
 const [ultimo, setUltimo] = useState<string | null>(null);
 const [anuncio, setAnuncio] = useState('');
 const [erro, setErro] = useState(false);
 const [saindo, setSaindo] = useState(false);
 useWakeLock(!saindo);

 const plan = state?.catalog.plan, sess = plan?.sess[id], dias = state?.history.days;
 const week = state ? planWeek(state, todayIso()) : 0;
 const dados = useMemo(() => {
  if (!state) return null;
  const rec = state.history.days[day], ids = dayExIds(state, id, day);
  const linhas: Linhas = Object.fromEntries(ids.map(e => {
   const salvas = rec?.log?.[e];
   return [e, salvas?.length ? salvas.map(r => ({ ...r, kg: String(r.kg ?? ''), reps: String(r.reps ?? ''), done: r.done === true })) as Linhas[string] : Array.from({ length: plannedSets(state, day, e, week) }, () => ({ kg: '', reps: '', done: false }))];
  }));
  const ctx = Object.fromEntries(ids.map(e => { const c = exContext(state, ids, e, day, week); return [e, { ex: state.catalog.plan.ex[e]!, week, suggestion: c.suggestion, previous: c.previous }]; }));
  return { ids, linhas, ctx };
 }, [state, id, day, week]);
 const treino = getWorkout(dias?.[day], id);
 const fluxo: Fluxo = { skipped: treino?.skipped ?? [], later: treino?.later ?? [] };
 const comeco = treino?.startedAt ?? inicio;

 // A barra "Voltar ao treino" e o cartão do Início mostram o próximo exercício da lista.
 const faltam = dados ? pending(dados.ids, dados.linhas, fluxo) : [];
 const proximo = faltam[0]?.exId ?? dados?.ids.at(-1);
 useEffect(() => {
  if (!dados || !proximo || saindo || day !== todayIso() || treino?.status === 'done') return;
  writeOpen({ id, day, exId: proximo, position: dados.ids.indexOf(proximo) + 1, total: dados.ids.length, series: 0, pausedAt: null, pausedMs: 0, restAlert: matchingOpen(id, day)?.restAlert });
 }, [dados, proximo, saindo, id, day, treino?.status]);

 if (!state || !plan || !dados) return null;
 if (!sess) return <section className="card"><p>Treino não encontrado.</p><a className="tr-back" href={hrefFor({ tab: 'treino', view: 'lista' })}>← Voltar aos treinos</a></section>;
 const { ids, linhas, ctx } = dados;
 if (!ids.length) return <section className="card"><div className="tr-empty-card"><strong>Este treino não tem exercícios.</strong><p className="muted">Adicione exercícios ao treino para poder executá-lo.</p><a className="button" href={hrefFor({ tab: 'treino', view: 'editar', id })}>Adicionar exercícios</a></div></section>;

 const salvar = async (rows: Linhas, flow = fluxo, finishedAt?: number) => {
  const ok = await commit(d => { d.history.days[day] = gravarTreino(d.history.days[day] ?? {}, { state, id, day, week, exIds: ids, rows, flow, startedAt: comeco, finishedAt }); return d; });
  setErro(!ok);
  return ok;
 };
 const semPulo = (e: string): Fluxo => ({ ...fluxo, skipped: fluxo.skipped.filter(x => x !== e) });
 const nome = (e: string) => plan.ex[e]?.n ?? 'Exercício';
 const tocar = (e: string) => {
  const rows = linhas[e]!;
  if (resumoDoExercicio(rows, ctx[e]!).feito) { void salvar({ ...linhas, [e]: desfazerExercicio(rows) }); setAnuncio(`${nome(e)}: desfeito.`); return; }
  const r = concluirExercicio(rows.map(s => s.skip ? { ...s, skip: undefined } : s), ctx[e]!);
  if (!r.ok) { setAjuste(e); return; } // sem histórico: pede o que foi feito, em vez de inventar
  setUltimo(e);
  void salvar({ ...linhas, [e]: r.rows.map(({ skip: _s, ...s }) => s) }, semPulo(e));
  setAnuncio(`${nome(e)}: feito.`);
 };
 const ajustar = (e: string, kg: string, reps: string) => { setAjuste(null); setUltimo(e); void salvar({ ...linhas, [e]: ajustarExercicio(linhas[e]!, kg, reps) }, semPulo(e)); setAnuncio(`${nome(e)}: feito.`); };
 const descansar = () => {
  const e = ultimo ?? ids[0]!, total = plan.ex[e]?.rest || DEFAULT_REST, r = { exId: e, endsAt: Date.now() + total * 1000, total };
  setRest(r); writeRest(id, day, r);
 };
 const fecharDescanso = () => { setRest(null); writeRest(id, day, null); };
 const limpar = () => { setSaindo(true); writeRest(id, day, null); if (matchingOpen(id, day)) writeOpen(null); };
 const concluir = async () => {
  setFim(null);
  const f = fecharLinhas(ids, linhas, fluxo);
  if (await salvar(f.rows, f.flow, Date.now())) { limpar(); window.location.hash = hrefFor({ tab: 'treino', view: 'concluido', id, day }); }
 };
 const cancelar = async () => {
  setFim(null);
  if (await commit(d => { const r = d.history.days[day]; if (r) d.history.days[day] = removePartialWorkout(r, id, ids, []); return d; })) { limpar(); window.location.hash = hrefFor({ tab: 'inicio' }); }
  else setErro(true);
 };
 const minimizar = async () => {
  if (!treino) await commit(d => { d.history.days[day] = upsertWorkout(d.history.days[day], { sessionId: id, startedAt: comeco, status: 'partial', sets: 0, volume: 0 }); return d; });
  window.location.hash = hrefFor({ tab: 'inicio' });
 };
 const trocas = (state.history.days[day]?.swaps ?? {}) as Record<string, string>;
 const originalDe = (e: string) => Object.keys(trocas).find(k => trocas[k] === e) ?? e;
 const trocar = (de: string, para: string | null) => { setFolha(null); void commit(d => { d.history.days[day] = setDaySwap(d.history.days[day], originalDe(de), para); return d; }).then(ok => setErro(!ok)); };
 const respostas = state.settings.onboarding?.answers;
 const feitos = progress(ids, linhas, fluxo);
 const algum = canFinish(linhas);

 return <div className="ml">
  <header className="ml-topo">
   <a href={hrefFor({ tab: 'inicio' })} aria-label="Minimizar treino e voltar ao Início" onClick={e => { e.preventDefault(); void minimizar(); }}><Icon name="chevron" size={20} /></a>
   <div><strong>{sess.name}</strong><small className="num"><Tempo inicio={comeco} /> · {feitos.done} de {feitos.total} feitos</small></div>
   <button type="button" aria-label="Mais opções do treino" aria-haspopup="dialog" onClick={() => setMenu(true)}><span aria-hidden="true">⋮</span></button>
  </header>
  <ul className="ml-lista" aria-label="Exercícios do treino">
   {queue(ids, fluxo).map(e => { const r = resumoDoExercicio(linhas[e]!, ctx[e]!), ex = plan.ex[e]!, nota = ex.nota ?? plan.ex[originalDe(e)]?.nota, mais = r.feito ? fizMais(linhas[e]!, ex, week) : null;
    return <li key={e} className={r.feito ? 'feito' : undefined}>
     <button type="button" className="ml-ex" aria-haspopup="dialog" aria-label={`Ajustar ${ex.n}`} onClick={() => setAjuste(e)}>
      <span className="ml-nome">{ex.n}</span>
      <span className="ml-info num">{r.reps}{ex.m === 's' || ex.m === 'kgs' ? ' s' : ''}{hasKgField(ex) ? cargaTexto(r.kg, ex) : ''}</span>
      {originalDe(e) !== e ? <span className="ml-nota">no lugar de {nome(originalDe(e))}</span> : null}
      {nota ? <span className="ml-nota">{nota}</span> : null}
     </button>
     <button type="button" className="ml-ok" aria-pressed={r.feito} aria-label={`${ex.n}: feito`} onClick={() => tocar(e)}>{r.feito ? <IconeV2 nome="check" size={28} peso={3} /> : null}</button>
     {mais ? <button type="button" className="ml-mais" aria-label={`Fiz mais: +1 repetição por série em ${ex.n}`} onClick={() => { void salvar({ ...linhas, [e]: mais }); setAnuncio(`${ex.n}: ${resumoDoExercicio(mais, ctx[e]!).reps}.`); }}>Fiz mais (+1 rep)</button> : null}
    </li>; })}
  </ul>
  {erro ? <p className="ex-problem" role="alert">Não foi possível salvar agora. Toque de novo para tentar outra vez.</p> : null}
  <p className="visually-hidden" role="status">{anuncio}</p>
  <div className="ml-rodape">
   {rest ? <Descansando key={rest.endsAt} rest={rest} nome={nome(rest.exId)} fechar={fecharDescanso} /> : null}
   <div className="ml-botoes"><button type="button" className="v2-btn-contorno" onClick={descansar}>Descanso</button>
    <button type="button" className="v2-btn" disabled={!algum || saindo} onClick={() => faltam.length ? setFim('concluir') : void concluir()}>Terminar</button></div>
  </div>
  {ajuste ? <Ajuste nome={nome(ajuste)} comKg={hasKgField(plan.ex[ajuste]!)} kgOpcional={plan.ex[ajuste]!.m !== 'kg'} tempo={plan.ex[ajuste]!.m === 's' || plan.ex[ajuste]!.m === 'kgs'}
   inicial={(() => { const w = linhas[ajuste]!.find(s => !isWarm(s)), c = concluirExercicio(linhas[ajuste]!, ctx[ajuste]!), p = c.ok ? c.rows.find(s => !isWarm(s)) : w; return { kg: p?.kg ?? '', reps: p?.reps ?? '' }; })()}
   faixa={setsForWeek(plan.ex[ajuste]!, week).reps} salvar={(kg, reps) => ajustar(ajuste, kg, reps)} fechar={() => setAjuste(null)}
   abrir={tipo => { setFolha({ tipo, ex: ajuste }); setAjuste(null); }} podeTrocar={!linhas[ajuste]!.some(s => s.done)} pernas={isLower(muscleGroupOf(ajuste, plan.ex[ajuste]!))} /> : null}
  {folha?.tipo === 'guia' ? <ComoFazerSheet exId={folha.ex} name={nome(folha.ex)} group={muscleGroupOf(folha.ex, plan.ex[folha.ex]!) ?? undefined} dicas={[plan.ex[folha.ex]?.t ?? ''].filter(Boolean)} onClose={() => setFolha(null)} /> : null}
  {folha?.tipo === 'historico' ? <HistoricoRapido exId={folha.ex} day={day} onClose={() => setFolha(null)} onMore={() => setFolha(null)} /> : null}
  {folha?.tipo === 'trocar' ? (() => { const o = originalDe(folha.ex); return <TrocarExercicio title={`Trocar ${nome(o)} só hoje`} catalog={plan.ex}
   options={[...new Set([...(plan.ex[o]?.alt ?? []), ...swapOptions(o, respostas?.place, respostas?.experience, ids)])].filter(x => plan.ex[x] && x !== o && !ids.includes(x))}
   extras={extraSwapOptions(o, plan.ex, respostas?.place, respostas?.experience, ids)} swapped={o !== folha.ex} onSwap={to => trocar(folha.ex, to)} onClose={() => setFolha(null)} />; })() : null}
  {menu ? <MenuAcoes titulo={sess.name} onClose={() => setMenu(false)} acoes={[{ label: 'Registrar série por série', onClick: serieASerie }, ...(!algum && day === todayIso() ? [{ label: 'Cancelar treino de hoje', perigo: true, onClick: () => setFim('cancelar') }] : [])]} /> : null}
  {fim === 'concluir' ? <ConcluirTreino done={feitos.done} total={feitos.total} entries={faltam.map(r => ({ ...r, name: nome(r.exId) }))} back={() => setFim(null)} finish={() => void concluir()} /> : null}
  {fim === 'cancelar' ? <CancelarTreino back={() => setFim(null)} cancel={() => void cancelar()} /> : null}
 </div>;
}

/** Campo com − e + de 56 px; o teclado continua como opção (issue #28). */
function Passo({ rotulo, nome, modo, exemplo, valor, mudar, passo }: { rotulo: string; nome: string; modo: 'decimal' | 'numeric'; exemplo?: string; valor: string; mudar: (v: string) => void; passo: (d: 1 | -1) => void }) {
 return <div className="ml-passo"><label htmlFor={`ml-${modo}`}>{rotulo}</label><div>
  <button type="button" aria-label={`Menos ${nome}`} onClick={() => passo(-1)}>−</button>
  <input id={`ml-${modo}`} className="num" inputMode={modo} autoComplete="off" placeholder={exemplo} value={valor} onChange={e => mudar(e.target.value)} />
  <button type="button" aria-label={`Mais ${nome}`} onClick={() => passo(1)}>+</button></div></div>;
}

/** Ajuste do exercício: o que foi feito vale para todas as séries. */
function Ajuste({ nome, comKg, kgOpcional, tempo, inicial, faixa, salvar, fechar, abrir, podeTrocar, pernas }: {
 nome: string; comKg: boolean; kgOpcional: boolean; tempo: boolean; inicial: { kg: string; reps: string }; faixa: string;
 salvar: (kg: string, reps: string) => void; fechar: () => void; abrir: (t: 'guia' | 'historico' | 'trocar') => void; podeTrocar: boolean; pernas: boolean;
}) {
 const [kg, setKg] = useState(inicial.kg), [reps, setReps] = useState(inicial.reps), [erro, setErro] = useState('');
 const enviar = (e: FormEvent) => {
  e.preventDefault();
  if (comKg && !kgOpcional && parseNumber(kg) === null) { setErro('Digite a carga.'); return; }
  if (!reps.trim()) { setErro(tempo ? 'Digite o tempo.' : 'Digite as repetições.'); return; }
  salvar(kg.trim().replace('.', ','), reps.trim());
 };
 return <Folha titulo={nome} onClose={fechar} rotuloFechar="Cancelar" rodape={<button type="submit" form="ml-ajuste" className="v2-btn">Feito</button>}>
  <form id="ml-ajuste" className="ml-ajuste" onSubmit={enviar} noValidate>
   {comKg ? <Passo rotulo={kgOpcional ? 'Carga extra (kg)' : 'Carga (kg)'} nome="carga" modo="decimal" valor={kg} mudar={setKg} passo={d => setKg(passoDaCarga(kg, d, pernas))} /> : null}
   <Passo rotulo={tempo ? 'Tempo por série (s)' : 'Repetições por série'} nome={tempo ? 'tempo' : 'repetições'} modo="numeric" exemplo={faixa} valor={reps} mudar={setReps} passo={d => setReps(passoDasRepeticoes(reps, d, faixa))} />
   {erro ? <p className="ex-problem" role="alert">{erro}</p> : null}
   <div className="ml-extras">
    <button type="button" onClick={() => abrir('guia')}>Como fazer</button>
    <button type="button" onClick={() => abrir('historico')}>Últimas sessões</button>
    {podeTrocar ? <button type="button" onClick={() => abrir('trocar')}>Trocar só hoje</button> : null}
   </div>
  </form>
 </Folha>;
}
