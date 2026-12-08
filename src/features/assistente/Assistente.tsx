import { useState } from 'react';
import { useData } from '../../app/DataProvider';
import { hrefFor } from '../../app/router';
import { closeAssistant } from './store';
import { isDemo } from '../../app/demo';
import { BoasVindas } from '../v2/inicio/BoasVindas';
import { PrimeiroAcesso } from '../v2/primeiro-acesso/PrimeiroAcesso';
import { lerProgresso } from '../v2/primeiro-acesso/respostas';
import { hasUserData } from '../../domain/userData';
import type { AssistantMode } from './store';
import { AVISO_FIXO } from './assistantText';
import './assistente.css';

// 'Eu mesmo monto' abre as telas novas de divisão (T1 do redesenho v2, ADR 018).
const abrirDivisoes = () => { closeAssistant(); window.location.hash = hrefFor({ tab: 'treino', view: 'divisoes' }); };

// T3 (ADR 023): as perguntas e o Plano pronto são as telas novas de src/features/v2/primeiro-acesso. Daqui ficam só as
// Boas-vindas (T2). T5.5: o passo "Instale o app primeiro" saiu do começo do app; o convite para instalar fica só no
// cartão do Treino concluído (e em Perfil).
type Screen = 'boas-vindas' | 'perguntas';

export function Assistente({ mode }: { mode: AssistantMode }) {
 const { state } = useData();
 const refazer = mode === 'refazer';
 // Com respostas guardadas no meio do caminho, o primeiro acesso volta direto na pergunta em que parou (R6).
 const [screen, setScreen] = useState<Screen>(() => (refazer || lerProgresso() ? 'perguntas' : 'boas-vindas'));
 if (!state) return null;

 if (screen === 'perguntas') return <PrimeiroAcesso mode={mode} onSair={() => (refazer ? closeAssistant() : setScreen('boas-vindas'))} />;
 // T2 (html/r2/03): a tela nova. "Usar o plano padrão", "Decidir depois" e "Adicionar à tela de início" saíram daqui (Funções sem lugar).
 return <BoasVindas onMontar={() => setScreen('perguntas')} onEuMesmo={abrirDivisoes} exemplo={!isDemo() && !hasUserData(state)} aviso={AVISO_FIXO} />;
}
