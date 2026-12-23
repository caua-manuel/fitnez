import { useEffect } from 'react';
import type { Via } from '../domain/aberturas';
import { localDayOf } from '../domain/planStart';
import type { DataContextValue } from './DataProvider';

// O clique num lembrete abre o app com ?via=aviso (public/sw.js). Lido uma vez e tirado do endereço.
let via: Via = 'icone';
if (new URLSearchParams(window.location.search).get('via') === 'aviso') {
 via = 'aviso';
 window.history.replaceState(window.history.state, '', window.location.pathname + window.location.hash);
}

/** Registra o dia em que o app abriu (issue #26), também quando ele volta à tela num dia novo. Falhar aqui nunca incomoda. */
export function useAberturas(data: DataContextValue, ativo: boolean): void {
 const { repository, refresh, state } = data;
 const aberturas = state?.meta.aberturas;
 useEffect(() => {
  if (!ativo) return;
  const registrar = () => {
   if (document.visibilityState !== 'visible' || aberturas?.[localDayOf(Date.now())]) return;
   void repository.markOpening({ via }).then(refresh).catch(() => undefined);
   via = 'icone';
  };
  registrar();
  document.addEventListener('visibilitychange', registrar);
  return () => document.removeEventListener('visibilitychange', registrar);
 }, [ativo, aberturas, repository, refresh]);
}
