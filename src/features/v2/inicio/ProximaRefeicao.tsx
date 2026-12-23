import { useState } from 'react';
import { hrefFor } from '../../../app/router';
import type { StateV3 } from '../../../application/repository';
import type { DayIso } from '../../../domain/calendar';
import { visibleMeals, type DietOption, type MealKey } from '../../../domain/diet';
import { comiOutraCoisa, opcoesDoDia } from '../../../domain/dietaV2';
import { nomeParaEscolher, proximaRefeicao } from '../../../domain/proximaRefeicao';
import { hasAnyDone } from '../../../domain/workoutRecord';
import { showToast } from '../../../ui/UndoToast';
import { LABEL_NOTE, catalogOf, hasAllergy, isGeneratedDiet } from '../../dieta/dietData';
import { useDietDay } from '../../dieta/useDietDay';
import { NOME } from '../dieta/comum';
import { gravarComida, mostraComida } from './comidaNoInicio';

const MAX = 3;

/** As opções da próxima refeição, pelo nome do prato (issue #30). Registrar é opcional e nada diz que falta. */
export function ProximaRefeicao({ state, hoje }: { state: StateV3; hoje: DayIso }) {
 const { dd, catalog, type, update, mark, snapshotMeal, restoreMeal } = useDietDay(hoje);
 const [visivel, setVisivel] = useState(mostraComida);
 const agora = new Date();
 const meal = proximaRefeicao({ meals: visibleMeals(catalogOf(state)), dia: dd, minuto: agora.getHours() * 60 + agora.getMinutes(), treinou: hasAnyDone(state.history.days[hoje]) });
 if (!visivel || !meal) return null;
 const ops = opcoesDoDia(catalog[meal], type);
 const guardar = (texto: string, fn: (m: MealKey) => void) => { const foto = snapshotMeal(meal); fn(meal); showToast(`${NOME[meal]}: ${texto}`, () => restoreMeal(meal, foto)); };
 const esconder = () => { gravarComida(false); setVisivel(false); showToast('Comida escondida do Início. Para voltar: Perfil, Aparência.', () => { gravarComida(true); setVisivel(true); }); };
 return <section className="ini-card ini-refeicao" aria-label={`Próxima refeição: ${NOME[meal]}`}>
  <div className="ini-agua-topo"><h2 className="ini-proximo-nome">Próxima: {NOME[meal]}</h2><button type="button" className="ini-esconder" onClick={esconder}>Esconder</button></div>
  <div className="ini-refeicao-ops">
   {ops.slice(0, MAX).map((o: DietOption, i) => <button key={o.key} type="button" onClick={() => guardar(nomeParaEscolher(o, i, ops.length), m => mark(m, o))}>{nomeParaEscolher(o, i, ops.length)}</button>)}
   {ops.length > MAX ? <a href={hrefFor({ tab: 'dieta', meal })}>Ver todas</a> : null}
   <button type="button" onClick={() => guardar('comi fora', m => update(d => comiOutraCoisa(d, m, '', null)))}>Comi fora</button>
  </div>
  {ops.length && isGeneratedDiet(catalog) && hasAllergy(state) ? <p className="ini-resumo-s" role="note">{LABEL_NOTE}</p> : null}
  <a className="ini-link" href={hrefFor({ tab: 'dieta', view: 'fim-do-dia' })}>Registrar o dia todo</a>
 </section>;
}
