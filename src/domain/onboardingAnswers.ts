import type { DayIso } from './calendar';
import { SPORT_LABEL_MAX } from './dayActivity';
import type { Equipment, PainRegion, Priority } from './planEngine';
import { validateProfile } from './profile';

// ---------- respostas ----------
/** `amamentacao`: opção separada da gravidez (ADR 012, P2, adotada pelo orquestrador; aguarda o dono). A tela do passo 0 ainda junta as duas. */
export type SafetyFlag = 'menor18' | 'gestacao' | 'amamentacao' | 'condicao' | 'transtorno';
export type SafetyAnswer = SafetyFlag | 'nenhum';
export type Goal = 'perder' | 'massa' | 'recomp' | 'saude';
export type Experience = 'nunca' | 'iniciante' | 'intermediario';
export type Duration = 'curto' | 'medio' | 'longo';
export type Place = 'academia' | 'casa_equip' | 'casa_livre';
export type FixedKind = 'luta' | 'esporte' | 'corrida';
export type Sex = 'm' | 'f' | 'nao_informar';
export type Lifestyle = 'pouco' | 'moderado' | 'muito';
export type DaysPerWeek = 2 | 3 | 4 | 5 | 6;

/** Atividade fixa. `days`: 0 = segunda ... 6 = domingo. `label` só vale para `esporte` (ex.: "Futebol"). */
export interface FixedActivity { kind: FixedKind; days: number[]; label?: string }
export interface BodyAnswers { sex?: Sex; age?: number; heightCm?: number; weightKg?: number; lifestyle?: Lifestyle }
export interface OnboardingAnswers {
 safety: SafetyAnswer[];
 goal: Goal;
 experience: Experience;
 daysPerWeek: DaysPerWeek;
 duration: Duration;
 place: Place;
 activities: FixedActivity[];
 body?: BodyAnswers;
 /** Bloco do cardápio (ADR 013, conteúdo v2). Opcional: respostas da versão 1 continuam válidas. */
 food?: FoodAnswers;
 /** ADR 015. Só em memória (nada disto entra em StoredAnswers): grupo a priorizar, dores por região, equipamento em casa e se treinou nos últimos 3 meses. */
 priority?: Priority;
 pains?: PainRegion[];
 equipment?: Equipment[];
 trainedRecently?: boolean;
}

// ---------- alimentação (ADR 013) ----------
export type FoodStyle = 'tudo' | 'vegetariano' | 'vegano';
export type FoodRestriction = 'sem_lactose' | 'sem_gluten' | 'ovo' | 'peixe' | 'amendoim' | 'soja';
export type Dedication = 'proteina' | 'cardapio';
export type MealsPerDay = 3 | 4 | 5;
/** `dislikes`: ids da tabela de alimentos (até 40; os grupos da tela somam 34). `whey`: a pessoa marcou que usa whey ou proteína em pó. */
export interface FoodAnswers { style: FoodStyle; restrictions: FoodRestriction[]; mealsPerDay: MealsPerDay; dedication: Dedication; dislikes: string[]; whey: boolean }
export const FOOD_STYLES: readonly FoodStyle[] = ['tudo', 'vegetariano', 'vegano'];
export const FOOD_RESTRICTIONS: readonly FoodRestriction[] = ['sem_lactose', 'sem_gluten', 'ovo', 'peixe', 'amendoim', 'soja'];
export const DEDICATIONS: readonly Dedication[] = ['proteina', 'cardapio'];
export const MEALS_PER_DAY: readonly MealsPerDay[] = [3, 4, 5];
export const FOOD_DISLIKES_MAX = 40;
export const FOOD_ID_RE = /^[a-z0-9_-]{1,40}$/;
const FOOD_KEYS = new Set(['style', 'restrictions', 'mealsPerDay', 'dedication', 'dislikes', 'whey']);

