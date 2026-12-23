import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor, type Route } from '../../../app/router';
import { addDays, type DayIso } from '../../../domain/calendar';
import type { DietOption, MealKey } from '../../../domain/diet';
import { isExampleTarget } from '../../../domain/dietTargets';
import { HORARIO, avisoSemEstimativa, comiOutraCoisa, linhaDaRefeicao, nomeParaEscolher, opcaoParaRegistrar, opcoesDoDia, tipoDoDiaTexto } from '../../../domain/dietaV2';
import { showToast } from '../../../ui/UndoToast';
import { Folha, IconeV2 } from '../../../ui/v2/v2';
import { LABEL_NOTE, fmt, hasAllergy, isGeneratedDiet, metaAjustada, visibleMeals } from '../../dieta/dietData';
import { useDietDay } from '../../dieta/useDietDay';
import { todayIso } from '../../treino/util';
import { EditarOpcao, RefeicaoV2 } from './RefeicaoV2';
import { semPlanoMontado } from '../../../domain/metaSemana';
import { openAssistant } from '../../assistente/store';
import { MetasV2 } from './MetasV2';
import { FimDoDia } from './FimDoDia';
import { AnelAgua, NOME, NOTA_ESTIMATIVA, litrosTexto } from './comum';
import './dieta-v2.css';

// Dieta do redesenho v2 (T4, html/r3/01 a 05). Cada tela é uma rota: #dieta, #dieta/<refeição>,
// #dieta/<refeição>/gerenciar, #dieta/metas e #dieta/fim-do-dia. As regras e os números são os de hoje.
type RotaDieta = Extract<Route, { tab: 'dieta' }>;

export default function DietaV2({ route }: { route: RotaDieta }) {
 const { state } = useData();
 const hoje = todayIso();
 const dia = route.day ?? hoje;
 if (!state) return null;
 if (route.view === 'metas') return <MetasV2 />;
 if (route.view === 'fim-do-dia') return <FimDoDia dia={hoje} />;
 if (route.meal && route.manage) return <EditarOpcao meal={route.meal} dia={dia} hoje={hoje} opcao={route.option} />;
 if (route.meal) return <RefeicaoV2 meal={route.meal} dia={dia} hoje={hoje} />;
 // Issue #34: sem plano montado, nada de cardápio nem meta de exemplo.
 if (semPlanoMontado(state.settings)) return <SemCardapio />;
 return <DietaDia dia={dia} hoje={hoje} />;
}

function SemCardapio() {
 return <div className="v2-pagina dv2"><div className="v2-tela dv2-tela">
  <div className="dv2-topo"><h1 className="v2-h1 v2-h1-34">Dieta</h1></div>
  <section className="dv2-card dv2-resumo-simples" aria-label="Sem cardápio"><p><strong>Você ainda não tem cardápio.</strong></p>
   <p className="dv2-mudo">Responda algumas perguntas para receber opções para cada refeição. Dá para usar o app sem isso.</p>
   <button type="button" className="v2-btn" onClick={() => openAssistant('refazer')}>Quero um cardápio</button></section>
 </div></div>;
}

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** "Hoje", "Ontem" ou "sex, 5 de dez". */
function diaCurto(d: DayIso, hoje: DayIso): string {
 if (d === hoje) return 'Hoje';
 if (d === addDays(hoje, -1)) return 'Ontem';
 const [y, m, n] = d.split('-').map(Number);
 return `${SEMANA[new Date(y, m - 1, n).getDay()]}, ${n} de ${MES[m - 1]}${y !== Number(hoje.slice(0, 4)) ? ` de ${y}` : ''}`;
}

