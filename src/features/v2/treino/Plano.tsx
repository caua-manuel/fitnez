import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { applyManualPlan } from '../../../application/manualPlan';
import { manualSafety } from '../../../domain/manualSafety';
import { defaultAnswers, type OnboardingAnswers, type SafetyAnswer } from '../../../domain/onboarding';
import { localDayOf } from '../../../domain/planStart';
import {
 DIAS_LONGOS, atividadesDaSemana, diaDoTreino, diasDeTreino, notaDaSemana, notaDaRevisao, semanaSugerida, seriesPorSemana, totalItens, trocarDia,
} from '../../../domain/treinoV2';
import { BLOCKED, BLOCKED_TITLE, CLEARANCE_TEXT, SAFETY_HELP, SAFETY_OPTIONS, SAFETY_TITLE, WARN, toggleSafetyAnswer } from '../../assistente/assistantText';
import { undoAssistantPlan } from '../../assistente/undo';
import { showToast } from '../../../ui/UndoToast';
import { Folha, Passos, Rodape, Titulo, Topo, corDoTreino } from '../../../ui/v2/v2';
import { catalogoDe, definirRascunho, respostasGuardadas, temAtividade, useDivisoes, useRascunho } from './estado';
import './montagem-v2.css';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const SemRascunho = () => <div className="v2-tela"><Topo voltar={hrefFor({ tab: 'treino', view: 'divisoes' })} /><p className="td-vazio">Nada sendo montado agora. Escolha uma divisão ou crie a sua.</p></div>;
const diasParaRespostas = (dias: number) => Math.min(6, Math.max(2, dias)) as OnboardingAnswers['daysPerWeek'];

/** Semana (r5/06-Semana): quando cada treino acontece. */
export function Semana() {
 const { state } = useData();
 const [rascunho, setRascunho] = useRascunho();
 const [dia, setDia] = useState<number | null>(null);
 const iniciou = useRef(false);
 // Primeira vez aqui: a semana da divisão ou, numa divisão criada, a distribuição que o app já usa.
 useEffect(() => {
  if (!rascunho || iniciou.current) return;
  iniciou.current = true;
  if (!rascunho.week?.some(i => i !== null)) setRascunho({ ...rascunho, week: semanaSugerida(rascunho) });
 }, [rascunho, setRascunho]);
 const catalogo = useMemo(() => state ? catalogoDe(state, rascunho?.custom) : {}, [state, rascunho?.custom]);
 if (!state) return null;
 if (!rascunho?.days.length) return <SemRascunho />;
 const week = rascunho.week ?? Array<number | null>(7).fill(null);
 const atividades = atividadesDaSemana(respostasGuardadas(state)?.activities ?? []);
 const ultimo = rascunho.days.length - 1;
 const pilula = (t: number | null | undefined) => t !== null && t !== undefined && rascunho.days[t]
  ? <span className={`se-pilula v2-cor-${corDoTreino(t)}`}>{rascunho.days[t]!.name}</span> : <span className="se-pilula se-livre">Livre</span>;
 return <>
  <div className="v2-tela com-rodape">
   <Topo voltar={hrefFor({ tab: 'treino', view: 'montar', id: String(ultimo) })} centro={<Passos atual={3} />} />
   <Titulo titulo="Quando você treina?" sub="Toque num dia para trocar o treino. A ordem se repete." />
   {DIAS_LONGOS.map((nome, i) => <button key={nome} type="button" className="se-dia" aria-haspopup="dialog" onClick={() => setDia(i)}>
    <span className="se-nome">{nome}{atividades[i] ? <span className="se-ativ">{atividades[i]}</span> : null}</span>{pilula(week[i])}
   </button>)}
   <div className="se-treinos"><span className="se-rotulo">Seus treinos:</span>{rascunho.days.map((d, i) => <span key={i} className={`se-chip v2-cor-${corDoTreino(i)}`}>{d.name}</span>)}</div>
   <p className="v2-aviso-lima">{notaDaSemana(rascunho, catalogo, temAtividade(state))}</p>
  </div>
  <Rodape>{diasDeTreino(rascunho) ? <a className="v2-btn" href={hrefFor({ tab: 'treino', view: 'revisar' })}>Revisar plano</a>
   : <button type="button" className="v2-btn" disabled>Escolha ao menos um dia</button>}</Rodape>
  {dia !== null ? <Folha titulo={`Treino de ${DIAS_LONGOS[dia]!.toLocaleLowerCase('pt-BR')}`} onClose={() => setDia(null)}>
   <div className="v2-acoes se-opcoes" role="radiogroup" aria-label={`Treino de ${DIAS_LONGOS[dia]}`}>
    {rascunho.days.map((d, i) => <button key={i} type="button" role="radio" aria-checked={week[dia] === i} onClick={() => { setRascunho(trocarDia(rascunho, dia, i)); setDia(null); }}>
     <span className={`se-ponto v2-cor-${corDoTreino(i)}`} aria-hidden="true" />{d.name}</button>)}
    <button type="button" role="radio" aria-checked={week[dia] === null || week[dia] === undefined} onClick={() => { setRascunho(trocarDia(rascunho, dia, null)); setDia(null); }}>
     <span className="se-ponto se-livre" aria-hidden="true" />Livre</button>
   </div>
  </Folha> : null}
 </>;
}

