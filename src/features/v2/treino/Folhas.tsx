import type { Exercise } from '../../../application/repository';
import { MAX_SETS } from '../../../domain/exerciseDraft';
import { GROUP_LABEL, muscleGroupOf } from '../../../domain/muscleGroups';
import type { Experience, Place } from '../../../domain/onboarding';
import { extraSwapOptions, swapOptions } from '../../../domain/swap';
import { exerciseImageId } from '../../../domain/exerciseImages';
import { OPCOES_RIR, passoFaixa } from '../../../domain/treinoV2';
import { Contador, Folha, Miniatura } from '../../../ui/v2/v2';

export interface Prescricao { series: number; reps: string; rir: string }

/** Folha da pílula "2 × 5–8": séries (−/+), repetições (as faixas do editor) e RIR (ou o do plano). */
export function FolhaPrescricao({ nome, valor, onChange, onClose, comRir = true }: { nome: string; valor: Prescricao; onChange: (p: Prescricao) => void; onClose: () => void; comRir?: boolean }) {
 const { series, reps, rir } = valor;
 return <Folha titulo={nome} onClose={onClose} rotuloFechar="Pronto">
  <div className="fp-linha"><span className="fp-rotulo">Séries</span>
   <Contador valor={series} menosLabel="Menos séries" maisLabel="Mais séries" podeMenos={series > 1} podeMais={series < MAX_SETS}
    onMenos={() => onChange({ ...valor, series: series - 1 })} onMais={() => onChange({ ...valor, series: series + 1 })} />
  </div>
  <div className="fp-linha"><span className="fp-rotulo">Repetições</span>
   {reps ? <Contador valor={reps} menosLabel="Menos repetições" maisLabel="Mais repetições"
    onMenos={() => onChange({ ...valor, reps: passoFaixa(reps, -1) })} onMais={() => onChange({ ...valor, reps: passoFaixa(reps, 1) })} />
    : <span className="fp-livre">pelo tempo</span>}
  </div>
  {comRir ? <div className="fp-rir">
   <span className="fp-rotulo" id="fp-rir">RIR (repetições que sobram no fim da série)</span>
   <div className="v2-opcoes" role="radiogroup" aria-labelledby="fp-rir">
    {['', ...OPCOES_RIR].map(o => <button key={o || 'plano'} type="button" role="radio" aria-checked={rir === o} className="v2-opcao" onClick={() => onChange({ ...valor, rir: o })}>{o ? `RIR ${o}` : 'Do plano'}</button>)}
   </div>
  </div> : null}
 </Folha>;
}

/** Trocar de vez: as alternativas do exercício (as do JSON do dono) primeiro, depois as do app. */
export function opcoesDeTroca(sourceId: string, alt: readonly string[] | undefined, catalogo: Readonly<Record<string, Exercise>>, presentes: readonly string[], place?: Place | null, exp?: Experience | null): string[] {
 const fora = new Set([sourceId, ...presentes].map(exerciseImageId));
 const vistos = new Set<string>();
 const out: string[] = [];
 for (const id of [...(alt ?? []), ...swapOptions(sourceId, place, exp, presentes), ...extraSwapOptions(sourceId, catalogo, place, exp, presentes)]) {
  const identidade = exerciseImageId(id);
  if (!Object.hasOwn(catalogo, id) || fora.has(identidade) || vistos.has(identidade)) continue;
  vistos.add(identidade); out.push(id);
 }
 return out;
}

export function FolhaTrocar({ nome, opcoes, catalogo, onEscolher, onClose }: { nome: string; opcoes: readonly string[]; catalogo: Readonly<Record<string, Exercise>>; onEscolher: (id: string) => void; onClose: () => void }) {
 return <Folha titulo={`Trocar ${nome}`} onClose={onClose}>
  {opcoes.length ? <div className="ft-lista">
   {opcoes.map(id => { const ex = catalogo[id]!, g = muscleGroupOf(id, ex); return <button key={id} type="button" className="ft-opcao" onClick={() => { onClose(); onEscolher(id); }}>
    <Miniatura id={id} ex={ex} size={44} raio={12} />
    <span className="ft-texto"><span className="ft-nome">{ex.n}</span><span className="ft-grupo">{g ? GROUP_LABEL[g] : 'Exercício'}</span></span>
   </button>; })}
  </div> : <p className="v2-folha-texto">Não há outra opção parecida no app. Use "Adicionar exercício" para escolher na Biblioteca.</p>}
 </Folha>;
}

/** Renomear (Montar, Criar): um campo e "Salvar nome". */
export function FolhaNome({ titulo, valor, onSalvar, onClose }: { titulo: string; valor: string; onSalvar: (nome: string) => void; onClose: () => void }) {
 const salvar = (form: HTMLFormElement) => { const v = String(new FormData(form).get('nome') ?? '').trim(); if (v) { onSalvar(v); onClose(); } };
 return <Folha titulo={titulo} onClose={onClose} rotuloFechar="Cancelar">
  <form className="fn-form" onSubmit={e => { e.preventDefault(); salvar(e.currentTarget); }}>
   <label className="v2-campo">Nome do treino<input name="nome" defaultValue={valor} maxLength={24} required autoComplete="off" /></label>
   <button type="submit" className="v2-btn">Salvar nome</button>
  </form>
 </Folha>;
}
