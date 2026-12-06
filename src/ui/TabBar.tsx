import { hrefFor } from '../app/router';
import type { Route } from '../app/router';
import './abas.css';

// Barra de abas flutuante do redesenho v2 (T2, html/r2/01-Inicio): cartão branco, raio de 32px, item ativo em brand-soft.
// Os traços dos ícones vêm do HTML do desenho.
const ICONES: Record<string, string> = {
 inicio: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
 treino: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12',
 dieta: 'M7 3v6a2 2 0 0 0 4 0V3M9 3v18M17 21V3c-2.2 1.6-3.5 4.4-3.5 8.5H17',
 evolucao: 'M4 19l5-6 4 3 7-9',
};

export const TABS: ReadonlyArray<{ tab: Route['tab']; label: string }> = [
 { tab: 'inicio', label: 'Início' },
 { tab: 'treino', label: 'Treino' },
 { tab: 'dieta', label: 'Dieta' },
 { tab: 'evolucao', label: 'Evolução' },
 { tab: 'perfil', label: 'Perfil' },
];

function IconeAba({ tab }: { tab: Route['tab'] }) {
 return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  {tab === 'perfil' ? <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></> : <path d={ICONES[tab]} />}
 </svg>;
}

export function TabBar({ current }: { current: Route['tab'] }) {
 return <nav className="abas" aria-label="Navegação principal">
  {TABS.map(t => <a key={t.tab} href={t.tab === 'treino' ? '#treino' : hrefFor({ tab: t.tab } as Route)} aria-current={t.tab === current ? 'page' : undefined}><IconeAba tab={t.tab} /><span>{t.label}</span></a>)}
 </nav>;
}