/** Revisão (r5/07-RevisaoPlano): o resumo e "Salvar plano", com a folha de segurança. */
export function Revisao() {
 const { state, repository, refresh } = useData();
 const dados = useDivisoes();
 const [rascunho] = useRascunho();
 const [folha, setFolha] = useState(false);
 const catalogo = useMemo(() => state ? catalogoDe(state, rascunho?.custom) : {}, [state, rascunho?.custom]);
 if (!state) return null;
 if (!rascunho?.days.length) return <SemRascunho />;
 const dias = diasDeTreino(rascunho);
 const resumo = dados?.divisoes.find(d => d.id === rascunho.origin)?.resumo;
 const nota = notaDaRevisao(rascunho, catalogo, resumo);
 const series = seriesPorSemana(rascunho, catalogo);
 const vazio = rascunho.days.findIndex(d => d.exercises.length === 0);
 const salvar = async (safety: SafetyAnswer[], cleared: boolean): Promise<string | null> => {
  const base: OnboardingAnswers = respostasGuardadas(state) ?? defaultAnswers();
  const answers = { ...base, safety, daysPerWeek: diasParaRespostas(dias) };
  try {
   await applyManualPlan(repository, { draft: rascunho, answers, today: localDayOf(Date.now()), expectedRevision: state.revision, clearanceConfirmed: cleared, dietRequested: false });
  } catch (e) { return e instanceof Error ? e.message : 'Não foi possível salvar o plano.'; }
  await refresh();
  definirRascunho(null);
  window.location.replace(hrefFor({ tab: 'treino', view: 'lista' }));
  showToast('Plano salvo. Bom treino.', () => { void undoAssistantPlan(repository).then(() => refresh()).then(() => showToast('Plano anterior restaurado.')); });
  return null;
 };
 return <div className="v2-pagina">
  <div className="v2-brilho" aria-hidden="true" />
  <div className="v2-tela com-rodape">
   <Topo voltar={hrefFor({ tab: 'treino', view: 'semana' })} centro={<span className="v2-topo-titulo">Revisar</span>} />
   <Titulo margem={false} titulo={rascunho.title ?? 'Minha divisão'} sub={`${plural(dias, 'dia', 'dias')} por semana · ${plural(totalItens(rascunho), 'exercício', 'exercícios')}`} />
   <div className="rv-grade">
    {rascunho.days.map((d, i) => <div key={i} className="rv-treino">
     <span className={`rv-chip v2-cor-${corDoTreino(i)}`}>{d.name}</span>
     <span className="rv-info">{diaDoTreino(rascunho.week, i)} · {plural(d.exercises.length, 'exercício', 'exercícios')}</span>
    </div>)}
   </div>
   {series.length ? <div className="v2-card rv-series">
    <div className="rv-series-topo"><span className="rv-series-titulo">Séries por semana</span><span className="rv-series-nota">contando o mínimo</span></div>
    {series.map(r => <div key={r.grupo} className="rv-linha">
     <span className="rv-grupo">{r.grupo}</span>
     <div className="rv-barra" role="img" aria-label={`${r.grupo}: ${r.series} ${r.series === 1 ? "série" : "séries"}`}><span style={{ width: `${Math.min(100, (r.series / 20) * 100)}%` }} /></div>
     <span className="rv-n" aria-hidden="true">{r.series}</span>
    </div>)}
   </div> : null}
   {nota ? <p className="v2-aviso-lima">{nota}</p> : null}
   {vazio >= 0 ? <div className="v2-aviso-cuidado" role="status"><p>{rascunho.days[vazio]!.name} ainda não tem exercícios.</p>
    <a className="sg-link" href={hrefFor({ tab: 'treino', view: 'montar', id: String(vazio) })}>Adicionar exercícios</a></div> : null}
  </div>
  <Rodape>
   <button type="button" className="v2-btn" aria-haspopup="dialog" disabled={vazio >= 0} onClick={() => setFolha(true)}>Salvar plano</button>
   <span className="v2-rodape-nota">Dá para desfazer logo depois. Seu histórico não muda.</span>
  </Rodape>
  {folha ? <FolhaSeguranca respostas={respostasGuardadas(state) ?? defaultAnswers()} dias={dias} onClose={() => setFolha(false)} onSalvar={salvar} /> : null}
 </div>;
}

