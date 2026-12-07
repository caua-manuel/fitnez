// Dados de teste da T5.1 (revisão do dono na T4 e T5). Nada aqui vai para o app.
// Cardápio como o assistente grava (mealPlan.ts, ADR 013): em cada refeição, uma opção por tipo de dia, chave "t1"
// ("Dia de treino") e "d1" ("Dia de descanso"), com a lista de alimentos. É a causa do "Dia de treino ou dia de descanso".
import { QUINTA, estadoT4 } from './t4';
import { estadoT5 } from './t5';

export { QUINTA };
/** Quarta, 03/12/2025: dia de descanso na rotina da T2 (a quinta é dia de treino). */
export const QUARTA = '2025-12-03';

type Item = [string, string, number];
const opcao = (key: 't1' | 'd1', kcal: number, p: number, itens: Item[]) => ({
 key, name: key === 't1' ? 'Dia de treino' : 'Dia de descanso', kcal, p, c: 50, g: 12,
 items: itens.map(i => i[0]), foods: itens.map(i => ({ id: i[1], qty: i[2] })),
});
const ovos: Item[] = [['Ovo cozido: 100 g', 'ovo_cozido', 100], ['Pão de forma integral: 50 g', 'pao_forma_integral', 50]];
const prato: Item[] = [['Arroz branco: 150 g', 'arroz_branco', 150], ['Peito de frango: 150 g', 'frango_peito', 150]];
const iogurte: Item[] = [['Iogurte natural: 170 g', 'iogurte_desnatado', 170], ['Banana prata: 70 g', 'banana_prata', 70]];

export function cardapioPorTipo() {
 return {
  cafe: [opcao('t1', 510, 30, ovos), opcao('d1', 450, 28, ovos)],
  almoco: [opcao('t1', 710, 55, prato), opcao('d1', 650, 50, prato)],
  lanche: [opcao('t1', 240, 18, iogurte), opcao('d1', 200, 16, iogurte)],
  pos: [],
  jantar: [opcao('t1', 610, 45, prato), opcao('d1', 560, 42, prato)],
 };
}

/** Quinta da T4 com o cardápio do assistente e nada registrado ainda. */
export function estadoT51() {
 const s = estadoT4();
 (s.catalog as { diet: unknown }).diet = cardapioPorTipo();
 const dias = s.history.days as Record<string, Record<string, unknown>>;
 dias[QUINTA] = { ...dias[QUINTA], diet: { pick: {}, eaten: {}, skip: {}, water: 0, crea: false } };
 return s;
}

const arquivo = (state: unknown) => JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state });
export const backupT51 = () => arquivo(estadoT51());

/** Estado da T5 sem nenhum treino feito: 0 semanas cumpridas (a tela mostra "Semana 1 de 12"). */
export const backupSemTreinos = () => { const s = estadoT5(); return arquivo({ ...s, history: { ...s.history, days: {} } }); };