/** Valida o bloco `food` (só valores de listas fechadas). Devolve a mensagem do primeiro erro ou `null`. */
export function checkFoodAnswers(v: unknown): string | null {
 if (!plain(v)) return 'Alimentação: respostas inválidas.';
 for (const k of Object.keys(v)) if (!FOOD_KEYS.has(k)) return `Alimentação: campo não permitido (${k.slice(0, 40)}).`;
 if (!oneOf(FOOD_STYLES, v.style)) return 'Alimentação: escolha como você come.';
 if (!Array.isArray(v.restrictions) || v.restrictions.length > FOOD_RESTRICTIONS.length || v.restrictions.some(r => !oneOf(FOOD_RESTRICTIONS, r)) || new Set(v.restrictions).size !== v.restrictions.length) return 'Alimentação: restrições inválidas.';
 if (!oneOf(MEALS_PER_DAY, v.mealsPerDay)) return 'Alimentação: escolha de 3 a 5 refeições.';
 if (!oneOf(DEDICATIONS, v.dedication)) return 'Alimentação: escolha quanto você quer seguir.';
 if (!Array.isArray(v.dislikes) || v.dislikes.length > FOOD_DISLIKES_MAX || v.dislikes.some(d => typeof d !== 'string' || !FOOD_ID_RE.test(d)) || new Set(v.dislikes).size !== v.dislikes.length) return `Alimentação: marque no máximo ${FOOD_DISLIKES_MAX} alimentos que você não come.`;
 if (typeof v.whey !== 'boolean') return 'Alimentação: responda se usa whey.';
 return null;
}
export const copyFood = (f: FoodAnswers): FoodAnswers => ({ style: f.style, restrictions: [...f.restrictions], mealsPerDay: f.mealsPerDay, dedication: f.dedication, dislikes: [...f.dislikes], whey: f.whey });

export const SAFETY_FLAGS: readonly SafetyFlag[] = ['menor18', 'gestacao', 'amamentacao', 'condicao', 'transtorno'];
export const GOALS: readonly Goal[] = ['perder', 'massa', 'recomp', 'saude'];
export const EXPERIENCES: readonly Experience[] = ['nunca', 'iniciante', 'intermediario'];
export const DAYS_OPTIONS: readonly DaysPerWeek[] = [2, 3, 4, 5, 6];
export const DURATIONS: readonly Duration[] = ['curto', 'medio', 'longo'];
export const PLACES: readonly Place[] = ['academia', 'casa_equip', 'casa_livre'];
export const FIXED_KINDS: readonly FixedKind[] = ['luta', 'esporte', 'corrida'];
export const SEXES: readonly Sex[] = ['m', 'f', 'nao_informar'];
export const LIFESTYLES: readonly Lifestyle[] = ['pouco', 'moderado', 'muito'];
/** 2: bloco `food` (ADR 013). Respostas da versão 1 (sem `food`) continuam válidas. */
export const ONBOARDING_CONTENT_VERSION = 2 as const;

/** Padrões da especificação (seção 1). `safety` começa vazio: "Nenhuma dessas" precisa ser tocado. */
export function defaultAnswers(): OnboardingAnswers {
 return { safety: [], goal: 'saude', experience: 'nunca', daysPerWeek: 3, duration: 'medio', place: 'academia', activities: [] };
}

