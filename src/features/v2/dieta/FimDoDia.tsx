import { useState } from 'react';
import { useData } from '../../../app/DataProvider';
import { hrefFor } from '../../../app/router';
import type { DayIso } from '../../../domain/calendar';
import type { DietOption, MealKey } from '../../../domain/diet';
import { HORARIO, comiOutraCoisa, nomeDaOpcao, opcoesDoDia } from '../../../domain/dietaV2';
import { Frango } from '../../../ui/Frango';
import { showToast } from '../../../ui/UndoToast';
import { BotaoVoltar } from '../../../ui/v2/v2';
import { visibleMeals } from '../../dieta/dietData';
import { useDietDay } from '../../dieta/useDietDay';
import { OutraCoisa } from './RefeicaoV2';
import { AnelAgua, NOME, litros as litrosL, litrosTexto } from './comum';

// Fim do dia (html/r3/05): aberto pelo lembrete das 20h30 (#dieta/fim-do-dia). Um toque registra a refeição com a
// opção tocada; "Outra coisa" abre o registro livre. A lista é a das refeições sem registro quando a tela abriu.
export function FimDoDia({ dia }: { dia: DayIso }) {
 const { state } = useData();
 const { dd, catalog, type, target, update, mark, unmark, snapshotMeal, restoreMeal } = useDietDay(dia);
 const [lista] = useState<MealKey[]>(() => visibleMeals(catalog).filter(m => !dd.eaten[m]));
 const [outra, setOutra] = useState<MealKey | null>(null);
 if (!state) return null;
 const faltam = lista.filter(m => !dd.eaten[m]).length;
 const tocar = (m: MealKey, o: DietOption, nome: string) => {
  const foto = snapshotMeal(m);
  if (dd.eaten[m] && dd.consumed?.[m]?.key === o.key) { unmark(m); showToast(`${NOME[m]}: registro desfeito`, () => restoreMeal(m, foto)); return; }
  mark(m, o);
  showToast(`${NOME[m]}: ${nome}`, () => restoreMeal(m, foto));
 };
 const outraCoisa = (m: MealKey, n: string, kcal: number | null) => { const foto = snapshotMeal(m); update(d => comiOutraCoisa(d, m, n, kcal)); showToast(`${NOME[m]}: registrado`, () => restoreMeal(m, foto)); };
 const litros = dd.water * 0.5, falta = Math.max(0, Math.round((target.waterL - litros) * 1000));
 const maisAgua = () => { const antes = dd.water; update(d => ({ ...d, water: d.water + 1 })); showToast('Água: + 500 ml', () => update(d => ({ ...d, water: antes }))); };

 return <div className="v2-pagina dv2">
  <div className="dv2-brilho dv2-brilho-pessego" aria-hidden="true" />
  <div className="v2-tela com-rodape dv2-tela dv2-tela-fim">
   <div className="v2-topo"><BotaoVoltar href={hrefFor({ tab: 'dieta' })} label="Voltar para a Dieta" /><span className="dv2-selo">Lembrete das 20h30</span></div>
   <div className="dv2-fim-cabeca">
    <Frango pose="refeicao" size={130} alt="Frango satisfeito com uma tigela de comida" />
    <h1 className="dv2-fim-h">{faltam === 0 ? 'Dia anotado' : faltam === 1 ? 'Falta 1 refeição' : `Faltam ${faltam} refeições`}</h1>
    <span className="dv2-mudo dv2-fim-sub">{faltam === 0 ? 'Todas as refeições de hoje estão registradas.' : 'Toque no que você comeu. Leva 10 segundos.'}</span>
   </div>
   {lista.map(m => <section key={m} className="dv2-card dv2-fim-ref" aria-label={NOME[m]}>
    <h2 className="dv2-fim-nome">{NOME[m]} · {HORARIO[m]}</h2>
    <div className="dv2-chips">
     {opcoesDoDia(catalog[m], type).map((o, i, l) => <button key={o.key} type="button" className="dv2-chip" aria-pressed={Boolean(dd.eaten[m]) && dd.consumed?.[m]?.key === o.key} onClick={() => tocar(m, o, nomeDaOpcao(o, i, l.length))}>{nomeDaOpcao(o, i, l.length)}</button>)}
     <button type="button" className="dv2-chip" aria-pressed={Boolean(dd.eaten[m]) && dd.consumed?.[m]?.key === 'outra'} aria-haspopup="dialog" onClick={() => setOutra(m)}>Outra coisa</button>
    </div>
   </section>)}
   <section className="dv2-card dv2-agua" aria-label="Água">
    <AnelAgua litros={litros} meta={target.waterL} size={40} />
    <span className="dv2-agua-texto"><span className="dv2-agua-v">{falta > 0 ? `Faltam ${litrosL(falta / 1000)} de água` : 'Meta de água batida'}</span><span className="dv2-mudo dv2-p num">{litrosTexto(litros)} de {litrosTexto(target.waterL)} L</span></span>
    <button type="button" className="dv2-btn-agua" onClick={maisAgua}>+ 500 ml</button>
   </section>
  </div>
  <div className="v2-rodape"><a className="v2-btn" href={hrefFor({ tab: 'dieta' })}>Fechar o dia</a></div>
  {outra ? <OutraCoisa nome={NOME[outra]} onRegistrar={(n, k) => outraCoisa(outra, n, k)} onClose={() => setOutra(null)} /> : null}
 </div>;
}
