import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useData } from './DataProvider';
import { BarraTreino } from '../features/treino/execucao/BarraTreino';
import { hrefFor, parseRoute } from './router';
import type { Route } from './router';
import { Logo } from '../ui/Logo';
import { Icon } from '../ui/icons';
import { TabBar } from '../ui/TabBar';
import { PageTransition } from '../ui/motion';
import { Treino, ehTreinoV2 } from '../features/treino/Treino';
import { usePwa } from '../pwa/usePwa';
import { Sheet } from '../ui/Sheet';
import { ToastHost } from '../ui/UndoToast';
import { hasUserData, shouldShowBackupReminder } from '../domain/userData';
import { isStartConfirmed } from '../domain/planStart';
import { openAssistant, useAssistantMode } from '../features/assistente/store';
import { DemoBanner, isDemo } from './demo';
import { useAberturas } from './useAberturas';
import { FREE_SESSION_ID } from '../domain/weekStreak';

// Início do redesenho v2 (T2): a tela antiga (features/inicio) saiu.
const InicioV2 = lazy(() => import('../features/v2/inicio/InicioV2'));
// Dieta do redesenho v2 (T4): as cinco telas novas, sob demanda. A Dieta antiga saiu.
const DietaV2 = lazy(() => import('../features/v2/dieta/DietaV2'));
// O assistente de início só é usado na primeira abertura ou em Perfil: vai num chunk à parte (também no precache do SW).
const Assistente = lazy(() => import('../features/assistente/Assistente').then(m => ({ default: m.Assistente })));
// Compartilhar plano (ADR 011, 1.3): chunk à parte, só ao abrir a tela.
const Compartilhar = lazy(() => import('../features/compartilhar/Compartilhar').then(m => ({ default: m.Compartilhar })));
const PerfilV2 = lazy(() => import('../features/v2/perfil/PerfilV2'));

/** Tempo em que o aviso de sucesso fica na tela; ele também some ao trocar de tela ou ao ser dispensado. */
const NOTICE_MS = 8000;
/** T5.6: telas do "Eu mesmo monto" (divisões prontas e montagem), abertas pelas Boas-vindas antes de haver plano. */
const MONTAGEM: readonly string[] = ['divisoes', 'previa', 'criar', 'montar', 'biblioteca', 'semana', 'revisar'];

/** Cada aba declara se mostra o título (h1) grande com subtítulo; onde a referência não mostra título, o h1 fica só para leitores de tela. */
const headings: Record<Route['tab'], { title: string; subtitle?: string }> = {
 inicio: { title: 'Início' },
 treino: { title: 'Treino' },
 dieta: { title: 'Dieta', subtitle: 'Seu plano alimentar do dia' },
 evolucao: { title: 'Evolução', subtitle: 'Acompanhe seus resultados e veja sua evolução.' },
 perfil: { title: 'Perfil' },
};
const SHARE_TITLE = 'Compartilhar plano';
// Evolução (gráficos e medidas) fica fora da carga inicial (ADR 011, orçamento de peso); vem do precache offline.
const EvolucaoV2 = lazy(() => import('../features/v2/evolucao/EvolucaoV2'));
// "Mais dados da Evolução" (#evolucao/mais): a Evolução antiga, com medidas, gráficos e constância (T5, Funções sem lugar).
const Evolucao = lazy(() => import('../features/evolucao/Evolucao').then(m => ({ default: m.Evolucao })));
const readRoute = () => parseRoute(window.location.hash);

