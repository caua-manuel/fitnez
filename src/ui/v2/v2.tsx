import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Exercise } from '../../application/repository';
import { exerciseFrames } from '../../domain/exerciseImages';
import { temIlustracao } from '../../domain/divisoes';
import './v2.css';

// Componentes visuais do redesenho v2. Cada valor (tamanho, raio, peso) vem do HTML do desenho (docs/redesenho/html).

const PATHS = {
 voltar: <path d="M15 6l-6 6 6 6" />,
 lapis: <path d="M4 20h4L19 9l-4-4L4 16z" />,
 fechar: <path d="M6 6l12 12M18 6L6 18" />,
 busca: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
 check: <path d="M5 12l5 5 9-10" />,
 abaixo: <path d="M6 9l6 6 6-6" />,
 direita: <path d="M9 6l6 6-6 6" />,
 halter: <path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" />,
} as const;
export type IconeV2Nome = keyof typeof PATHS;

export function IconeV2({ nome, size = 20, peso = 2.4 }: { nome: IconeV2Nome; size?: number; peso?: number }) {
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={peso} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[nome]}</svg>;
}

/** Alça de arrastar (seis pontos cinza). */
export function Alca({ size = 18 }: { size?: number }) {
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="#B4B8C0" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>;
}

export function BotaoVoltar({ href, label = 'Voltar' }: { href: string; label?: string }) {
 return <a className="v2-voltar" href={href} aria-label={label}><IconeV2 nome="voltar" /></a>;
}

/** Bolinhas "Passo N de 3". */
export function Passos({ atual, total = 3 }: { atual: number; total?: number }) {
 return <div className="v2-passos" role="img" aria-label={`Passo ${atual} de ${total}`}>
  {Array.from({ length: total }, (_, i) => <span key={i} className={i < atual ? 'is-on' : undefined} />)}
 </div>;
}

/** Topo das telas do fluxo: voltar, centro (passos ou título curto) e um espaço do tamanho do voltar. */
export function Topo({ voltar, voltarLabel, centro }: { voltar: string; voltarLabel?: string; centro?: ReactNode }) {
 return <div className="v2-topo"><BotaoVoltar href={voltar} label={voltarLabel} />{centro ?? <span />}<span className="v2-topo-espaco" /></div>;
}

export function Titulo({ titulo, sub, tamanho = 28, margem = true }: { titulo: ReactNode; sub?: ReactNode; tamanho?: 28 | 26 | 34; margem?: boolean }) {
 return <div className={margem ? 'v2-titulo' : 'v2-titulo sem-margem'}><h1 className={`v2-h1 v2-h1-${tamanho}`}>{titulo}</h1>{sub ? <span className="v2-sub">{sub}</span> : null}</div>;
}

/** Rodapé fixo com o botão principal. */
export function Rodape({ children, sombra = false, classe }: { children: ReactNode; sombra?: boolean; classe?: string }) {
 return <div className={`v2-rodape${sombra ? ' com-sombra' : ''}${classe ? ` ${classe}` : ''}`}>{children}</div>;
}

/**
 * Ilustração do exercício em fundo pêssego; sem ilustração, um halter neutro (T5.5).
 * Os WebP dos exercícios ficam fora do precache: sem conexão (ou se a imagem falhar) mostra o halter.
 */
export function Miniatura({ id, size, raio, classe }: { id: string; ex?: Pick<Exercise, 'n'> | null; size: number; raio: number; classe?: string }) {
 const [falhou, setFalhou] = useState(false);
 const file = temIlustracao(id) && !falhou && navigator.onLine ? exerciseFrames(id)[0] : undefined;
 // T5.5: sem ilustração, um halter neutro no lugar da inicial do nome (a letra solta parecia um selo, como o "E" da Extensão de quadril).
 return <span className={`v2-mini${classe ? ` ${classe}` : ''}`} style={{ width: size, height: size, borderRadius: raio }}>
  {file ? <img src={`${import.meta.env.BASE_URL}img/exercise/${file}`} alt="" style={{ height: size }} decoding="async" onError={() => setFalhou(true)} /> : <span className="v2-mini-inicial"><IconeV2 nome="halter" size={Math.round(size * 0.46)} /></span>}
 </span>;
}

/** Segmentado em pílula: um botão por opção, com aria-pressed. */
export function Segmentado<T extends string | number>({ opcoes, valor, onChange, rotulo, cheio = false }: { opcoes: readonly { id: T; label: string }[]; valor: T; onChange: (v: T) => void; rotulo: string; cheio?: boolean }) {
 return <div className={`v2-seg${cheio ? ' v2-seg-cheio' : ''}`} role="group" aria-label={rotulo}>
  {opcoes.map(o => <button key={String(o.id)} type="button" aria-pressed={o.id === valor} onClick={() => onChange(o.id)}>{o.label}</button>)}
 </div>;
}

/** "−  N  +" em pílula cinza. */
export function Contador({ rotulo, valor, onMenos, onMais, menosLabel, maisLabel, podeMenos = true, podeMais = true }: {
 rotulo?: string; valor: ReactNode; onMenos: () => void; onMais: () => void; menosLabel: string; maisLabel: string; podeMenos?: boolean; podeMais?: boolean;
}) {
 return <span className="v2-contador">
  {rotulo ? <span className="v2-contador-rotulo">{rotulo}</span> : null}
  <span className="v2-contador-pilula">
   <button type="button" aria-label={menosLabel} disabled={!podeMenos} onClick={onMenos}>−</button>
   <span className="v2-contador-valor" aria-live="polite">{valor}</span>
   <button type="button" aria-label={maisLabel} disabled={!podeMais} onClick={onMais}>+</button>
  </span>
 </span>;
}

