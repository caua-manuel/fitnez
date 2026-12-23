import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor, type Route } from '../../../app/router';
import { resumoAberturas } from '../../../domain/aberturas';
import { addDays, mondayOf, phaseOf } from '../../../domain/calendar';
import { DIAS_DO_PERIODO, PERIODOS, STATUS_CURTO, datasDoGrafico, faixaDoPeriodo, kgTexto, linhaDosRecordes, linhasDosGrupos, pesoDoPeriodo, pontosDoGrafico, recordesDoPeriodo, type Periodo } from '../../../domain/evolucaoV2';
import { SEMANAS_DO_PLANO, linhaDoEstagio, textoDoProximo } from '../../../domain/frango';
import { recordesDeCarga } from '../../../domain/recordesCarga';
import { DELOAD_LINE, GROUP_HELP, GROUP_STATUS_TEXT, plannedSetsByGroup, weeklySetsByGroup } from '../../../domain/weeklySets';
import { Frango } from '../../../ui/Frango';
import { IconeV2 } from '../../../ui/v2/v2';
import { MeasureForm } from '../../evolucao/MeasureForm';
import { GROUP_LABEL, todayIso } from '../../treino/util';
import { EvolucaoFrango } from './EvolucaoFrango';
import { Recordes } from './Recordes';
import { progressoDoFrango } from './progresso';
import './evolucao-v2.css';

// Evolução do redesenho v2 (T5, html/r4/01 a 03): #evolucao, #evolucao/frango e #evolucao/recordes.
// Só o que está no desenho. Medidas além do peso, os outros gráficos e o volume ficaram de fora (RELATORIO-T5,
// "Funções sem lugar"); os dados continuam salvos e saem no backup e nas planilhas do Perfil.
type RotaEvolucao = Extract<Route, { tab: 'evolucao' }>;

export default function EvolucaoV2({ route }: { route: RotaEvolucao }) {
 const { state } = useData();
 if (!state) return null;
 if (route.view === 'frango') return <EvolucaoFrango />;
 if (route.view === 'recordes') return <Recordes />;
 return <Evolucao />;
}

const PERIODO_NOME: Readonly<Record<Periodo, string>> = { semana: 'na semana', mes: 'no mês', '3meses': 'em 3 meses' };