export function App() {
 const data = useData(); const [route, setRoute] = useState<Route>(readRoute); const heading = useRef<HTMLHeadingElement>(null);
 const pwa = usePwa(data.state);
 useEffect(() => { const change = () => setRoute(readRoute()); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
 const routeKey = hrefFor(route);
 const { notice, clearNotice } = data; const [avisosOpen, setAvisosOpen] = useState(false);
 useEffect(() => { clearNotice(); setAvisosOpen(false); }, [routeKey, clearNotice]);
 useEffect(() => { if (!notice) return; const t = window.setTimeout(clearNotice, NOTICE_MS); return () => window.clearTimeout(t); }, [notice, clearNotice]);
 useEffect(() => {
  window.scrollTo(0, 0);
  if (heading.current) { heading.current.focus({ preventScroll: true }); return; }
  // Telas v2: o h1 é o da própria tela, que abre sob demanda; o foco vai para ele assim que aparecer (até 5 s: a
  // primeira abertura de uma tela baixa o chunk dela, o que pode passar de 1 s num aparelho lento).
  const limite = performance.now() + 5000;
  let quadro = 0;
  const focar = () => {
   const h = document.querySelector<HTMLElement>('main h1');
   // Durante a transição de entrada o h1 ainda pode não aceitar foco: confere e tenta de novo no próximo quadro.
   if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); if (document.activeElement === h) return; }
   if (performance.now() < limite) quadro = requestAnimationFrame(focar);
  };
  quadro = requestAnimationFrame(focar);
  return () => cancelAnimationFrame(quadro);
 }, [routeKey]);
 const theme = data.state?.settings.theme ?? 'auto';
 useEffect(() => {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => { document.documentElement.dataset.theme = theme === 'auto' ? (media.matches ? 'dark' : 'light') : theme; };
  apply(); media.addEventListener('change', apply); return () => media.removeEventListener('change', apply);
 }, [theme]);
 const assistant = useAssistantMode();
 // Primeira abertura (ADR 008). T5.6: enquanto não houver plano escolhido (data de início não confirmada), o app abre nas
 // Boas-vindas em qualquer rota e a cada abertura, e nunca mostra o plano de exemplo. Antes era uma vez por sessão e só no
 // Início: depois de apagar os dados na mesma aba, ou abrindo outra rota, caía no Início com o plano de exemplo.
 // Quem já tem histórico (ex.: usou o app antigo com "Decidir depois") não conta como sem plano: nunca esconde dados.
 // A exceção é o "Eu mesmo monto" (divisões prontas e montagem), que sai das Boas-vindas para montar o plano.
 const semPlano = Boolean(data.state) && !isStartConfirmed(data.state?.settings) && !hasUserData(data.state) && !data.state?.settings.semana && !isDemo() && data.initialization?.status !== 'migration-conflict';
 // Só fora do assistente: ele grava o plano e o cardápio em seguida, e uma gravação no meio faria o cardápio ser recusado.
 useAberturas(data, Boolean(data.state) && !semPlano && !assistant && !data.busy && !isDemo() && data.initialization?.status === 'ready');
 const montando = route.tab === 'treino' && MONTAGEM.includes(route.view);
 useEffect(() => { if (semPlano && !montando && !assistant) openAssistant('primeira'); }, [semPlano, montando, assistant]);
 const [flash, setFlash] = useState(false); const wasSaving = useRef(false);
 useEffect(() => {
  if (data.saving) { wasSaving.current = true; setFlash(true); return; }
  if (!wasSaving.current) return;
  wasSaving.current = false; setFlash(true);
  const t = window.setTimeout(() => setFlash(false), 3000); return () => window.clearTimeout(t);
 }, [data.saving]);
 const offlineText = pwa.development ? 'Prévia local · offline disponível no build' : pwa.ready ? (pwa.online ? 'Disponível offline' : 'Sem conexão · disponível offline') : pwa.error ? 'Uso offline indisponível' : pwa.online ? 'Preparando o uso offline…' : 'Sem conexão · uso offline não confirmado';
 const { title: baseTitle, subtitle } = headings[route.tab];
 const sharing = route.tab === 'perfil' && route.view === 'compartilhar';
 // Execução e Concluído: o h1 (que recebe o foco a cada rota) diz onde a pessoa está, não só "Treino".
 const sessTitle = route.tab === 'treino' && (route.view === 'executar' || route.view === 'concluido') && route.id
  ? (route.view === 'concluido' ? 'Treino concluído' : `${route.id === FREE_SESSION_ID ? 'Treino livre' : data.state?.catalog.plan.sess[route.id]?.name ?? 'Treino'}, em andamento`) : null;
 const title = sharing ? SHARE_TITLE : route.tab === 'evolucao' && route.view === 'mais' ? 'Mais dados da Evolução' : sessTitle ?? baseTitle;
 const showTitle = Boolean(subtitle) || sharing;
 const executing = route.tab === 'treino' && route.view === 'executar';
 // Telas do redesenho v2 (T1): têm o próprio topo; só a aba Treino (lista) mostra a barra de abas.
 const inicio = route.tab === 'inicio';
 const dieta = route.tab === 'dieta';
 // T5: Evolução (com Evolução do Frango e Recordes) e Perfil também são v2; Compartilhar plano continua com o topo antigo.
 const maisDados = route.tab === 'evolucao' && route.view === 'mais';
 // T5.1: "Mais dados da Evolução" também tem a moldura v2 (sem o cabeçalho antigo). Só Compartilhar plano fica com ele.
 const v2 = ehTreinoV2(route) || inicio || dieta || route.tab === 'evolucao' || (route.tab === 'perfil' && !sharing);
 // Telas v2 sem barra de abas: as da aba Treino que não são a lista. O Início v2 tem barra (html/r2/01).
 // Na Dieta, só a Dieta do dia tem barra de abas (html/r3/01); Refeição, Editar opção, Metas e Fim do dia têm rodapé próprio.
 // Evolução do Frango (html/r4/02) não tem barra de abas; Evolução, Recordes e Perfil têm (r4/01, 03 e 04).
 const v2Tela = (ehTreinoV2(route) && !(route.tab === 'treino' && route.view === 'lista')) || (route.tab === 'dieta' && Boolean(route.meal || route.view)) || (route.tab === 'evolucao' && route.view === 'frango');
 const finished = route.tab === 'treino' && route.view === 'concluido';
 const backupPending = shouldShowBackupReminder(data.state, data.protection?.backupDue);
 const hasAvisos = backupPending || pwa.updateAvailable;
 const name = (data.state?.settings.profile?.name as string | undefined)?.trim();
 const demo = isDemo();
 // Sem plano, as Boas-vindas já no primeiro quadro (o efeito acima só sincroniza o estado do assistente).
 const modoAssistente = assistant ?? (semPlano && !montando ? 'primeira' : null);
 if (modoAssistente && data.state) return <>{demo ? <DemoBanner repository={data.repository} /> : null}<Suspense fallback={<p className="loading" role="status">Abrindo o assistente…</p>}><Assistente key={modoAssistente} mode={modoAssistente} /></Suspense><ToastHost /></>;
 return <>
  <a className="skip" href="#conteudo" onClick={e => { e.preventDefault(); document.getElementById('conteudo')?.focus(); }}>Pular para o conteúdo</a>
  {demo ? <DemoBanner repository={data.repository} /> : null}
  {executing || finished || v2 ? null : <header className="app-header">
   <a className="brand" href={hrefFor({ tab: 'inicio' })} aria-label="Fitnez, ir para o início"><Logo size={34} withTagline /></a>
   <div className="header-actions">
    <button type="button" className="icon-button" aria-label={hasAvisos ? 'Avisos, há novidades' : 'Avisos'} aria-haspopup="dialog" onClick={() => setAvisosOpen(true)}><Icon name="sino" />{hasAvisos ? <span className="bell-dot" aria-hidden="true" /> : null}</button>
    <a className="icon-button avatar" href={hrefFor({ tab: 'perfil' })} aria-label="Abrir perfil">{name ? name.charAt(0).toUpperCase() : <Icon name="perfil" />}</a>
   </div>
  </header>}
  {pwa.updateAvailable && !inicio ? <aside className="update-banner"><p>Uma nova versão está pronta.</p><div className="actions"><button disabled={data.busy || data.saving} onClick={pwa.applyUpdate}>Atualizar agora</button><button className="secondary" onClick={pwa.deferUpdate}>Depois</button></div>{data.busy ? <p>Aguarde a conclusão da operação.</p> : null}</aside> : null}
  <main id="conteudo" tabIndex={-1} className={v2 ? 'v2-main' : undefined}>
   {v2 ? null : <div className={showTitle ? 'page-heading' : undefined}><h1 ref={heading} tabIndex={-1} className={showTitle ? undefined : 'visually-hidden'}>{title}</h1>{subtitle && showTitle ? <p className="page-detail">{subtitle}</p> : null}</div>}
   {data.error ? <div className="error" role="alert"><strong>Não foi possível concluir</strong><p>{data.error}</p><button className="secondary" disabled={data.busy} onClick={() => void data.run(data.refresh, 'Dados relidos neste aparelho.')}>Reler dados e tentar novamente</button></div> : null}
   <div className={notice ? "success notice-bar" : undefined}><div role="status">{notice ? <p>{notice}</p> : null}</div>{notice ? <button type="button" aria-label="Dispensar aviso" onClick={clearNotice}>Dispensar</button> : null}</div>
   {data.loading ? <p className="loading" role="status">Abrindo seus dados…</p> : data.state ? <>
    {data.initialization?.status === 'ready' && data.initialization.warnings.length ? <aside className="warning"><strong>Atenção à recuperação</strong>{data.initialization.warnings.map((w, i) => <p key={i}>{w}</p>)}</aside> : null}
    {data.initialization?.status === 'migration-conflict' && route.tab !== 'perfil' ? <aside className="warning"><strong>Encontramos duas fontes diferentes</strong><p>Escolha no Perfil qual histórico será usado. As fontes originais continuam preservadas.</p><a href={hrefFor({ tab: 'perfil' })}>Escolher origem dos dados</a></aside> : null}
    <PageTransition routeKey={routeKey}>
     {sharing ? <Suspense fallback={<p className="loading" role="status">Abrindo…</p>}><Compartilhar /></Suspense>
      : route.tab === 'perfil' ? <Suspense fallback={<p className="loading" role="status">Abrindo…</p>}><PerfilV2 offlineStatus={offlineText} /></Suspense>
      : route.tab === 'dieta' ? <Suspense fallback={<p className="loading" role="status">Abrindo…</p>}><DietaV2 route={route} /></Suspense>
      : route.tab === 'evolucao' ? <Suspense fallback={<p className="loading" role="status">Abrindo…</p>}>{maisDados ? <Evolucao /> : <EvolucaoV2 route={route} />}</Suspense>
      : route.tab === 'treino' ? <Treino route={route} />
      : <Suspense fallback={<p className="loading" role="status">Abrindo…</p>}><InicioV2 atualizacao={pwa.updateAvailable ? { aplicar: pwa.applyUpdate, ocupado: data.busy || data.saving } : null} /></Suspense>}
    </PageTransition>
   </> : <p>Seus dados não foram abertos. Use a ação acima para tentar novamente.</p>}
   {pwa.error ? <p className="warning">{pwa.error}</p> : null}
   {/* Na execução, cada série já tem anúncio próprio: a região de salvamento só fala em erro (o erro vai no alerta acima). */}
   <p className={flash && !executing ? 'save-status' : 'visually-hidden'} role="status">{executing ? '' : data.saving ? 'Salvando…' : data.state && !data.error ? 'Salvo neste aparelho' : ''}</p>
   {route.tab === 'perfil' ? null : <p className="visually-hidden" role="status">{offlineText}</p>}
  </main>
  {avisosOpen ? <Sheet title="Avisos" onClose={() => setAvisosOpen(false)}>
   {hasAvisos ? <ul className="avisos">
    {backupPending ? <li className="aviso-item"><strong>Faça um backup dos seus dados</strong><p>Seu backup semanal está pendente.</p><a className="text-link" href={hrefFor({ tab: 'perfil' })} onClick={() => setAvisosOpen(false)}>Fazer backup</a></li> : null}
    {pwa.updateAvailable ? <li className="aviso-item"><strong>Nova versão pronta</strong><p>Atualize para usar a versão mais recente.</p><div className="actions"><button type="button" className="button" disabled={data.busy || data.saving} onClick={pwa.applyUpdate}>Atualizar agora</button></div></li> : null}
   </ul> : <p className="muted">Nenhum aviso no momento.</p>}
   <div className="sheet-actions"><button type="button" className="button secondary" onClick={() => setAvisosOpen(false)}>Fechar</button></div>
  </Sheet> : null}
  <ToastHost />
  {executing || finished || v2Tela ? null : <><BarraTreino state={data.state} /><TabBar current={route.tab} /></>}
 </>;
}
