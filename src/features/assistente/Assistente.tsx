import { useEffect, useRef, useState } from 'react';
import { useData } from '../../app/DataProvider';
import { hrefFor } from '../../app/router';
import { Icon } from '../../ui/icons';
import { showToast } from '../../ui/UndoToast';
import { closeAssistant } from './store';
import { isDemo } from '../../app/demo';
import { BoasVindas } from '../v2/inicio/BoasVindas';
import { PrimeiroAcesso } from '../v2/primeiro-acesso/PrimeiroAcesso';
import { lerProgresso } from '../v2/primeiro-acesso/respostas';
import { hasUserData } from '../../domain/userData';
import { InstallSheet } from '../perfil/InstalarApp';
import { useInstall } from '../../pwa/install';
import type { InstallMode } from '../../pwa/install';
import type { AssistantMode } from './store';
import { AVISO_FIXO } from './assistantText';
import './assistente.css';

// 'Eu mesmo monto' abre as telas novas de divisão (T1 do redesenho v2, ADR 018).
const abrirDivisoes = () => { closeAssistant(); window.location.hash = hrefFor({ tab: 'treino', view: 'divisoes' }); };

// T3 (ADR 023): as perguntas e o Plano pronto são as telas novas de src/features/v2/primeiro-acesso. Daqui ficam só
// "Instale o app primeiro" (no navegador, fora da demonstração) e as Boas-vindas (T2).
type Screen = 'instalar' | 'boas-vindas' | 'perguntas';
/** Instalar antes de montar o plano: no iPhone o app da tela de início não vê os dados do Safari. Só no navegador, fora da demonstração. */
const offersInstall = (m: InstallMode) => m === 'ios-safari' || m === 'prompt';

export function Assistente({ mode }: { mode: AssistantMode }) {
 const { state } = useData();
 const refazer = mode === 'refazer';
 const install = useInstall();
 const canInstall = !refazer && !isDemo() && offersInstall(install.mode);
 // Com respostas guardadas no meio do caminho, o primeiro acesso volta direto na pergunta em que parou (R6).
 const [screen, setScreen] = useState<Screen>(() => (refazer || lerProgresso() ? 'perguntas' : canInstall ? 'instalar' : 'boas-vindas'));
 const [installOpen, setInstallOpen] = useState(false);
 // "Continuar no navegador" vale para a sessão do assistente: o passo não volta sozinho.
 const keptBrowser = useRef(false);
 const heading = useRef<HTMLHeadingElement>(null);
 // O beforeinstallprompt do Android pode chegar depois da abertura; o app instalado no meio do caminho tira o passo.
 useEffect(() => {
  if (canInstall && screen === 'boas-vindas' && !keptBrowser.current) setScreen('instalar');
  else if (install.mode === 'installed' && screen === 'instalar') setScreen('boas-vindas');
 }, [canInstall, install.mode, screen]);
 useEffect(() => { if (screen === 'instalar') { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); } }, [screen]);
 if (!state) return null;

 if (screen === 'perguntas') return <PrimeiroAcesso mode={mode} onSair={() => (refazer ? closeAssistant() : setScreen('boas-vindas'))} />;
 if (screen === 'boas-vindas') {
  // T2 (html/r2/03): a tela nova. "Usar o plano padrão", "Decidir depois" e "Adicionar à tela de início" saíram daqui (Funções sem lugar).
  return <BoasVindas onMontar={() => setScreen('perguntas')} onEuMesmo={abrirDivisoes} exemplo={!isDemo() && !hasUserData(state)} aviso={AVISO_FIXO} />;
 }

 const continueInBrowser = () => { keptBrowser.current = true; setInstallOpen(false); setScreen('boas-vindas'); };
 const installNow = async () => {
  if (install.mode !== 'prompt') { setInstallOpen(true); return; }
  const result = await install.prompt();
  if (result === 'accepted') { keptBrowser.current = true; setScreen('boas-vindas'); showToast('Instalando o app'); }
  else if (result === 'dismissed') showToast('Instalação cancelada. Você pode instalar depois, em Perfil');
  else setInstallOpen(true);
 };
 const ios = install.mode === 'ios-safari';
 return <div className="as" role="dialog" aria-modal="true" aria-labelledby="as-h">
  <div className="as-body">
   <img className="as-app" src={`${import.meta.env.BASE_URL}apple-touch-icon.png`} alt="" width={64} height={64} />
   <p className="as-eyebrow">Antes de começar</p>
   <h1 id="as-h" ref={heading} tabIndex={-1}>Instale o app primeiro</h1>
   <p>{ios ? 'No iPhone, o plano montado no navegador não passa para o app instalado.' : 'Assim o Fitnez abre pelo ícone, como um app, e funciona sem internet.'}</p>
   <p className="muted">{ios ? 'Adicione o Fitnez à tela de início e monte seu plano por lá.' : 'Depois é só montar seu plano.'}</p>
  </div>
  <div className="as-foot">
   <button type="button" className="button block" aria-haspopup={install.mode === 'prompt' ? undefined : 'dialog'} onClick={() => void installNow()}><Icon name="baixar" size={20} />Adicionar à tela de início</button>
   <button type="button" className="as-link as-later" onClick={continueInBrowser}>Continuar no navegador</button>
  </div>
  {installOpen ? <InstallSheet mode={install.mode} onClose={() => setInstallOpen(false)} /> : null}
 </div>;
}
