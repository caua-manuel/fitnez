import { useEffect, useRef, useState, type ReactNode } from 'react';
import { enterDemo } from '../../../app/demo';
import { Frango } from '../../../ui/Frango';
import './inicio-v2.css';

// Boas-vindas (T2, html/r2/03-BoasVindas): Frango acenando, as frases e 3 cartões de opção.
// "Usar o plano padrão" e "Decidir depois" saíram (Funções sem lugar, RELATORIO-T2).
const SETA = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;

export function BoasVindas({ onComecar, onMontar, onEuMesmo, exemplo, aviso, iphone, onBackup }: {
 /** Issue #34: duas telas e a semana já funciona; as perguntas ficam para quem pede treino ou cardápio. */ onComecar: () => void; onMontar: () => void; onEuMesmo: () => void;
 /** A demonstração só aparece quando ainda não há dados da pessoa (regra que já existia). */
 exemplo: boolean;
 /** Aviso de saúde que já ficava nas boas-vindas (texto de saúde não muda). */
 aviso: string;
 /** T5.6: no Safari do iPhone (fora do app instalado), a linha para instalar antes de montar o plano. Não bloqueia. */
 iphone?: ReactNode;
 /** T5.6: quem já tem um backup restaura daqui (sem plano, o app não sai das Boas-vindas). Fora da demonstração. */
 onBackup?: () => void;
}) {
 const titulo = useRef<HTMLHeadingElement>(null);
 const [demo, setDemo] = useState<'idle' | 'busy' | 'error'>('idle');
 useEffect(() => { titulo.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, []);
 const verExemplo = async () => {
  setDemo('busy');
  try { await enterDemo(); } catch { setDemo('error'); }
 };
 return <div className="bv" role="dialog" aria-modal="true" aria-labelledby="bv-h">
  <div className="bv-brilho" aria-hidden="true" />
  <div className="bv-topo">
   <Frango pose="acenando" size={196} className="bv-frango" alt="Frango acenando" />
   <h1 id="bv-h" ref={titulo} tabIndex={-1}>Oi! Eu sou o Frango.</h1>
   <p>Todo mundo começa frango. Eu cresço junto com a sua constância.</p>
   {/* Aviso de saúde que já ficava nas boas-vindas: no espaço livre do desenho, sem mudar o texto. */}
   <p className="bv-aviso">{aviso}</p>
  </div>
  <div className="bv-espaco" />
  <button type="button" className="bv-principal" onClick={onComecar}>
   <span className="bv-t">Começar</span>
   <span className="bv-s">Duas escolhas e sua semana está pronta</span>
  </button>
  <div className="bv-opcoes">
   <button type="button" className="bv-opcao" onClick={onMontar}>
    <span className="bv-icone"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" /></svg></span>
    <span className="bv-textos"><span className="bv-t">Montar meu plano</span><span className="bv-s">8 perguntas: treino e dieta prontos</span></span>
    {SETA}
   </button>
   <button type="button" className="bv-opcao" onClick={onEuMesmo}>
    <span className="bv-icone"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M14 6l4 4" /></svg></span>
    <span className="bv-textos"><span className="bv-t">Eu mesmo monto</span><span className="bv-s">Escolho os exercícios, séries e dias</span></span>
    {SETA}
   </button>
   {exemplo ? <button type="button" className="bv-opcao" disabled={demo === 'busy'} onClick={() => void verExemplo()}>
    <span className="bv-icone"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M10 9l5 3-5 3z" /></svg></span>
    <span className="bv-textos"><span className="bv-t">Ver plano de exemplo</span><span className="bv-s">{demo === 'busy' ? 'Preparando os dados de exemplo…' : 'Explorar o app antes de responder'}</span></span>
    {SETA}
   </button> : null}
   {demo === 'error' ? <p className="bv-erro" role="alert">Não foi possível abrir a demonstração. Seus dados não mudaram. Tente de novo.</p> : null}
  </div>
  {iphone}
  <p className="bv-rodape">Seus dados ficam só neste aparelho.{onBackup ? <> <button type="button" className="bv-backup" aria-haspopup="dialog" onClick={onBackup}>Já tenho um backup</button></> : null}</p>
 </div>;
}