export type AnswersResult = { ok: true; value: OnboardingAnswers } | { ok: false; errors: Record<string, string> };
export const plain = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
export const oneOf = <T extends string | number>(list: readonly T[], v: unknown): v is T => (list as readonly unknown[]).includes(v);
export const emptyValue = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Valida e normaliza as respostas (aceita números como texto no passo 7). Nada é gravado aqui. */
type ExtraAnswers = Pick<OnboardingAnswers, 'priority' | 'pains' | 'equipment' | 'trainedRecently'>;
type ValidateExtra = (input: Record<string, unknown>, errors: Record<string, string>) => ExtraAnswers;
export function validateAnswers(input: unknown, extensions?: ValidateExtra): AnswersResult {
 const errors: Record<string, string> = {};
 if (!plain(input)) return { ok: false, errors: { answers: 'Respostas inválidas.' } };
 const safety: SafetyAnswer[] = [];
 if (!Array.isArray(input.safety) || input.safety.length === 0) errors.safety = 'Marque as situações que valem para você, ou "Nenhuma dessas".';
 else {
  for (const s of input.safety) {
   if (!oneOf([...SAFETY_FLAGS, 'nenhum'] as SafetyAnswer[], s)) { errors.safety = 'Opção de segurança inválida.'; break; }
   if (!safety.includes(s)) safety.push(s);
  }
  if (!errors.safety && safety.includes('nenhum') && safety.length > 1) errors.safety = '"Nenhuma dessas" não pode ser marcada junto com outra opção.';
 }
 if (!oneOf(GOALS, input.goal)) errors.goal = 'Escolha um objetivo.';
 if (!oneOf(EXPERIENCES, input.experience)) errors.experience = 'Escolha sua experiência.';
 if (!oneOf(DAYS_OPTIONS, input.daysPerWeek)) errors.daysPerWeek = 'Escolha de 2 a 6 dias.';
 if (!oneOf(DURATIONS, input.duration)) errors.duration = 'Escolha o tempo por treino.';
 if (!oneOf(PLACES, input.place)) errors.place = 'Escolha onde você vai treinar.';

 const activities: FixedActivity[] = [];
 const taken = new Set<number>();
 const rawActs = input.activities === undefined || input.activities === null ? [] : input.activities;
 if (!Array.isArray(rawActs) || rawActs.length > FIXED_KINDS.length) errors.activities = 'Atividades inválidas.';
 else for (const a of rawActs) {
  if (!plain(a) || !oneOf(FIXED_KINDS, a.kind) || activities.some(x => x.kind === a.kind)) { errors.activities = 'Atividades inválidas.'; break; }
  if (!Array.isArray(a.days) || a.days.length === 0 || a.days.some(d => !Number.isInteger(d) || (d as number) < 0 || (d as number) > 6)) { errors[`activities.${a.kind}`] = 'Escolha em quais dias.'; continue; }
  const days = [...new Set(a.days as number[])].sort((x, y) => x - y);
  if (days.some(d => taken.has(d))) { errors[`activities.${a.kind}`] = 'Cada dia da semana só pode ter uma atividade fixa.'; continue; }
  days.forEach(d => taken.add(d));
  const item: FixedActivity = { kind: a.kind, days };
  if (a.kind === 'esporte' && !emptyValue(a.label)) {
   if (typeof a.label !== 'string') errors['activities.esporte'] = 'Nome do esporte: use texto.';
   else if (a.label.trim().length > SPORT_LABEL_MAX) errors['activities.esporte'] = `Nome do esporte: use no máximo ${SPORT_LABEL_MAX} caracteres.`;
   else item.label = a.label.trim();
  }
  activities.push(item);
 }

 let body: BodyAnswers | undefined;
 if (input.body !== undefined && input.body !== null) {
  if (!plain(input.body)) errors.body = 'Dados físicos inválidos.';
  else {
   const b = input.body;
   body = {};
   if (!emptyValue(b.sex)) { if (oneOf(SEXES, b.sex)) body.sex = b.sex; else errors['body.sex'] = 'Opção de sexo inválida.'; }
   if (!emptyValue(b.lifestyle)) { if (oneOf(LIFESTYLES, b.lifestyle)) body.lifestyle = b.lifestyle; else errors['body.lifestyle'] = 'Escolha como é seu dia.'; }
   const p = validateProfile({ age: b.age as string | number | null | undefined, heightCm: b.heightCm as string | number | null | undefined, weightKg: b.weightKg as string | number | null | undefined });
   if (!p.ok) for (const [k, m] of Object.entries(p.errors)) errors[`body.${k}`] = m;
   else { if (p.value.age !== undefined) body.age = p.value.age; if (p.value.heightCm !== undefined) body.heightCm = p.value.heightCm; if (p.value.weightKg !== undefined) body.weightKg = p.value.weightKg; }
  }
 }
 const extra = extensions?.(input, errors);
 let food: FoodAnswers | undefined;
 if (input.food !== undefined && input.food !== null) {
  const why = checkFoodAnswers(input.food);
  if (why) errors.food = why; else food = copyFood(input.food as FoodAnswers);
 }
 if (Object.keys(errors).length) return { ok: false, errors };
 const value: OnboardingAnswers = { safety, goal: input.goal as Goal, experience: input.experience as Experience, daysPerWeek: input.daysPerWeek as DaysPerWeek, duration: input.duration as Duration, place: input.place as Place, activities };
 if (body && Object.keys(body).length) value.body = body;
 if (food) value.food = food;
 Object.assign(value, extra);
 return { ok: true, value };
}

