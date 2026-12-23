import { useState } from 'react';
import { useData } from '../../app/DataProvider';
import { hrefFor } from '../../app/router';
import { closeAssistant } from './store';
import { isDemo } from '../../app/demo';
import { BoasVindas } from '../v2/inicio/BoasVindas';
import { DuasTelas } from '../v2/primeiro-acesso/DuasTelas';
import { PrimeiroAcesso } from '../v2/primeiro-acesso/PrimeiroAcesso';
import { lerProgresso } from '../v2/primeiro-acesso/respostas';
import { hasUserData } from '../../domain/userData';
import type { AssistantMode } from './store';
import { AVISO_FIXO } from './assistantText';
import { InstallSheet } from '../perfil/InstalarApp';
import { useInstall } from '../../pwa/install';
import { RestaurarBackup } from './RestaurarBackup';
import './assistente.css';

// 'Eu mesmo monto' abre as telas novas de divisão (T1 do redesenho v2, ADR 018).
// T5.6: troca a rota primeiro e fecha o assistente quando ela já mudou; sem plano, o App reabriria as Boas-vindas na rota antiga.
const abrirDivisoes = () => {
 window.addEventListener('hashchange', () => closeAssistant(), { once: true });
 window.location.hash = hrefFor({ tab: 'treino', view: 'divisoes' });
};

// T3 (ADR 023): as perguntas e o Plano pronto são as telas novas de src/features/v2/primeiro-acesso. Daqui ficam só as
// Boas-vindas (T2). T5.5: o passo "Instale o app primeiro" saiu do começo do app; o convite para instalar fica só no
// cartão do Treino concluído (e em Perfil).
type Screen = 'boas-vindas' | 'semana' | 'perguntas';

export function Assistente({ mode }: { mode: AssistantMode }) {
 const { state } = useData();
 const refazer = mode === 'refazer';
 // Com respostas guardadas no meio do caminho, o primeiro acesso volta direto na pergunta em que parou (R6).
 const [screen, setScreen] = useState<Screen>(() => (refazer || lerProgresso() ? 'perguntas' : 'boas-vindas'));
 // T5.6: no iPhone, o app instalado não vê os dados do Safari. Só no Safari do iOS (fora do app instalado e da
 // demonstração), uma linha nas Boas-vindas com o passo a passo; não bloqueia.
 const install = useInstall();
 const [passos, setPassos] = useState(false);
 const [restaurar, setRestaurar] = useState(false);
 if (!state) return null;
 const iphone = install.mode === 'ios-safari' && !isDemo() ? <div className="bv-iphone" role="note">
  <p>No iPhone, instale antes de montar o plano para não perder nada</p>
  <button type="button" className="bv-iphone-ver" aria-haspopup="dialog" onClick={() => setPassos(true)}>Ver o passo a passo</button>
  {passos ? <InstallSheet mode={install.mode} onClose={() => setPassos(false)} /> : null}
 </div> : null;

 if (screen === 'perguntas') return <PrimeiroAcesso mode={mode} onSair={() => (refazer ? closeAssistant() : setScreen('boas-vindas'))} />;
 if (screen === 'semana') return <DuasTelas onSair={() => setScreen('boas-vindas')} />;
 // T2 (html/r2/03): a tela nova. "Usar o plano padrão", "Decidir depois" e "Adicionar à tela de início" saíram daqui (Funções sem lugar).
 return <><BoasVindas onComecar={() => setScreen('semana')} onMontar={() => setScreen('perguntas')} onEuMesmo={abrirDivisoes} exemplo={!isDemo() && !hasUserData(state)} aviso={AVISO_FIXO} iphone={iphone}
  onBackup={isDemo() ? undefined : () => setRestaurar(true)} />{restaurar ? <RestaurarBackup onClose={() => setRestaurar(false)} onRestaurado={closeAssistant} /> : null}</>;
}
