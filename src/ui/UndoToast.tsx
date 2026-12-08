import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type FocusEvent } from 'react';

/**
 * PadrÃ£o Ãºnico de aviso temporÃ¡rio (T5.1 b): some sozinho em 5 s, some ao trocar de tela e fica acima do rodapÃ© fixo
 * (barra de abas, botÃµes fixos, barra do treino aberto). Pausa sÃ³ com o foco do teclado (Tab atÃ© "Desfazer"); o toque e o
 * ponteiro nÃ£o seguram o aviso. AnÃºncio Ãºnico em regiÃ£o persistente.
 */
export const TOAST_MS = 5000;
/** Uma aÃ§Ã£o que mostra o aviso e jÃ¡ troca de tela (ex.: "Comi esta opÃ§Ã£o" volta para a Dieta) leva o aviso junto. */
export const TOAST_NAV_GRACE_MS = 300;
/** Elementos fixos (ou presos) no fim da tela que o aviso nÃ£o pode cobrir. */
export const RODAPES = '.abas, .tabbar, .v2-rodape, .pa-rodape, .r1-open-workout, .r1-bottom, .as-foot, .mt-actions, .dt-sticky, .lv-footer';
const FOLGA = 12;

interface Item { id: number; message: string; undo?: () => void; silent?: boolean; at: number } // performance.now(): anda mesmo com a data fixa dos testes
let current: Item | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/**
 * Mostra o aviso; com `undo`, aparece o botÃ£o "Desfazer". Um novo aviso substitui o anterior.
 * `silent`: a tela jÃ¡ anunciou o mesmo fato na prÃ³pria regiÃ£o (execuÃ§Ã£o do treino); o toast nÃ£o fala de novo.
 */
export function showToast(message: string, undo?: () => void, opts: { silent?: boolean } = {}) { current = { id: ++seq, message, undo, silent: opts.silent === true, at: performance.now() }; emit(); }
export function dismissToast() { if (current) { current = null; emit(); } }

/** Troca de tela: o aviso some, a nÃ£o ser que tenha nascido agora mesmo (a aÃ§Ã£o que o mostrou Ã© a que trocou de tela). */
export function deveSumirAoNavegar(criadoEm: number, agora: number): boolean { return agora - criadoEm > TOAST_NAV_GRACE_MS; }

/**
 * DistÃ¢ncia do aviso atÃ© o fim da tela: acima do rodapÃ© mais alto que estÃ¡ na metade de baixo da tela, com 12 px de folga.
 * Sem rodapÃ©, `null`: fica a posiÃ§Ã£o do CSS.
 */
export function distanciaDoFim(rodapes: readonly { top: number; height: number }[], alturaDaTela: number): number | null {
 let maior = 0;
 for (const r of rodapes) if (r.height > 0 && r.top > alturaDaTela / 2) maior = Math.max(maior, alturaDaTela - r.top);
 return maior > 0 ? Math.round(maior + FOLGA) : null;
}

function medir(): number | null {
 const rects = [...document.querySelectorAll<HTMLElement>(RODAPES)].map(e => e.getBoundingClientRect()).map(r => ({ top: r.top, height: r.height }));
 return distanciaDoFim(rects, window.innerHeight);
}

function Toast({ item }: { item: Item }) {
 const left = useRef(TOAST_MS);
 const started = useRef(0);
 const timer = useRef<number | undefined>(undefined);
 const preso = useRef(false);
 const arm = () => { window.clearTimeout(timer.current); started.current = Date.now(); timer.current = window.setTimeout(dismissToast, left.current); };
 // SÃ³ o foco do teclado (:focus-visible) segura o aviso, para dar tempo de chegar ao "Desfazer" com Tab.
 const hold = (e: FocusEvent<HTMLDivElement>) => {
  if (preso.current || !(e.target instanceof HTMLElement) || !e.target.matches(':focus-visible')) return;
  preso.current = true; window.clearTimeout(timer.current); left.current = Math.max(2000, left.current - (Date.now() - started.current));
 };
 const release = (e: FocusEvent<HTMLDivElement>) => { if (!preso.current || e.currentTarget.contains(e.relatedTarget as Node | null)) return; preso.current = false; arm(); };
 useEffect(() => { arm(); return () => window.clearTimeout(timer.current); // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 return <div className="ui-toast" onFocus={hold} onBlur={release}
  onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); dismissToast(); } }}>
  <p className="ui-toast-text" aria-hidden="true">{item.message}</p>
  {item.undo ? <button type="button" onClick={() => { const run = item.undo!; dismissToast(); run(); }}>Desfazer</button> : null}
 </div>;
}

/**
 * Monte UMA vez (em App). A regiÃ£o role=status existe sempre, com sÃ³ o texto, para o leitor anunciar o aviso uma vez;
 * o botÃ£o Desfazer fica fora da regiÃ£o, alcanÃ§Ã¡vel por Tab.
 */
export function ToastHost() {
 const item = useSyncExternalStore(subscribe, () => current, () => null);
 const [fim, setFim] = useState<number | null>(null);
 // Troca de tela: some (fora o aviso que acabou de nascer).
 useEffect(() => {
  const sair = () => { if (current && deveSumirAoNavegar(current.at, performance.now())) dismissToast(); };
  window.addEventListener('hashchange', sair);
  window.addEventListener('popstate', sair);
  return () => { window.removeEventListener('hashchange', sair); window.removeEventListener('popstate', sair); };
 }, []);
 // PosiÃ§Ã£o acima do rodapÃ© da tela atual; mede de novo enquanto o aviso estÃ¡ na tela (a tela pode mudar por baixo dele).
 useLayoutEffect(() => {
  if (!item) return;
  const atualizar = () => setFim(medir());
  atualizar();
  const intervalo = window.setInterval(atualizar, 200);
  window.addEventListener('resize', atualizar);
  return () => { window.clearInterval(intervalo); window.removeEventListener('resize', atualizar); };
 }, [item]);
 return <div className="ui-toast-wrap" style={item && fim !== null ? { bottom: `${fim}px` } : undefined}>
  <div role="status" aria-live="polite" aria-atomic="true" className="visually-hidden">{item && !item.silent ? item.message : ''}</div>
  {item ? <Toast key={item.id} item={item} /> : null}
 </div>;
}