export interface StoredAnswers { goal: Goal; experience: Experience; daysPerWeek: DaysPerWeek; duration: Duration; place: Place; activities: FixedActivity[]; food?: FoodAnswers }
export interface OnboardingSetting {
 v: 1;
 /** Dia em que o plano do assistente foi aplicado. */
 appliedOn: DayIso;
 answers: StoredAnswers;
 dietTargetsDisabled: boolean;
 hideDietNumbers: boolean;
 /** Chave em `recovery` com o estado anterior para "Voltar ao plano anterior" (1 nível). */
 undoKey?: string;
 /** Chave em `recovery` com o cardápio anterior para desfazer o cardápio gerado (ADR 013, 1 nível). */
 dietUndoKey?: string;
}

const STORED_KEYS = new Set(['v', 'appliedOn', 'answers', 'dietTargetsDisabled', 'hideDietNumbers', 'undoKey', 'dietUndoKey']);
const ANSWER_KEYS = new Set(['goal', 'experience', 'daysPerWeek', 'duration', 'place', 'activities', 'food']);
const ACT_KEYS = new Set(['kind', 'days', 'label']);

/**
 * Confere `settings.onboarding` salvo ou importado. Estrito de propósito: qualquer campo fora da lista
 * (por exemplo sexo ou marcações de saúde) é rejeitado. Devolve a mensagem do primeiro erro ou `null`.
 */
export function checkStoredOnboarding(v: unknown, maxKey: number, maxLabel: number): string | null {
 if (!plain(v)) return 'Assistente: esperado objeto.';
 for (const k of Object.keys(v)) if (!STORED_KEYS.has(k)) return `Assistente: campo não permitido (${k.slice(0, 40)}).`;
 if (v.v !== 1) return 'Assistente: versão desconhecida.';
 if (typeof v.appliedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.appliedOn) || new Date(`${v.appliedOn}T12:00:00Z`).toISOString().slice(0, 10) !== v.appliedOn) return 'Assistente: data inválida.';
 if (typeof v.dietTargetsDisabled !== 'boolean' || typeof v.hideDietNumbers !== 'boolean') return 'Assistente: marcações inválidas.';
 if (v.undoKey !== undefined && (typeof v.undoKey !== 'string' || v.undoKey.length > maxKey)) return 'Assistente: chave de desfazer inválida.';
 if (v.dietUndoKey !== undefined && (typeof v.dietUndoKey !== 'string' || v.dietUndoKey.length > maxKey)) return 'Assistente: chave de desfazer do cardápio inválida.';
 const a = v.answers;
 if (!plain(a)) return 'Assistente: respostas inválidas.';
 for (const k of Object.keys(a)) if (!ANSWER_KEYS.has(k)) return `Assistente: campo não permitido nas respostas (${k.slice(0, 40)}).`;
 if (!Array.isArray(a.activities)) return 'Assistente: atividades inválidas.';
 for (const x of a.activities) {
  if (!plain(x)) return 'Assistente: atividades inválidas.';
  for (const k of Object.keys(x)) if (!ACT_KEYS.has(k)) return `Assistente: campo não permitido nas atividades (${k.slice(0, 40)}).`;
  if (x.label !== undefined && (typeof x.label !== 'string' || x.label.length > maxLabel)) return `Assistente: nome do esporte com mais de ${maxLabel} caracteres.`;
 }
 // Rótulo já conferido acima com a folga de importação; aqui confere o resto pelas mesmas regras do assistente.
 const r = validateAnswers({ ...a, safety: ['nenhum'], activities: (a.activities as Record<string, unknown>[]).map(x => ({ ...x, label: undefined })) });
 if (!r.ok) return `Assistente: ${Object.values(r.errors)[0]}`;
 return null;
}