/** Folha que sobe de baixo, presa à tela atual (fecha no Esc, no fundo e no botão). Não é um fluxo: uma decisão só. */
export function Folha({ titulo, onClose, children, rodape, rotuloFechar = 'Fechar' }: { titulo: string; onClose: () => void; children: ReactNode; rodape?: ReactNode; rotuloFechar?: string }) {
 const id = useId();
 const ref = useRef<HTMLDivElement>(null);
 const fechar = useRef(onClose);
 fechar.current = onClose;
 useEffect(() => {
  const antes = document.activeElement as HTMLElement | null;
  // Primeiro controle do corpo; sem nenhum, o botão de fechar (querySelector com vírgula pegaria o "Fechar", que vem antes).
  const el = ref.current;
  (el?.querySelector<HTMLElement>('.v2-folha-corpo button:not(:disabled), .v2-folha-corpo input:not(:disabled)') ?? el?.querySelector<HTMLElement>('.v2-folha-fechar'))?.focus();
  const esc = (e: KeyboardEvent) => {
   if (e.key === 'Escape') { fechar.current(); return; }
   // Tab fica dentro da folha (aria-modal): do último controle volta ao primeiro, e o contrário com Shift.
   if (e.key !== 'Tab' || !el) return;
   const itens = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled)')].filter(x => x.offsetParent !== null);
   if (!itens.length) return;
   const primeiro = itens[0]!, ultimo = itens[itens.length - 1]!;
   if (e.shiftKey && (document.activeElement === primeiro || !el.contains(document.activeElement))) { e.preventDefault(); ultimo.focus(); }
   else if (!e.shiftKey && (document.activeElement === ultimo || !el.contains(document.activeElement))) { e.preventDefault(); primeiro.focus(); }
  };
  document.addEventListener('keydown', esc);
  return () => { document.removeEventListener('keydown', esc); if (antes?.isConnected) antes.focus(); };
 }, []);
 return <div className="v2-folha-fundo" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
  <div className="v2-folha" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref}>
   <span className="v2-folha-alca" aria-hidden="true" />
   <div className="v2-folha-topo"><h2 id={id}>{titulo}</h2><button type="button" className="v2-folha-fechar" onClick={onClose}>{rotuloFechar}</button></div>
   <div className="v2-folha-corpo">{children}</div>
   {rodape ? <div className="v2-folha-rodape">{rodape}</div> : null}
  </div>
 </div>;
}

export interface AcaoMenu { label: string; onClick: () => void; perigo?: boolean; desligado?: boolean }

/** Menu de ações em folha: botões grandes, sem lista com marcadores. */
export function MenuAcoes({ titulo, acoes, onClose }: { titulo: string; acoes: readonly AcaoMenu[]; onClose: () => void }) {
 return <Folha titulo={titulo} onClose={onClose}>
  <div className="v2-acoes">
   {acoes.map(a => <button key={a.label} type="button" className={a.perigo ? 'is-perigo' : undefined} disabled={a.desligado} onClick={() => { onClose(); a.onClick(); }}>{a.label}</button>)}
  </div>
 </Folha>;
}

export function Confirmar({ titulo, texto, confirmar, onConfirmar, onClose }: { titulo: string; texto: string; confirmar: string; onConfirmar: () => void; onClose: () => void }) {
 return <Folha titulo={titulo} onClose={onClose} rotuloFechar="Cancelar" rodape={<button type="button" className="v2-btn v2-btn-perigo" onClick={() => { onClose(); onConfirmar(); }}>{confirmar}</button>}>
  <p className="v2-folha-texto">{texto}</p>
 </Folha>;
}

/** Arrastar para reordenar pela alça (ponteiro). O teclado usa "Mover para cima/baixo" no menu da linha. */
export function useArrastar(onMover: (de: number, para: number) => void) {
 const estado = useRef<{ de: number; y: number; altura: number; el: HTMLElement } | null>(null);
 const limpar = () => { const s = estado.current; if (s) { s.el.style.transform = ''; s.el.classList.remove('is-arrastando'); } estado.current = null; };
 return (indice: number) => ({
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
   const linha = e.currentTarget.closest<HTMLElement>('[data-linha]');
   if (!linha) return;
   e.preventDefault();
   e.currentTarget.setPointerCapture?.(e.pointerId);
   estado.current = { de: indice, y: e.clientY, altura: linha.getBoundingClientRect().height, el: linha };
   linha.classList.add('is-arrastando');
  },
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
   const s = estado.current; if (!s) return;
   s.el.style.transform = `translateY(${e.clientY - s.y}px)`;
  },
  onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
   const s = estado.current; if (!s) return;
   const passos = Math.round((e.clientY - s.y) / Math.max(1, s.altura));
   limpar();
   if (passos) onMover(s.de, s.de + passos);
  },
  onPointerCancel: limpar,
 });
}

/** Cores dos treinos (chips e quadrados da semana), em rodízio. */
export const CORES_TREINO = ['brand', 'lime', 'pink', 'lavender'] as const;
export const corDoTreino = (i: number) => CORES_TREINO[((i % CORES_TREINO.length) + CORES_TREINO.length) % CORES_TREINO.length];
/** Letras da tela Criar: roxo, lima, rosa e laranja. */
export const CORES_LETRA = ['brand', 'lime', 'pink', 'flame'] as const;
export const corDaLetra = (i: number) => CORES_LETRA[i % CORES_LETRA.length];
