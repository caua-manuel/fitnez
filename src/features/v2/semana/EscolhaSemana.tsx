import type { AtividadeEscolhida } from '../../../domain/metaSemana';
import { SPORT_LABEL_MAX } from '../../../domain/dayActivity';
import { IconeV2 } from '../../../ui/v2/v2';
import './sua-semana.css';

// As duas escolhas da semana (issue #34), usadas no primeiro acesso e no Perfil.
const FIXAS: [AtividadeEscolhida, string][] = [['academia', 'Academia'], ['bjj', 'Jiu-jitsu'], ['volei', 'Vôlei']];
const ESPORTES = ['Corrida', 'Futebol', 'Yoga'];
export interface Escolha { atividades: AtividadeEscolhida[]; esporte: string }

const Chip = ({ on, nome, onClick }: { on: boolean; nome: string; onClick: () => void }) =>
 <button type="button" className="es-chip" aria-pressed={on} onClick={onClick}>{on ? <IconeV2 nome="check" size={16} peso={3} /> : null}{nome}</button>;

export function EscolherAtividades({ valor, mudar }: { valor: Escolha; mudar: (e: Escolha) => void }) {
 const tem = (a: AtividadeEscolhida) => valor.atividades.includes(a), outro = tem('esporte') && !ESPORTES.includes(valor.esporte);
 const alternar = (a: AtividadeEscolhida) => mudar({ ...valor, atividades: tem(a) ? valor.atividades.filter(x => x !== a) : [...valor.atividades, a] });
 // Um esporte com nome por vez: o registro do dia guarda "outro esporte" sem distinguir qual.
 const esporte = (nome: string) => tem('esporte') && valor.esporte === nome ? alternar('esporte') : mudar({ atividades: [...valor.atividades.filter(x => x !== 'esporte'), 'esporte'], esporte: nome });
 return <>
  <div className="es-chips" role="group" aria-label="Atividades">
   {FIXAS.map(([k, n]) => <Chip key={k} on={tem(k)} nome={n} onClick={() => alternar(k)} />)}
   {ESPORTES.map(n => <Chip key={n} on={tem('esporte') && valor.esporte === n} nome={n} onClick={() => esporte(n)} />)}
   <Chip on={outro} nome="Outro" onClick={() => esporte(outro ? valor.esporte : '')} />
  </div>
  {outro ? <label className="v2-campo">Qual?<input type="text" autoComplete="off" maxLength={SPORT_LABEL_MAX} value={valor.esporte} placeholder="Esporte" onChange={e => mudar({ ...valor, esporte: e.target.value })} /></label> : null}
 </>;
}

export function EscolherMeta({ valor, escolher }: { valor: number | null; escolher: (n: number) => void }) {
 return <div className="es-metas" role="group" aria-label="Vezes por semana">{[1, 2, 3, 4, 5, 6, 7].map(n =>
  <button key={n} type="button" className="es-chip num" aria-pressed={valor === n} aria-label={`${n} ${n === 1 ? 'vez' : 'vezes'} por semana`} onClick={() => escolher(n)}>{n}</button>)}</div>;
}