/** Uma folha só, com as mesmas opções e os mesmos textos de segurança do assistente. A resposta não é guardada. */
function FolhaSeguranca({ respostas, dias, onSalvar, onClose }: { respostas: OnboardingAnswers; dias: number; onSalvar: (s: SafetyAnswer[], liberado: boolean) => Promise<string | null>; onClose: () => void }) {
 const [marcadas, setMarcadas] = useState<SafetyAnswer[]>([]);
 const [liberado, setLiberado] = useState(false);
 const [erro, setErro] = useState('');
 const [salvando, setSalvando] = useState(false);
 const seg = manualSafety({ ...respostas, safety: marcadas, daysPerWeek: diasParaRespostas(dias) });
 const situacoes = marcadas.filter(m => m !== 'nenhum');
 const enviar = async (s: SafetyAnswer[], lib: boolean) => {
  setSalvando(true); setErro('');
  const falha = await onSalvar(s, lib);
  setSalvando(false);
  if (falha) setErro(falha);
 };
 const alternar = (k: SafetyAnswer) => {
  const proximo = toggleSafetyAnswer(marcadas, k);
  setMarcadas(proximo); setLiberado(false); setErro('');
 };
 // Marcar uma opção nunca salva sozinho: "Salvar plano" fica no rodapé, desabilitado até escolher algo (T1.1).
 const pode = marcadas.length > 0 && !seg.blocked && (!seg.requiresClearance || liberado) && !salvando;
 const bloqueio = seg.blocked && Object.hasOwn(BLOCKED, seg.blocked) ? BLOCKED[seg.blocked as keyof typeof BLOCKED] : null;
 return <Folha titulo={SAFETY_TITLE} onClose={onClose} rotuloFechar="Cancelar"
  rodape={<button type="button" className="v2-btn" disabled={!pode} onClick={() => void enviar(marcadas, liberado)}>{salvando ? 'Salvando…' : 'Salvar plano'}</button>}>
  <p className="v2-folha-texto">{SAFETY_HELP}</p>
  <fieldset className="sg-opcoes"><legend className="visually-hidden">{SAFETY_TITLE}</legend>
   {SAFETY_OPTIONS.map(([k, label]) => <label key={k} className="v2-marca"><input type="checkbox" checked={marcadas.includes(k)} disabled={salvando} onChange={() => alternar(k)} />{label}</label>)}
  </fieldset>
  {seg.blocked ? <div className="v2-aviso-cuidado sg-bloqueio" role="alert"><strong>{BLOCKED_TITLE}</strong>{bloqueio ? <p>{bloqueio}</p> : null}</div> : null}
  {!seg.blocked && situacoes.length && seg.warnings.length ? <div className="sg-avisos">{seg.warnings.map(w => <p key={w} className="v2-aviso-cuidado">{WARN[w]}</p>)}</div> : null}
  {!seg.blocked && seg.requiresClearance ? <label className="v2-marca"><input type="checkbox" checked={liberado} onChange={() => setLiberado(v => !v)} />{CLEARANCE_TEXT}</label> : null}
  {erro ? <div className="v2-aviso-cuidado" role="alert"><p>{erro}</p>{/dias de treino/.test(erro) ? <a className="sg-link" href={hrefFor({ tab: 'treino', view: 'semana' })}>Mudar os dias</a> : null}</div> : null}
 </Folha>;
}
