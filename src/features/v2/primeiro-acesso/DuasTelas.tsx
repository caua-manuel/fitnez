import { useEffect, useRef, useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { aplicarSemana } from '../../../application/comecarSemana';
import { localDayOf } from '../../../domain/planStart';
import { Frango } from '../../../ui/Frango';
import { IconeV2 } from '../../../ui/v2/v2';
import { closeAssistant } from '../../assistente/store';
import { EscolherAtividades, EscolherMeta, type Escolha } from '../semana/EscolhaSemana';
import './primeiro-acesso.css';

/** Primeiro acesso em duas telas (issue #34): a semana pronta para usar, sem montar plano nenhum. */
export function DuasTelas({ onSair }: { onSair: () => void }) {
 const { commit } = useData();
 const [passo, setPasso] = useState(1);
 const [escolha, setEscolha] = useState<Escolha>({ atividades: [], esporte: '' });
 const [tentou, setTentou] = useState(false);
 const [salvando, setSalvando] = useState(false);
 const titulo = useRef<HTMLHeadingElement>(null);
 useEffect(() => { titulo.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [passo]);
 const pronto = async (meta: number) => {
  if (salvando) return;
  setSalvando(true);
  const ok = await commit(s => aplicarSemana(s, { today: localDayOf(Date.now()), atividades: escolha.atividades, meta, esporte: escolha.esporte }));
  if (!ok) { setSalvando(false); return; }
  closeAssistant();
  if (window.location.hash !== '#inicio') window.location.hash = '#inicio';
 };
 return <div className="pa" role="dialog" aria-modal="true" aria-labelledby="pa-h" onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); if (passo === 1) onSair(); else setPasso(1); } }}>
  <div className="pa-corpo" key={passo}>
   <div className="pa-topo">
    <button type="button" className="pa-voltar" aria-label="Voltar" onClick={() => passo === 1 ? onSair() : setPasso(1)}><IconeV2 nome="voltar" /></button>
    <div className="pa-progresso" role="progressbar" aria-label="Progresso" aria-valuemin={1} aria-valuemax={2} aria-valuenow={passo}>{[1, 2].map(i => <span key={i} className={i <= passo ? 'is-on' : undefined} />)}</div>
    <span className="pa-espaco" />
   </div>
   <div className="pa-cabeca"><div className="pa-cabeca-textos">
    <h1 id="pa-h" className="pa-h1" ref={titulo} tabIndex={-1}>{passo === 1 ? 'O que você faz na semana?' : 'Quantas vezes por semana está bom para você?'}</h1>
    <span className="pa-sub">{passo === 1 ? 'Marque tudo o que vale para você.' : 'Conta qualquer atividade, uma por dia. Dá para mudar depois, no Perfil.'}</span>
   </div><Frango pose={passo === 1 ? 'acenando' : 'estagio-2'} size={72} className="pa-frango" /></div>
   {passo === 1 ? <EscolherAtividades valor={escolha} mudar={setEscolha} /> : <EscolherMeta valor={null} escolher={n => void pronto(n)} />}
   {passo === 1 && tentou && !escolha.atividades.length ? <p className="pa-erro" role="alert">Escolha ao menos uma atividade.</p> : null}
  </div>
  {passo === 1 ? <div className="pa-rodape"><button type="button" className="v2-btn" aria-disabled={!escolha.atividades.length || undefined} onClick={() => { if (escolha.atividades.length) setPasso(2); else setTentou(true); }}>Continuar</button></div> : null}
 </div>;
}
