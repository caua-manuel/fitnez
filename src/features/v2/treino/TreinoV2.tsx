import { lazy, Suspense } from 'react';
import type { Route } from '../../../app/router';
import { MeusTreinos } from './MeusTreinos';
import { Detalhe } from './Detalhe';
import { Editar } from './Editar';
import './treino-v2.css';

// O fluxo de montar o plano (Divisão → Revisão) e a Biblioteca abrem sob demanda: chunk próprio (ADR 011).
const Divisoes = lazy(() => import('./Divisoes').then(m => ({ default: m.Divisoes })));
const Previa = lazy(() => import('./Divisoes').then(m => ({ default: m.Previa })));
const Criar = lazy(() => import('./Montagem').then(m => ({ default: m.Criar })));
const Montar = lazy(() => import('./Montagem').then(m => ({ default: m.Montar })));
const Biblioteca = lazy(() => import('./Biblioteca').then(m => ({ default: m.Biblioteca })));
const Semana = lazy(() => import('./Plano').then(m => ({ default: m.Semana })));
const Revisao = lazy(() => import('./Plano').then(m => ({ default: m.Revisao })));

/** Telas da aba Treino do redesenho v2 (T1). Cada uma é uma rota com hash; a execução continua na R1. */
export default function TreinoV2({ route }: { route: Extract<Route, { tab: 'treino' }> }) {
 return <Suspense fallback={<p className="loading" role="status">Abrindo…</p>}><Tela route={route} /></Suspense>;
}

function Tela({ route }: { route: Extract<Route, { tab: 'treino' }> }) {
 const id = route.id;
 switch (route.view) {
  case 'detalhe': return id ? <Detalhe key={id} id={id} /> : <MeusTreinos />;
  case 'editar': return <Editar key={id ?? '_'} id={id ?? null} />;
  case 'novo': return <Editar key="_" id={null} />;
  case 'divisoes': return <Divisoes />;
  case 'previa': return <Previa id={id ?? ''} />;
  case 'criar': return <Criar />;
  case 'montar': return <Montar key={id} dia={Number(id) || 0} />;
  case 'biblioteca': return <Biblioteca key={`m${id}`} alvo={{ tipo: 'montar', dia: Number(id) || 0 }} />;
  case 'biblioteca-editar': return <Biblioteca key={`e${id ?? '_'}`} alvo={{ tipo: 'editar', id: id ?? null }} />;
  case 'semana': return <Semana />;
  case 'revisar': return <Revisao />;
  default: return <MeusTreinos />;
 }
}
