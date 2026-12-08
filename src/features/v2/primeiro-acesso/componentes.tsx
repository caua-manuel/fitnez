import type { ReactNode } from 'react';

// Cartões do primeiro acesso (html/r6): com bolinha (escolha única) e com quadrado (várias). Usados nas perguntas e no Plano pronto.

const CHECK = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>;

export function Radio({ ativo, titulo, sub, icone, onClick }: { ativo: boolean; titulo: string; sub?: string; icone?: ReactNode; onClick: () => void }) {
 return <button type="button" role="radio" aria-checked={ativo} className={`pa-cartao${ativo ? ' is-on' : ''}`} onClick={onClick}>
  {icone ? <span className="pa-icone">{icone}</span> : null}
  <span className="pa-textos"><span className="pa-t">{titulo}</span>{sub ? <span className="pa-s">{sub}</span> : null}</span>
  <span className="pa-radio" aria-hidden="true" />
 </button>;
}

export function Marca({ ativo, titulo, sub, onClick }: { ativo: boolean; titulo: string; sub?: string; onClick: () => void }) {
 return <button type="button" role="checkbox" aria-checked={ativo} className={`pa-cartao${ativo ? ' is-on' : ''}`} onClick={onClick}>
  <span className="pa-textos"><span className="pa-t">{titulo}</span>{sub ? <span className="pa-s">{sub}</span> : null}</span>
  <span className="pa-check" aria-hidden="true">{ativo ? CHECK : null}</span>
 </button>;
}