/** Anel de 116 px (html/r3/01): r 48, traço 12, começa no topo. */
function AnelCalorias({ kcal, meta }: { kcal: number; meta: number }) {
 const c = 2 * Math.PI * 48, parte = meta > 0 ? Math.min(1, kcal / meta) : 0;
 return <svg width="116" height="116" viewBox="0 0 116 116" role="img" aria-label={`${fmt(kcal)} de ${fmt(meta)} calorias`} className="dv2-anel">
  <circle cx="58" cy="58" r="48" fill="none" className="dv2-trilho" strokeWidth="12" />
  {parte > 0 ? <circle cx="58" cy="58" r="48" fill="none" className={kcal > meta ? 'dv2-cheio passou' : 'dv2-cheio'} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${c * parte} ${c}`} transform="rotate(-90 58 58)" /> : null}
  <text x="58" y="56" textAnchor="middle" className="dv2-anel-v">{fmt(kcal)}</text>
  <text x="58" y="74" textAnchor="middle" className="dv2-anel-de">de {fmt(meta)} kcal</text>
 </svg>;
}

const MACROS = [{ k: 'p', t: 'protein', nome: 'Proteína', cor: 'brand' }, { k: 'c', t: 'carbs', nome: 'Carboidrato', cor: 'lime' }, { k: 'g', t: 'fat', nome: 'Gordura', cor: 'pink' }] as const;

function DietaDia({ dia, hoje }: { dia: DayIso; hoje: DayIso }) {
 const { state } = useData();
 const { dd, catalog, type, target, totals, update, mark, snapshotMeal, restoreMeal } = useDietDay(dia);
 const [aberta, setAberta] = useState<MealKey | null>(null);
 if (!state) return null;
 const esconder = state.settings.onboarding?.hideDietNumbers === true;
 const exemplo = state.settings.onboarding?.dietTargetsDisabled === true || isExampleTarget(state.settings);
 const refeicoes = visibleMeals(catalog);
 const ehHoje = dia === hoje;
 // T5.3: o treino feito mudou a meta do dia (ex.: fez Lower num dia de Upper): uma linha curta diz isso.
 const ajuste = esconder ? null : metaAjustada(state, dia, hoje);
 const cegas = esconder ? null : avisoSemEstimativa(totals.semEstimativa);
 const comiFora = (m: MealKey) => { const foto = snapshotMeal(m); update(d => comiOutraCoisa(d, m, '', null)); showToast(`${NOME[m]}: comi fora`, () => restoreMeal(m, foto)); };
 const irPara = (d: DayIso) => { window.location.hash = hrefFor({ tab: 'dieta', day: d === hoje ? undefined : d }); };
 const link = (m: MealKey) => hrefFor({ tab: 'dieta', meal: m, day: ehHoje ? undefined : dia });
 const maisAgua = () => { const antes = dd.water; update(d => ({ ...d, water: d.water + 1 })); showToast('Água: + 500 ml', () => update(d => ({ ...d, water: antes }))); };
 // "Registrar": com a opção já escolhida (ou a única, T5.2), registra na hora (com Desfazer); sem escolha, uma folha com os
 // pratos, onde um toque registra (antes abria a refeição: escolher e confirmar eram mais dois toques).
 const comer = (m: MealKey, op: DietOption, texto: string) => { const foto = snapshotMeal(m); setAberta(null); mark(m, op); showToast(`${NOME[m]}: ${texto}`, () => restoreMeal(m, foto)); };
 const registrar = (m: MealKey) => {
  const ops = opcoesDoDia(catalog[m], type), op = opcaoParaRegistrar(ops, dd.pick[m]);
  if (op) comer(m, op, 'registrado'); else if (ops.length) setAberta(m); else window.location.hash = link(m);
 };
 const pratos = aberta ? opcoesDoDia(catalog[aberta], type) : [];

 return <div className="v2-pagina dv2">
  <div className="dv2-brilho" aria-hidden="true" />
  <div className="v2-tela dv2-tela">
   <div className="dv2-topo">
    <h1 className="v2-h1 v2-h1-34">Dieta</h1>
    <a className="dv2-pilula" href={hrefFor({ tab: 'dieta', view: 'metas' })}>Metas{exemplo ? <><span className="dv2-ponto" aria-hidden="true" /><span className="visually-hidden"> (meta de exemplo)</span></> : null}</a>
   </div>
   <div className="dv2-dia" role="group" aria-label="Dia da dieta">
    <button type="button" className="dv2-seta" aria-label="Dia anterior" onClick={() => irPara(addDays(dia, -1))}><IconeV2 nome="voltar" size={18} /></button>
    <span aria-live="polite">{diaCurto(dia, hoje)} · {tipoDoDiaTexto(type)}</span>
    <button type="button" className="dv2-seta" aria-label="Próximo dia" disabled={dia >= hoje} onClick={() => irPara(addDays(dia, 1))}><IconeV2 nome="direita" size={18} /></button>
   </div>
   {ajuste ? <p className="dv2-ajuste dv2-mudo dv2-p">{ajuste}</p> : null}
   {esconder ? <section className="dv2-card dv2-resumo-simples" aria-label="Resumo do dia">
    <p><strong>{totals.eatenCount} de {refeicoes.length}</strong> refeições marcadas</p>
    <p className="dv2-mudo">Por escolha do seu plano, a Dieta mostra só as refeições e as marcações, sem números de metas.</p>
   </section> : <section className="dv2-card dv2-resumo" aria-label="Resumo do dia">
    <AnelCalorias kcal={totals.kcal} meta={target.kcal} />
    <div className="dv2-macros">
     {MACROS.map(m => { const v = totals[m.k], meta = target[m.t], parte = meta > 0 ? Math.min(1, v / meta) : 0;
      return <div key={m.k} className="dv2-macro">
       <div className="dv2-macro-topo"><span className="dv2-mudo">{m.nome}</span><span className="num">{fmt(v)} g<span className="dv2-mudo"> / {fmt(meta)} g</span></span></div>
       <div className="dv2-barra" role="progressbar" aria-label={m.nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(parte * 100)}><div className={`dv2-barra-v cor-${m.cor}`} style={{ width: `${Math.round(parte * 100)}%` }} /></div>
      </div>; })}
    </div>
   </section>}
   {cegas ? <p className="dv2-ajuste dv2-mudo dv2-p" role="note">{cegas}</p> : null}
   <section className="dv2-card dv2-agua" aria-label="Água">
    <AnelAgua litros={dd.water * 0.5} meta={target.waterL} />
    <span className="dv2-agua-texto"><span className="dv2-agua-v num">{litrosTexto(dd.water * 0.5)} de {litrosTexto(target.waterL)} L</span><span className="dv2-mudo dv2-p">Água</span></span>
    <button type="button" className="dv2-btn-agua" onClick={maisAgua}>+ 500 ml</button>
   </section>
   <div className="dv2-lista" role="list" aria-label="Refeições">
    {refeicoes.map(m => {
     const l = linhaDaRefeicao(opcoesDoDia(catalog[m], type), dd, m);
     return <div key={m} role="listitem" className="dv2-card dv2-ref">
      <a className="dv2-ref-link" href={link(m)}>
       <span className="dv2-mudo dv2-p">{NOME[m]} · {HORARIO[m]}</span>
       <span className="dv2-ref-nome">{l.titulo}</span>
       {esconder ? null : <span className="dv2-mudo dv2-p num">{l.detalhe}</span>}
      </a>
      {l.registrada ? <span className="dv2-ok" role="img" aria-label={`${NOME[m]}: registrada`}><IconeV2 nome="check" size={16} peso={3} /></span>
       : <span className="dv2-ref-acoes"><button type="button" className="dv2-registrar" aria-label={`Registrar ${NOME[m].toLowerCase()}`} onClick={() => registrar(m)}>Registrar</button>
        <button type="button" className="dv2-registrar fora" aria-label={`Comi fora: ${NOME[m].toLowerCase()}`} onClick={() => comiFora(m)}>Comi fora</button></span>}
     </div>;
    })}
   </div>
   {isGeneratedDiet(catalog) && hasAllergy(state) ? <p className="dv2-nota" role="note">{LABEL_NOTE}</p> : null}
   <p className="dv2-nota">{NOTA_ESTIMATIVA}</p>
  </div>
  {aberta ? <Folha titulo={`O que você comeu no ${NOME[aberta].toLowerCase()}?`} onClose={() => setAberta(null)}>
   <div className="dv2-pratos">
    {pratos.map((o, i) => { const nome = nomeParaEscolher(o, i, pratos.length); return <button key={o.key} type="button" onClick={() => comer(aberta, o, nome)}>{nome}</button>; })}
    {isGeneratedDiet(catalog) && hasAllergy(state) ? <p className="dv2-nota" role="note">{LABEL_NOTE}</p> : null}
    <a href={link(aberta)}>Ver as porções</a>
   </div>
  </Folha> : null}
 </div>;
}
