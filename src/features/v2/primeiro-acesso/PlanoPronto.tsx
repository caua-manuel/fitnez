import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import { applyManualPlan } from '../../../application/manualPlan';
import { applyOnboarding, previewOnboarding } from '../../../application/onboarding';
import type { Payload } from '../../../application/repository';
import { addDays, mondayOf, type DayIso } from '../../../domain/calendar';
import { atividadeCurta } from '../../../domain/dayActivity';
import type { MealKey } from '../../../domain/diet';
import { recomendarDivisao, tipoDoTreino } from '../../../domain/divisoes';
import { exerciseSourceId } from '../../../domain/exerciseImages';
import { manualSafety } from '../../../domain/manualSafety';
import { buildDietTargetsFromAnswers, defaultOnboardingStart, type Duration, type OnboardingAnswers } from '../../../domain/onboarding';
import { localDayOf } from '../../../domain/planStart';
import { VARIA_POR_DIA, caloriasDoPlano, caminhoDoPlano, idsEvitados, notaDasAtividades, rascunhoDoPrimeiroAcesso, semTrocaTexto, type Aparelho } from '../../../domain/primeiroAcesso';
import { Frango } from '../../../ui/Frango';
import { showToast } from '../../../ui/UndoToast';
import { Folha } from '../../../ui/v2/v2';
import { AVISO_FIXO, BLOCKED, BLOCKED_TITLE, CLEARANCE_TEXT, DOR, WARN } from '../../assistente/assistantText';
import { ALLERGIES, ALLERGY_NOTE, MENU_NOTE, NO_MENU_HEALTH, NO_MENU_PROTEIN, OFF_TARGET } from '../../assistente/food';
import { closeAssistant } from '../../assistente/store';
import { undoAssistantPlan } from '../../assistente/undo';
import { validateStartDay } from '../../perfil/DataInicioSheet';
import { useDivisoes } from '../treino/estado';
import { Marca, Radio } from './componentes';

// Plano pronto (T3, html/r6/09; ADR 023). Academia, sem marcação de segurança, 14 a 59 anos: a divisão do dono
// recomendada (T1), gravada pelo caminho da T1. Os outros casos: o motor de plano de hoje, sem mudança.
// Avisos de saúde, de dor e da dieta de exemplo ficam numa seção embaixo; com aviso, o Frango sai da tela (regra do Frango).

const TEMPO: Record<Duration, string> = { curto: '30–45 min', medio: '45–60 min', longo: '60–90 min' };
const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const nf = new Intl.NumberFormat('pt-BR');
const ddmm = (d: DayIso) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const DIA_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
type Menu = { kind: 'menu'; meals: number; within: boolean } | { kind: 'none'; reason: string } | { kind: 'loading' } | { kind: 'error' };
type Inicio = 'manter' | 'esta' | 'proxima' | 'outra';
interface Dia { texto: string; tipo: 'treino' | 'pernas' | 'atividade' | 'livre'; longo: string }

function semana(sched: Payload[], nomeDoTreino: (s: string) => string | null): { dias: Dia[]; notas: string[] } {
 const notas: string[] = [];
 const dias = sched.map((d, i): Dia => {
  const nome = d.k === 'gym' ? nomeDoTreino(String(d.s)) : null;
  if (nome) return { texto: nome, tipo: tipoDoTreino(nome) === 'pernas' ? 'pernas' : 'treino', longo: `${DIAS[i]}: ${nome}` };
  const a = atividadeCurta(d);
  if (a) { notas.push(a.nota); return { texto: a.curto, tipo: 'atividade', longo: `${DIAS[i]}: ${a.curto}` }; }
  return { texto: '–', tipo: 'livre', longo: `${DIAS[i]}: livre` };
 });
 return { dias, notas };
}
const semLetra = (nome: string) => nome.replace(/\s+[A-D]$/, '');

