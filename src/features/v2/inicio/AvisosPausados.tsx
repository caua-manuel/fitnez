import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { notifySupport } from '../../../pwa/notifications';
import { savePush } from '../../../pwa/push';
import { avisosPausados, lojaDoAparelho } from '../../../pwa/renovarLembrete';

/** Depois de uma semana sem abrir, os avisos param sozinhos; aqui a pessoa decide se voltam (issue #32). */
export default function AvisosPausados({ state, hoje }: { state: StateV3; hoje: DayIso }) {
 const { commit } = useData();
 const push = state.settings.notifications?.push;
 const [visivel, setVisivel] = useState(() => notifySupport() === 'granted' && avisosPausados(push?.times, lojaDoAparelho.ler(), hoje));
 const [erro, setErro] = useState(false);
 if (!visivel || !push?.code) return null;
 const { code, times } = push;
 const voltar = () => { setErro(false); void savePush(code, times, true).then(() => setVisivel(false), () => setErro(true)); };
 const desligar = () => { void savePush(code, {}, true).catch(() => undefined); void commit(s => { const p = s.settings.notifications?.push; if (p) p.times = {}; return s; }); setVisivel(false); };
 return <section className="ini-card ini-refeicao" aria-label="Avisos pausados">
  <h2 className="ini-proximo-nome">Bom te ver.</h2>
  <p className="ini-resumo-s">Pausei os avisos nesses dias. Quer que eles voltem?</p>
  {erro ? <p className="ini-resumo-s" role="alert">Não deu para falar com o serviço de lembretes. Tente de novo com internet.</p> : null}
  <div className="ini-respostas"><button type="button" onClick={voltar}>Voltar com os avisos</button><button type="button" onClick={desligar}>Deixar desligados</button></div>
 </section>;
}