function Evolucao() {
 const { state } = useData();
 const [periodo, setPeriodo] = useState<Periodo>('mes');
 if (!state) return null;
 const hoje = todayIso();
 const plan = state.catalog.plan;
 const faixa = faixaDoPeriodo(periodo, hoje);
 const peso = pesoDoPeriodo(state.history.measurements, periodo, hoje);
 const pts = peso.serie.length ? pontosDoGrafico(peso.serie, faixa) : [];
 const linha = pts.map(p => `${p.x},${p.y}`).join(' ');
 const datas = datasDoGrafico(faixa);
 const { semanas, ultimas12, estagio } = progressoDoFrango(state, hoje);
 const novos = recordesDoPeriodo(recordesDeCarga(state.history.days, plan, hoje), periodo, hoje);
 // Séries da semana: a semana do plano em andamento; antes do início ou depois do fim, a semana de calendário.
 const fase = phaseOf(state.settings.start, hoje);
 const semanaDoPlano = fase.kind === 'week' ? fase.week : null;
 const segunda = semanaDoPlano !== null ? addDays(state.settings.start, semanaDoPlano * 7) : mondayOf(hoje);
 const deload = fase.kind === 'week' && fase.deload;
 const { linhas, escala } = linhasDosGrupos(weeklySetsByGroup(state.history.days, plan, segunda), semanaDoPlano !== null ? plannedSetsByGroup(plan, state.settings.sched, semanaDoPlano) : {},
  { experiencia: state.settings.onboarding?.answers?.experience ?? null, deload });
 const uso = (janela: number) => resumoAberturas({ aberturas: state.meta.aberturas, days: state.history.days, today: hoje, janela });
 const uso7 = uso(7), uso28 = uso(28);
 const pct = (n: number) => `${Math.min(100, (n / escala) * 100)}%`;
 const rotuloGrafico = peso.serie.length >= 2 ? `Peso de ${kgTexto(peso.serie[0]!.kg)} para ${kgTexto(peso.serie[peso.serie.length - 1]!.kg)} ${PERIODO_NOME[periodo]}` : `Peso ${PERIODO_NOME[periodo]}`;

 return <div className="v2-pagina ev2">
  <div className="ev2-brilho" aria-hidden="true" />
  <div className="v2-tela ev2-tela">
   <div className="ev2-topo">
    <h1 className="v2-h1 v2-h1-34">Evolução</h1>
    <div className="ev2-periodo" role="group" aria-label="Período">
     {PERIODOS.map(p => <button key={p.id} type="button" aria-pressed={p.id === periodo} onClick={() => setPeriodo(p.id)}>{p.label}</button>)}
    </div>
   </div>
   <section className="ev2-card ev2-peso" aria-labelledby="ev2-peso-t">
    <div className="ev2-peso-topo">
     <div className="ev2-col">
      <span className="ev2-mudo ev2-13" id="ev2-peso-t">Peso</span>
      <span className="ev2-peso-v num">{peso.atual === null ? '—' : kgTexto(peso.atual)}</span>
      {peso.texto ? <span className="ev2-variacao ev2-13">{peso.texto}</span> : <span className="ev2-mudo ev2-13">{peso.atual === null ? 'Nenhum peso registrado ainda' : `Sem variação nos últimos ${DIAS_DO_PERIODO[periodo]} dias`}</span>}
     </div>
     <MeasureForm today={hoje} gatilho={(abrir, aberto) => <button type="button" className="ev2-registrar" aria-haspopup="dialog" aria-expanded={aberto} aria-label="Registrar peso e medidas" onClick={abrir}>+ Registrar</button>} />
    </div>
    {pts.length ? <svg width="100%" height="84" viewBox="0 0 326 84" preserveAspectRatio="none" role="img" aria-label={rotuloGrafico} className="ev2-grafico" data-pontos={pts.length}>
     {pts.length > 1 ? <path d={`M${pts.map(p => `${p.x} ${p.y}`).join(' L')} L${pts[pts.length - 1]!.x} 84 L${pts[0]!.x} 84 Z`} className="ev2-area" /> : null}
     {pts.length > 1 ? <polyline points={linha} fill="none" className="ev2-linha" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
     <circle cx={pts[pts.length - 1]!.x} cy={pts[pts.length - 1]!.y} r="5" className="ev2-ponto" strokeWidth="2" />
    </svg> : <p className="ev2-vazio">Registre o peso para ver o gráfico.</p>}
    {pts.length ? <div className="ev2-datas" aria-hidden="true">{datas.map((d, i) => <span key={i}>{d}</span>)}</div> : null}
   </section>
   <a className="ev2-card ev2-frango" href={hrefFor({ tab: 'evolucao', view: 'frango' })}>
    <span className="ev2-frango-img"><Frango pose={estagio.pose} size={64} alt={estagio.nome} /></span>
    <span className="ev2-col ev2-frango-txt">
     <span className="ev2-15">{linhaDoEstagio(semanas)}</span>
     <span className="ev2-barra" role="progressbar" aria-label="Semanas alcançadas para o último estágio" aria-valuemin={0} aria-valuemax={SEMANAS_DO_PLANO} aria-valuenow={semanas}><span style={{ width: `${(Math.min(semanas, SEMANAS_DO_PLANO) / SEMANAS_DO_PLANO) * 100}%` }} /></span>
     <span className="ev2-mudo ev2-12">{textoDoProximo(semanas)} · {ultimas12} de 12 nas últimas semanas</span>
    </span>
   </a>
   <section className="ev2-card ev2-series" aria-labelledby="ev2-series-t">
    <div className="ev2-series-topo"><h2 className="ev2-16" id="ev2-series-t">Séries por grupo · semana</h2><span className="ev2-mudo ev2-12">faixa ideal em lilás</span></div>
    {deload ? <p className="ev2-mudo ev2-12">{DELOAD_LINE}</p> : null}
    {linhas.length ? <ul className="ev2-grupos">
     {linhas.map(l => <li key={l.grupo} className="ev2-grupo">
      <span className="ev2-grupo-nome">{GROUP_LABEL[l.grupo]}</span>
      <span className="ev2-trilho" aria-hidden="true">
       {l.faixa ? <span className="ev2-faixa" style={{ left: pct(l.faixa.min), width: `calc(${pct(l.faixa.max)} - ${pct(l.faixa.min)})` }} /> : null}
       <span className={l.status === 'abaixo' ? 'ev2-feito abaixo' : 'ev2-feito'} style={{ width: pct(l.series) }} />
      </span>
      <span className="ev2-grupo-n num">{l.series}{l.status ? <> <span className="ev2-mudo" aria-hidden="true">{STATUS_CURTO[l.status]}</span><span className="visually-hidden"> {l.series === 1 ? 'série' : 'séries'}, {GROUP_STATUS_TEXT[l.status]}</span></> : <span className="visually-hidden"> {l.series === 1 ? 'série' : 'séries'}</span>}</span>
     </li>)}
    </ul> : <p className="ev2-vazio">Nenhuma série feita nesta semana ainda.</p>}
    <p className="ev2-mudo ev2-12 ev2-ajuda">{GROUP_HELP}</p>
   </section>
   <a className="ev2-card ev2-recordes" href={hrefFor({ tab: 'evolucao', view: 'recordes' })}>
    <span className="ev2-col ev2-cresce"><span className="ev2-15">Recordes</span><span className="ev2-mudo ev2-12">{linhaDosRecordes(novos, periodo)}</span></span>
    <IconeV2 nome="direita" />
   </a>
   <section className="ev2-card ev2-uso" aria-labelledby="ev2-uso-t">
    <h2 className="ev2-15" id="ev2-uso-t">Dias no app</h2>
    <p className="ev2-15">Você entrou e respondeu ao “E hoje?” sem lembrete em <strong>{uso7.sozinho} dos últimos 7 dias</strong>.</p>
    <p className="ev2-mudo ev2-12">Nos últimos 28 dias, abriu o app em {uso28.abertos} {uso28.abertos === 1 ? 'dia' : 'dias'}{uso28.porAviso ? `, ${uso28.porAviso} por lembrete` : ''}. Fica só neste aparelho.</p>
   </section>
  </div>
 </div>;
}