export function PlanoPronto({ answers, aparelhos, refazer, titulo, onVoltar, onFeito }: {
 answers: OnboardingAnswers; aparelhos: readonly Aparelho[]; refazer: boolean; titulo: RefObject<HTMLHeadingElement | null>;
 onVoltar: (passo: number) => void; onFeito: () => void;
}) {
 const { state, repository, run, busy, error } = useData();
 const divisoes = useDivisoes();
 const today = localDayOf(Date.now());
 const [menu, setMenu] = useState<Menu>({ kind: 'loading' });
 const [liberado, setLiberado] = useState(false);
 const [falhou, setFalhou] = useState(false);
 const [inicio, setInicio] = useState<Inicio>(refazer ? 'manter' : 'esta');
 const [outra, setOutra] = useState('');
 const [datas, setDatas] = useState(false);
 const chaveMenu = answers.food ? JSON.stringify(answers) : '';

 // Prévia do cardápio (ADR 013), como no resumo de hoje: a regra e a tabela só carregam aqui, por import().
 useEffect(() => {
  if (!chaveMenu) { setMenu({ kind: 'none', reason: 'sem-dados' }); return; }
  let vivo = true;
  setMenu({ kind: 'loading' });
  const a = JSON.parse(chaveMenu) as OnboardingAnswers;
  void (async () => {
   try {
    const [mp, fd] = await Promise.all([import('../../../domain/mealPlan'), import('../../../data/foods/index')]);
    const el = mp.mealEligibility(a);
    if (!el.ok) { if (vivo) setMenu({ kind: 'none', reason: el.reason }); return; }
    const t = buildDietTargetsFromAnswers(a);
    if (t.kind !== 'targets') { if (vivo) setMenu({ kind: 'none', reason: 'sem-dados' }); return; }
    const data = await fd.loadFoodData();
    const r = mp.generateMeals(a, t.targets, data.foods, data.templates);
    const meals = mp.MEAL_KEYS.filter((m: MealKey) => r.meals[m].some(o => o.key === 't1')).length;
    if (vivo) setMenu({ kind: 'menu', meals, within: r.withinTolerance });
   } catch { if (vivo) setMenu({ kind: 'error' }); }
  })();
  return () => { vivo = false; };
 }, [chaveMenu]);
 // O título muda de elemento ("Montando seu plano…" → "Seu plano está pronto!"): o foco vai para cada título novo.
 const focado = useRef<HTMLElement | null>(null);
 useEffect(() => { const h = titulo.current; if (h && h !== focado.current) { focado.current = h; h.focus({ preventScroll: true }); window.scrollTo(0, 0); } });
 if (!state) return null;

 const pv = previewOnboarding(answers);
 const preview = pv.ok ? pv.preview : null;
 const caminho = caminhoDoPlano(answers);
 const div = caminho === 'divisao' && divisoes ? divisoes.divisoes.find(d => d.id === recomendarDivisao(answers)) ?? null : null;
 const montado = div ? rascunhoDoPrimeiroAcesso(div, answers, aparelhos) : null;

 // Bloqueado (gestação ou menos de 14 anos): a mesma tela de hoje, com o visual novo. Nada é gravado.
 if (!preview || preview.blocked || !preview.generated) {
  return <div className="pa pa-pronto" role="dialog" aria-modal="true" aria-labelledby="pa-h">
   <div className="pa-corpo pa-corpo-pronto">
    <h1 id="pa-h" className="pa-h1" ref={titulo} tabIndex={-1}>{BLOCKED_TITLE}</h1>
    <p className="pa-aviso">{BLOCKED[preview?.blocked ?? 'gestacao']}</p>
   </div>
   <div className="pa-rodape pa-rodape-2">
    <button type="button" className="v2-btn" onClick={() => onVoltar(preview?.blocked === 'menor14' ? 4 : 5)}>Voltar</button>
    <button type="button" className="pa-secundario" onClick={closeAssistant}>Explorar o app</button>
   </div>
  </div>;
 }
 if (caminho === 'divisao' && !montado) return <div className="pa pa-pronto" role="dialog" aria-modal="true" aria-labelledby="pa-h"><div className="pa-corpo pa-corpo-pronto">
  <h1 id="pa-h" className="pa-h1" ref={titulo} tabIndex={-1}>Montando seu plano…</h1></div></div>;

 const s = preview.summary, g = preview.generated;
 let nome: string, treinos: number, sem: { dias: Dia[]; notas: string[] };
 const avisos: string[] = [];
 if (montado && div) {
  nome = div.nome;
  sem = semana(montado.sched, id => montado.draft.days[Number(id)]?.name ?? null);
  treinos = montado.draft.week!.filter(i => i !== null).length;
  avisos.push(...manualSafety(answers).warnings.map(w => WARN[w]), ...montado.semTroca.map(semTrocaTexto));
 } else {
  nome = [...new Set(g.plan.order.map(id => semLetra(g.plan.sess[id]?.name ?? '')).filter(Boolean))].join(' / ');
  sem = semana(g.sched, id => g.plan.sess[id]?.name ?? null);
  treinos = s.scheduledGymDays;
  avisos.push(...preview.warnings.map(w => WARN[w]));
  if (s.daysReason === 'teto') avisos.push(`Você pediu ${s.daysRequested} dias. O app montou ${s.gymDays} treinos por semana, para sobrar tempo de descanso. Se quiser mudar, converse antes com quem acompanha você.`);
  else if (s.daysReason === 'atividades') avisos.push(`Com suas outras atividades, o app montou ${s.gymDays} treinos por semana para você ter pelo menos 1 dia de descanso.`);
  const fora = s.gymDays - s.scheduledGymDays;
  if (fora > 0 && !preview.warnings.includes('semana-cheia')) avisos.push(`${fora === 1 ? 'Um treino curto fica' : `Os ${fora} treinos curtos ficam`} em Treinos, fora da rotina: faça quando der.`);
  // O motor de hoje não conhece "evitar aparelho": o que ficar no plano é avisado.
  const evitar = idsEvitados(aparelhos, {});
  avisos.push(...[...new Set(Object.entries(g.plan.ex).filter(([id]) => evitar.has(exerciseSourceId(id))).map(([, ex]) => ex.n))].map(semTrocaTexto));
 }
 const metas = preview.diet.kind === 'targets' && s.kcalMax !== null && s.proteinG !== null;
 // Um número só (T5.1): a meta do dia de academia, a mesma do Início e da Dieta nesse dia; a linha diz se varia por dia.
 const cal = preview.diet.kind === 'targets' ? caloriasDoPlano(preview.diet.targets.days, montado && div ? montado.sched : g.sched, id => montado && div ? montado.draft.days[Number(id)]?.name : g.plan.sess[id]?.name) : null;
 if (!metas) avisos.push(preview.diet.kind === 'none' && preview.diet.reason === 'seguranca' ? 'O app não calcula metas de dieta para você. A Dieta mostra valores de exemplo.' : 'Sem metas calculadas: a Dieta usa a meta de exemplo.');
 if (menu.kind === 'menu') {
  if (!menu.within) avisos.push(OFF_TARGET);
  if (answers.food?.restrictions.some(r => ALLERGIES.includes(r))) avisos.push(`Confira os rótulos. ${ALLERGY_NOTE}`);
 } else if (menu.kind === 'none' && menu.reason !== 'so-proteina' && menu.reason !== 'sem-dados') avisos.push(NO_MENU_HEALTH);
 else if (menu.kind === 'error') avisos.push('Não foi possível montar o cardápio agora. O plano funciona sem ele.');
 const comDor = (answers.pains ?? []).length > 0;
 if (comDor) avisos.push(DOR);
 const liberacao = caminho === 'motor' && preview.requiresClearance;
 const comFrango = !avisos.length && !liberacao;
 const notaAtividades = notaDasAtividades(sem.notas);

 // T5.3: o padrão é começar hoje (a semana de hoje); "Mudar" deixa escolher a próxima segunda ou outra data.
 const thisMonday = defaultOnboardingStart(today);
 const nextMonday = addDays(thisMonday, 7);
 const atual = mondayOf(state.settings.start);
 const erroOutra = inicio === 'outra' ? validateStartDay(outra) : '';
 const startDay: DayIso | null = inicio === 'manter' ? atual : inicio === 'esta' ? thisMonday : inicio === 'proxima' ? nextMonday : erroOutra ? null : mondayOf(outra);

 const salvar = async (destino: 'inicio' | 'divisoes') => {
  if (!startDay || (liberacao && !liberado)) return;
  setFalhou(false);
  const ok = await run(() => montado
   ? applyManualPlan(repository, { draft: montado.draft, answers, today, dietRequested: true, primeiroAcesso: { start: startDay }, expectedRevision: state.revision })
   : applyOnboarding(repository, { preview, start: startDay, today, expectedRevision: state.revision, clearanceConfirmed: liberacao ? liberado : undefined }));
  if (!ok) { setFalhou(true); return; }
  // Cardápio (ADR 013): só depois do plano, que grava settings.onboarding.
  if (answers.food && menu.kind === 'menu') {
   await run(async () => {
    const gd = await import('../../../application/generatedDiet');
    return gd.applyGeneratedDiet(repository, { answers, expectedRevision: (await repository.read()).revision });
   });
  }
  onFeito();
  closeAssistant();
  const alvo = destino === 'inicio' ? '#inicio' : hrefFor({ tab: 'treino', view: 'divisoes' });
  if (window.location.hash !== alvo) window.location.hash = alvo;
  showToast('Plano pronto. Bom treino.', () => void run(() => undoAssistantPlan(repository), 'Plano anterior restaurado.'));
 };
 const desligado = busy || !startDay || (liberacao && !liberado) || menu.kind === 'loading';
 const dataTexto = startDay ? (startDay === thisMonday ? `Hoje, ${ddmm(today)}` : `Segunda, ${ddmm(startDay)}`) : 'Escolha a data';
 const opcoes: [Inicio, string][] = [
  ...(refazer ? [['manter', `Manter a data atual (${ddmm(atual)})`] as [Inicio, string]] : []),
  ['esta', `Hoje, ${DIA_DA_SEMANA[new Date(`${today}T12:00:00`).getDay()]} (${ddmm(today)})`],
  ['proxima', `Na próxima segunda (${ddmm(nextMonday)})`],
  ['outra', 'Outra data'],
 ];

 return <div className="pa pa-pronto" role="dialog" aria-modal="true" aria-labelledby="pa-h">
  {comFrango ? <div className="pa-brilho" aria-hidden="true" /> : null}
  <div className="pa-corpo pa-corpo-pronto">
   <div className="pa-pronto-topo">
    {comFrango ? <Frango pose="comemorando" size={150} className="pa-frango-grande" alt="Frango comemorando" /> : null}
    <h1 id="pa-h" className="pa-h1-pronto" ref={titulo} tabIndex={-1}>Seu plano está pronto!</h1>
    <span className="pa-sub">Tudo pode ser mudado depois em Treino e Dieta.</span>
   </div>
   <section className="v2-card pa-plano" aria-label="Seu plano">
    <div className="pa-plano-cabeca"><span className="pa-plano-nome">{nome}</span><span className="pa-plano-meta">{treinos} {treinos === 1 ? 'treino' : 'treinos'} · {TEMPO[g.duration ?? answers.duration]}</span></div>
    <ul className="pa-semana" aria-label="Semana">{sem.dias.map((d, i) => <li key={i} className={`pa-dia e-${d.tipo}`} aria-label={d.longo}>
     <span className="pa-dia-letra" aria-hidden="true">{LETRAS[i]}</span><span className="pa-dia-nome" aria-hidden="true">{d.texto}</span>
    </li>)}</ul>
    {notaAtividades ? <span className="pa-plano-nota">{notaAtividades}</span> : null}
   </section>
   {metas ? <div className="pa-metas">
    <div className="v2-card pa-meta"><span className="pa-meta-r">Calorias por dia</span><span className="pa-meta-v">{nf.format(cal!.kcal)}</span><span className="pa-meta-r">{cal!.variaPorDia ? VARIA_POR_DIA : 'todos os dias'}</span></div>
    <div className="v2-card pa-meta"><span className="pa-meta-r">Proteína</span><span className="pa-meta-v">{s.proteinG} g</span><span className="pa-meta-r">{menu.kind === 'menu' ? `${menu.meals} refeições por dia` : 'por dia'}</span></div>
   </div> : null}
   <button type="button" className="v2-card pa-data" aria-haspopup="dialog" onClick={() => setDatas(true)}>
    <span className="pa-data-textos"><span className="pa-meta-r">Começa em</span><span className="pa-data-v">{dataTexto}</span></span>
    <span className="pa-data-mudar">Mudar</span>
   </button>
   {avisos.length || liberacao ? <section className="pa-avisos" aria-label="Avisos">
    {avisos.map(t => <p key={t} className="pa-aviso">{t}</p>)}
    {liberacao ? <Marca ativo={liberado} titulo={CLEARANCE_TEXT} onClick={() => setLiberado(!liberado)} /> : null}
   </section> : null}
   <div className="pa-notas">
    {menu.kind === 'menu' ? <p>{MENU_NOTE}</p> : null}
    {menu.kind === 'none' && menu.reason === 'so-proteina' ? <p>{NO_MENU_PROTEIN}</p> : null}
    {!comDor ? <p>{DOR}</p> : null}
    <p>{AVISO_FIXO}</p>
    {refazer ? <p>Seus registros, notas e medidas continuam salvos. Você pode voltar ao plano anterior em Perfil.</p> : null}
   </div>
  </div>
  <div className="pa-rodape pa-rodape-2">
   {falhou ? <p className="pa-erro" role="alert">Não foi possível salvar o plano. Suas respostas continuam aqui.{error ? ` ${error}` : ''}</p> : null}
   <button type="button" className="v2-btn" disabled={desligado} onClick={() => void salvar('inicio')}>{falhou ? 'Tentar de novo' : 'Começar'}</button>
   <button type="button" className="pa-secundario" disabled={desligado} onClick={() => void salvar('divisoes')}>Ajustar a divisão</button>
  </div>
  {datas ? <Folha titulo="Começar quando?" onClose={() => setDatas(false)} rodape={<button type="button" className="v2-btn" disabled={!startDay} onClick={() => setDatas(false)}>Pronto</button>}>
   <p className="pa-folha-texto">O plano começa hoje. As semanas do plano contam a partir da segunda-feira. Dá para mudar depois em Perfil.</p>
   <div className="pa-lista" role="radiogroup" aria-label="Data de início">{opcoes.map(([k, t]) => <Radio key={k} ativo={inicio === k} titulo={t} onClick={() => setInicio(k)} />)}</div>
   {inicio === 'outra' ? <label className="pa-campo">Data de início
    <span className="pa-caixa"><input type="date" min="2020-01-01" max="2100-12-31" value={outra} onChange={e => setOutra(e.target.value)} aria-invalid={erroOutra ? true : undefined} /></span>
    <span className="pa-folha-texto">{erroOutra || `Usamos a segunda-feira da semana escolhida (${ddmm(mondayOf(outra))}).`}</span>
   </label> : null}
  </Folha> : null}
 </div>;
}
