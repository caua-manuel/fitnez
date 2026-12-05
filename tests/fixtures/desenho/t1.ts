// Dados de teste iguais aos do desenho da T1 (docs/redesenho/telas/r2/04 a 06 e r5/01 a 07).
// Usado por tests/visual/t1.spec.ts e tests/e2e/v2-t1.spec.ts. Nada aqui vai para o app.
// Só dados: o Playwright não carrega módulos de src/ que importam JSON. Os rascunhos das divisões prontas
// nascem pelo próprio app (botão "Usar"), como a pessoa faria.
import { readFileSync } from 'node:fs';
import type { Exercise, Plan } from '../../../src/application/repository';
import type { ManualDraft } from '../../../src/domain/manualPlan';

const json = (file: string) => JSON.parse(readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8'));
const planData = json('data/plan.json'), diet = json('data/diet.json'), recipes = json('data/recipes.json');

/** Quinta-feira, 03/12/2026: "Pernas A" é o treino de hoje; o plano começou em 16/11 ("semana 3 de 12"). */
export const HOJE = '2026-12-03';
export const DATA = new Date(`${HOJE}T12:00:00`);
const INICIO = '2026-11-16';

const ex = (base: Exercise, n: string, s: number, r: string): Exercise => ({ ...base, n, s: [s, s, s], r: [r, r, r] });

/** Plano dos 4 treinos do desenho. A ordem de `ex` começa pelos exercícios da Biblioteca do desenho (r5/05). */
export function planoDesenho(): Plan {
 const orig: Plan = structuredClone(planData.plan);
 const o = orig.ex;
 const primeiros: Record<string, Exercise> = {
  supino: ex(o.supino!, 'Supino reto', 4, '5–8'),
  inclinado: ex(o.inclinado!, 'Supino inclinado', 3, '8–12'),
  cruc: ex(o.cruc!, 'Crucifixo', 3, '10–15'),
  barra: ex(o.barra!, 'Barra fixa', 3, '5–8'),
  face: ex(o.face!, 'Face pull', 3, '12–15'),
  rosca_b: ex(o.rosca_b!, 'Rosca com barra', 3, '8–12'),
 };
 const pernasA: Record<string, Exercise> = {
  agach: ex(o.agach!, 'Agachamento com barra', 4, '6–8'),
  leg: ex(o.leg!, 'Leg press', 3, '10–12'),
  bulg: ex(o.bulg!, 'Agachamento búlgaro', 4, '8–10 por perna'),
  stiff: ex(o.stiff!, 'Stiff com barra', 4, '6–10'),
  mesa: ex(o.mesa!, 'Mesa flexora', 3, '10–15'),
  pant_pe: ex(o.pant_pe!, 'Panturrilha em pé', 3, '12–15'),
 };
 const resto = Object.fromEntries(Object.entries(o).filter(([id]) => !(id in primeiros) && !(id in pernasA)));
 const plan: Plan = { ...orig, ex: { ...primeiros, ...pernasA, ...resto }, sess: {}, order: ['PA', 'SA', 'PB', 'SB'] };
 plan.sess.PA = { name: 'Pernas A', sub: 'Quadríceps e posterior', min: '50 min', ex: ['agach', 'leg', 'bulg', 'stiff', 'mesa', 'pant_pe'] };
 plan.sess.SA = { name: 'Superior A', sub: 'Peito, costas e ombros', min: '55 min', ex: ['supino', 'puxada', 'press_a', 'inclinado', 'face', 'tri_a'] };
 plan.sess.PB = { name: 'Pernas B', sub: 'Glúteos e posterior', min: '45 min', ex: ['hip_l', 'stiff', 'pant_pe', 'leg', 'mesa'] };
 plan.sess.SB = { name: 'Superior B', sub: 'Costas e braços', min: '50 min', ex: ['remada_b', 'lat_a', 'rosca_a', 'barra', 'cruc', 'rosca_b'] };
 return plan;
}

const feito = (sessionId: string) => ({ sessionId, startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 100 });
const series = (kg: number, reps: number, n: number) => Array.from({ length: n }, () => ({ kg: String(kg), reps: String(reps), done: true }));

/** Histórico: Pernas A na quinta passada (as cargas do Detalhe), Superior B "sexta passada", Superior A "há 3 dias", Pernas B "há 2 dias". */
export function historicoDesenho() {
 return {
  '2026-11-26': { acts: { gym: true }, workouts: { PA: feito('PA') }, log: {
   agach: series(60, 7, 4), leg: series(140, 11, 3), bulg: series(20, 9, 4), stiff: series(50, 8, 4), mesa: series(35, 12, 3), pant_pe: series(40, 13, 3),
  } },
  '2026-11-27': { acts: { gym: true }, workouts: { SB: feito('SB') }, log: {} },
  '2026-11-30': { acts: { gym: true }, workouts: { SA: feito('SA') }, log: {} },
  '2026-12-01': { acts: { gym: true }, workouts: { PB: feito('PB') }, log: { hip_l: series(80, 9, 3) } },
 };
}

/** Respostas guardadas do primeiro acesso: 4 dias e jiu-jitsu (a divisão recomendada é "Upper / Lower + esporte"). */
export function respostasDesenho() {
 return {
  v: 1, appliedOn: '2026-11-16', dietTargetsDisabled: false, hideDietNumbers: false,
  answers: { goal: 'saude', duration: 'medio', place: 'academia', daysPerWeek: 4, experience: 'intermediario', activities: [{ kind: 'luta', days: [2, 5] }] },
 };
}

/** Estado completo (v3) com o plano do desenho, a semana S Sup A · T Pern B · Q Pern A · S Sup B e as respostas. */
export function estadoDesenho() {
 const plan = planoDesenho();
 const gym = (s: string) => ({ k: 'gym', s });
 return {
  v: 3, revision: 0, catalog: { plan, diet, recipes, revision: 0 },
  settings: {
   start: INICIO, startConfirmed: true, theme: 'light', onboarding: respostasDesenho(),
   sched: [gym('SA'), gym('PB'), { k: 'rest' }, gym('PA'), gym('SB'), { k: 'rest' }, { k: 'rest' }],
  },
  history: { days: historicoDesenho(), measurements: {} }, snapshots: {}, recovery: {},
  meta: { initializedAt: 1, updatedAt: 1, migrationCompleted: true, migrationStatus: 'none', migrationWarnings: [], lastBackupGeneratedAt: null, lastBackupConfirmedAt: null,
   prompts: { persistAskedAt: 1, installShownAt: 1 } },
 };
}

/** O arquivo de backup que a tela Perfil importa. */
export const backupDesenho = () => JSON.stringify({ v: 3, app: 'treino12', exportedAt: 1, state: estadoDesenho() });

// ---------- rascunhos (sessionStorage, chave treino12:v2-rascunho) ----------
export const CHAVE_RASCUNHO = 'treino12:v2-rascunho';
const PERFIL = { experience: 'intermediario', duration: 'medio', place: 'academia' } as const;
/** Criar minha divisão com 4 treinos nomeados (r5/03). */
export function rascunhoCriar(): ManualDraft {
 return { ...PERFIL, free: true, origin: 'propria', title: 'Minha divisão', nextExercise: 1, week: Array(7).fill(null),
  days: ['Peito e tríceps', 'Costas e bíceps', 'Pernas', 'Ombros e core'].map(name => ({ name, type: 'outro' as const, exercises: [] })) };
}

/** "Push" com 3 exercícios, para a Biblioteca (r5/05). */
export function rascunhoPush(): ManualDraft {
 return { ...PERFIL, free: true, origin: 'propria', title: 'Minha divisão', nextExercise: 4, week: Array(7).fill(null),
  days: [{ name: 'Push', type: 'outro', exercises: ['supino', 'inclinado', 'cruc'].map((sourceId, i) => ({ key: i + 1, sourceId })) }] };
}
