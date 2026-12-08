// Dados de teste iguais aos do desenho da T4 (docs/redesenho/html/r3/01 a 05). Usado por tests/visual/t4.spec.ts e
// tests/e2e/v2-t4.spec.ts. Nada aqui vai para o app. Parte do estado da T2 (quinta, 4/12/2025, dia de Perna A = treino).
// O desenho chama o lanche B de "Sanduíche" (01 e 05) e de "Sanduíche de peito de peru" (02): aqui fica o nome curto.
// Diferença do desenho: a água é guardada em copos de 500 ml, então "1,4 de 2,5 L" vira 1,5 L (3 copos) e "1,9" vira 2,0.
import { QUINTA, estadoT2 } from './t2';

export { QUINTA };
export const DATA_DIETA = new Date(`${QUINTA}T12:00:00`);
/** O lembrete do Fim do dia toca às 20h30. */
export const DATA_FIM_DO_DIA = new Date(`${QUINTA}T20:30:00`);

type Op = { key: string; name: string; kcal: number; p: number; c: number; g: number; items: string[]; foods: { id: string; qty: number }[]; edited?: boolean };
const op = (key: string, name: string, kcal: number, p: number, c: number, g: number, itens: [string, string, number][], edited?: boolean): Op =>
 ({ key, name, kcal, p, c, g, items: itens.map(i => i[0]), foods: itens.map(i => ({ id: i[1], qty: i[2] })), ...(edited ? { edited } : {}) });

/** Lanche A do desenho 02 (340 kcal) e a versão editada do desenho 03 (375 kcal, 40 g de aveia). */
const iogurte = (editada: boolean) => editada
 ? op('A', 'Iogurte com aveia', 375, 24, 54, 7, [['Iogurte natural · 170 g', 'iogurte_desnatado', 170], ['Aveia em flocos · 40 g', 'aveia_flocos', 40], ['Banana · 1 média', 'banana_prata', 70]], true)
 : op('A', 'Iogurte com aveia', 340, 22, 48, 6, [['Iogurte natural · 170 g', 'iogurte_desnatado', 170], ['Aveia em flocos · 30 g', 'aveia_flocos', 30], ['Banana · 1 média', 'banana_prata', 70]]);

/** Cardápio do assistente (com `foods`, por isso mostra "Trocar"): 4 refeições, sem pós-treino, como no desenho. */
export function cardapioT4(editada = false) {
 return {
  cafe: [op('A', 'Ovos, pão integral e banana', 480, 32, 55, 18, [['Ovo cozido · 2 unidades', 'ovo_cozido', 100], ['Pão de forma integral · 2 fatias', 'pao_forma_integral', 50], ['Banana · 1 média', 'banana_prata', 70]])],
  almoco: [op('A', 'Arroz, feijão, frango e salada', 700, 60, 65, 20, [['Arroz branco · 150 g', 'arroz_branco', 150], ['Feijão carioca · 1 concha', 'feijao_carioca', 100], ['Peito de frango · 150 g', 'frango_peito', 150], ['Salada de folhas com tomate', 'salada_folhas_tomate', 100]])],
  lanche: [iogurte(editada), op('B', 'Sanduíche', 360, 26, 40, 10, [['Pão de forma integral · 2 fatias', 'pao_forma_integral', 50], ['Peito de peru · 60 g', 'peito_peru', 60]])],
  pos: [],
  jantar: [
   op('A', 'Arroz, feijão e carne', 700, 45, 80, 20, [['Arroz branco · 150 g', 'arroz_branco', 150], ['Feijão carioca · 1 concha', 'feijao_carioca', 100], ['Peito de frango · 120 g', 'frango_peito', 120]]),
   op('B', 'Omelete', 600, 40, 50, 25, [['Ovo cozido · 3 unidades', 'ovo_cozido', 150], ['Pão francês · 1 unidade', 'pao_frances', 50]]),
   op('C', 'Sopa', 650, 38, 70, 18, [['Peito de frango · 100 g', 'frango_peito', 100], ['Arroz integral · 100 g', 'arroz_integral', 100], ['Salada de folhas com tomate', 'salada_folhas_tomate', 100]]),
  ],
 };
}

const linha = (kcal: number, carbs: number) => ({ kcal, carbs });
/** Metas do desenho 04: 2.300 kcal e 260 g de carboidrato no treino, 150 g de proteína, 70 g de gordura, 2,5 L de água. */
const metasT4 = () => ({ schema: 1, versions: [{ from: '2025-01-01', targets: {
 days: { perna: linha(2300, 260), academia: linha(2300, 260), jiujitsu: linha(2300, 260), volei: linha(2300, 260), descanso: linha(2000, 200) },
 proteinG: 150, fatG: 70, waterL: 2.5,
} }] });

const comido = (o: Op) => ({ key: o.key, name: o.name, kcal: o.kcal, p: o.p, c: o.c, g: o.g });

/** Quinta do desenho: café e almoço registrados (1.180 kcal, 92 g de proteína), lanche e jantar faltando. */
export function estadoT4(opcoes: { editada?: boolean; copos?: number } = {}) {
 const s = estadoT2('quinta') as ReturnType<typeof estadoT2> & { catalog: { diet: unknown } };
 const diet = cardapioT4(opcoes.editada);
 s.catalog.diet = diet;
 (s.settings as Record<string, unknown>).dietTargets = metasT4();
 // Preferências de comida do cardápio do assistente (sem elas, "Trocar" não acha substituto).
 const onb = s.settings.onboarding as { answers: Record<string, unknown> };
 onb.answers = { ...onb.answers, food: { style: 'tudo', restrictions: [], mealsPerDay: 4, dedication: 'cardapio', dislikes: [], whey: false } };
 const dias = s.history.days as Record<string, Record<string, unknown>>;
 dias[QUINTA] = { ...dias[QUINTA], diet: { pick: {}, eaten: { cafe: true, almoco: true }, skip: {}, water: opcoes.copos ?? 3, crea: false,
  consumed: { cafe: comido(diet.cafe[0]), almoco: comido(diet.almoco[0]) } } };
 return s;
}

/** O arquivo de backup que a tela Perfil importa. */
export const backupT4 = (opcoes: { editada?: boolean; copos?: number } = {}) => JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state: estadoT4(opcoes) });
