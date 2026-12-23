import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { ATIVIDADES, metaDaSemana, mudarMeta, nomeDoEsporte } from '../../../domain/metaSemana';
import { opcoesDeEsporte } from '../../../domain/marcarAtividade';
import { Folha } from '../../../ui/v2/v2';
import { EscolherAtividades, EscolherMeta, type Escolha } from '../semana/EscolhaSemana';

/** Meta e atividades no Perfil (issue #34). A meta nova vale desta semana em diante; as passadas não mudam. */
export function SuaSemanaPerfil({ state, hoje, onClose }: { state: StateV3; hoje: DayIso; onClose: () => void }) {
 const { commit } = useData(), s = state.settings;
 const [meta, setMeta] = useState(metaDaSemana(s, hoje));
 const [escolha, setEscolha] = useState<Escolha>(() => ({ atividades: s.semana?.atividades ?? ['academia', ...opcoesDeEsporte(s.sched).map(e => e.key)], esporte: s.semana?.esporte ?? (s.sched.some(d => d?.k === 'esporte') ? nomeDoEsporte(s) : '') }));
 const salvar = () => { void commit(d => {
  const cfg = mudarMeta(d.settings.semana, hoje, meta);
  d.settings.semana = { metas: cfg.metas, atividades: ATIVIDADES.filter(a => escolha.atividades.includes(a)), ...(escolha.atividades.includes('esporte') ? { esporte: escolha.esporte.trim() || 'Esporte' } : {}) };
  return d;
 }); onClose(); };
 return <Folha titulo="Sua semana" onClose={onClose} rotuloFechar="Cancelar" rodape={<button type="button" className="v2-btn" disabled={!escolha.atividades.length} onClick={salvar}>Salvar</button>}>
  <p className="v2-folha-texto">Quantas vezes por semana está bom para você? As semanas passadas não mudam.</p>
  <EscolherMeta valor={meta} escolher={setMeta} />
  <p className="v2-folha-texto">O que você faz</p>
  <EscolherAtividades valor={escolha} mudar={setEscolha} />
 </Folha>;
}
