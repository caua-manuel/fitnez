// Dados de teste iguais aos do desenho da T2 (docs/redesenho/telas/r2/01 a 03). Usado por tests/visual/t2.spec.ts e
// tests/e2e/v2-t2.spec.ts. Nada aqui vai para o app. Só dados (o Playwright não carrega módulos de src/ que importam JSON).
// O desenho diz "Quinta, 4 de dezembro": em 2025 o dia 4 de dezembro caiu numa quinta, então o relógio vai para 2025.
import { readFileSync } from 'node:fs';
import { planoDesenho, respostasDesenho } from './t1';

const json = (file: string) => JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8'));
const dietaBase = json('data/diet.json'), receitas = json('data/recipes.json');

export const QUINTA = '2025-12-04';
export const SABADO = '2025-12-06';
export const DATA_QUINTA = new Date(`${QUINTA}T12:00:00`);
export const DATA_SABADO = new Date(`${SABADO}T12:00:00`);
const INICIO = '2025-11-17';

const feito = (sessionId: string) => ({ acts: { gym: true }, workouts: { [sessionId]: { sessionId, startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 100 } }, log: {} });
const refeicao = (key: string, kcal: number) => ({ key, name: 'Refeição', kcal, p: 30, c: 40, g: 10 });

/**
 * Rotina S Sup A · T Pern B · Q – · Q Pern A · S Sup B · S – · D –, desde 17/11. Na quinta a ofensiva é 12: 10 dias
 * planejados feitos e 2 treinos extras em quartas livres. No sábado é 13: quinta e sexta feitas e uma quarta extra a menos.
 */
function historico(dia: 'quinta' | 'sabado') {
 const dias: Record<string, Record<string, unknown>> = {};
 for (const d of ['2025-11-17', '2025-11-18', '2025-11-20', '2025-11-21', '2025-11-24', '2025-11-25', '2025-11-27', '2025-11-28', '2025-12-01', '2025-12-02']) {
  const wd = (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7;
  dias[d] = feito(['SA', 'PB', '', 'PA', 'SB'][wd]!);
 }
 dias['2025-11-26'] = feito('PA');
 if (dia === 'quinta') dias['2025-11-19'] = feito('SA');
 else { dias['2025-12-04'] = feito('PA'); dias['2025-12-05'] = feito('SB'); }
 // Dieta da quinta: café, almoço e pós-treino marcados (1.180 kcal); faltam o lanche e o jantar. Água: 3 copos de 500 ml.
 dias[QUINTA] = { ...dias[QUINTA], diet: { pick: {}, eaten: { cafe: true, almoco: true, pos: true }, skip: {}, water: 3, crea: false,
  consumed: { cafe: refeicao('A', 380), almoco: refeicao('A', 620), pos: refeicao('A', 180) } } };
 return dias;
}

/** Peso das últimas 8 semanas, terminando em 70,0 kg (o minigráfico sobe como no desenho). */
function medidas() {
 const pesos = ['68,6', '68,9', '68,4', '69,2', '69,0', '69,5', '69,3', '70,0'];
 const m: Record<string, { p: string }> = {};
 pesos.forEach((p, i) => { m[new Date(Date.UTC(2025, 9, 16 + i * 7)).toISOString().slice(0, 10)] = { p }; });
 return m;
}

const linha = (kcal: number) => ({ kcal, carbs: 250 });
/** Metas da dieta: 2.300 kcal em todos os tipos de dia e 2,5 L de água. */
const metas = () => ({ schema: 1, versions: [{ from: '2025-01-01', targets: {
 days: { perna: linha(2300), academia: linha(2300), jiujitsu: linha(2300), volei: linha(2300), descanso: linha(2300) },
 proteinG: null, fatG: 70, waterL: 2.5,
} }] });

export function estadoT2(dia: 'quinta' | 'sabado' = 'quinta') {
 const gym = (s: string) => ({ k: 'gym', s });
 const onboarding = respostasDesenho();
 return {
  v: 3, revision: 0,
  catalog: { plan: planoDesenho(), diet: dietaBase, recipes: receitas, revision: 0 },
  settings: {
   start: INICIO, startConfirmed: true, theme: 'light', profile: { name: 'Cauã' }, dietTargets: metas(),
   onboarding: { ...onboarding, answers: { ...onboarding.answers, activities: [] } },
   sched: [gym('SA'), gym('PB'), { k: 'rest' }, gym('PA'), gym('SB'), { k: 'rest' }, { k: 'rest' }],
  },
  history: { days: historico(dia), measurements: medidas() }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null,
   prompts: { persistAskedAt: 1, installShownAt: 1 } },
 };
}

/** O arquivo de backup que a tela Perfil importa. */
export const backupT2 = (dia: 'quinta' | 'sabado' = 'quinta') => JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state: estadoT2(dia) });
