import { storageKey } from '../../../app/mode';
import type { StateV3 } from '../../../application/repository';
import { answersFromStored } from '../../../domain/onboarding';
import type { DaysPerWeek, Duration, Experience, FixedKind, Goal, Lifestyle, Place, SafetyAnswer, Sex } from '../../../domain/onboarding';
import { DEFAULT_EQUIPMENT, type Equipment, type PainRegion } from '../../../domain/planEngine';
import type { Aparelho } from '../../../domain/primeiroAcesso';
import { foodAnswersOf, foodDraftOf, type FoodDraft } from '../../assistente/food';

// Respostas do primeiro acesso v2 (T3). Viram o mesmo OnboardingAnswers de hoje (validado pelas mesmas funções).
// Progresso guardado neste aparelho para retomar na mesma pergunta. Nunca guardado: as marcações de segurança (Q6),
// as dores (Q7), os aparelhos a evitar e o sexo, como hoje ("essa resposta só ajusta o plano e não é guardada").

export interface Atividade { kind: FixedKind; days: number[]; label?: string }
export interface Respostas {
 goal: Goal | null;
 experience: Experience | null;
 daysPerWeek: DaysPerWeek | null;
 duration: Duration | null;
 activities: Atividade[];
 nenhumaAtividade: boolean;
 place: Place | null;
 equipment: Equipment[];
 aparelhos: Aparelho[];
 idade: string;
 peso: string;
 /** Altura em metros, como a pessoa digita ("1,78"). */
 altura: string;
 sex: Sex | null;
 lifestyle: Lifestyle;
 safety: SafetyAnswer[];
 pains: PainRegion[];
 semDor: boolean;
 food: FoodDraft;
 querCardapio: boolean;
 /** Q8 pulada: só as metas de calorias e proteína, sem o bloco de comida. */
 semDieta: boolean;
}

export const TOTAL_PERGUNTAS = 8;
const VAZIAS: Respostas = {
 goal: null, experience: null, daysPerWeek: null, duration: null, activities: [], nenhumaAtividade: false, place: null,
 equipment: [...DEFAULT_EQUIPMENT.casa_equip], aparelhos: [], idade: '', peso: '', altura: '', sex: null, lifestyle: 'pouco',
 safety: [], pains: [], semDor: false, food: foodDraftOf(undefined), querCardapio: true, semDieta: false,
};

const metros = (cm: number | undefined) => (cm ? (cm / 100).toFixed(2).replace('.', ',') : '');
const decimal = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','));

/** Respostas iniciais: vazias no primeiro acesso; ao refazer, as guardadas e o perfil (segurança e dores voltam vazias). */
export function respostasIniciais(refazer: boolean, state: StateV3 | null): Respostas {
 if (!refazer || !state) return structuredClone(VAZIAS);
 const a = answersFromStored(state.settings.onboarding);
 const p = state.settings.profile;
 const f = a.food;
 return {
  ...structuredClone(VAZIAS),
  goal: a.goal, experience: a.experience, daysPerWeek: a.daysPerWeek, duration: a.duration, place: a.place,
  activities: a.activities.map(x => ({ ...x, days: [...x.days] })), nenhumaAtividade: a.activities.length === 0,
  idade: p?.age ? String(p.age) : '', peso: decimal(p?.weightKg), altura: metros(p?.heightCm),
  food: foodDraftOf(f), querCardapio: f ? f.dedication === 'cardapio' : true,
 };
}

/** "1,78" → "178" (centímetros, como o app guarda). Números de 3 em diante já são centímetros. */
export function centimetros(altura: string): string {
 const t = altura.trim().replace(',', '.');
 if (!t) return '';
 const n = Number(t);
 if (!Number.isFinite(n) || n <= 0) return altura.trim();
 return String(n < 3 ? Math.round(n * 100) : n);
}

/** Entrada para validateOnboardingAnswers (a mesma forma do assistente de hoje). */
export function paraAnswers(r: Respostas): Record<string, unknown> {
 return {
  safety: r.safety, goal: r.goal, experience: r.experience, daysPerWeek: r.daysPerWeek, duration: r.duration, place: r.place,
  activities: r.activities.map(a => ({ ...a, days: [...a.days].sort((x, y) => x - y) })),
  body: { ...(r.sex ? { sex: r.sex } : {}), lifestyle: r.lifestyle, age: r.idade, heightCm: centimetros(r.altura), weightKg: r.peso },
  ...(r.pains.length ? { pains: [...r.pains] } : {}),
  ...(r.place === 'casa_equip' ? { equipment: [...r.equipment] } : {}),
  ...(r.semDieta ? {} : { food: foodAnswersOf({ ...r.food, dedication: r.querCardapio ? 'cardapio' : 'proteina' }) }),
 };
}

// Progresso (só no primeiro acesso). Chave auxiliar do app: "Apagar tudo" já limpa (prefixo treino12:).
type Guardadas = Omit<Respostas, 'safety' | 'pains' | 'semDor' | 'aparelhos' | 'sex'>;
interface Progresso { v: 1; passo: number; r: Guardadas }
const chave = () => storageKey('primeiro-acesso');
const local = (): Storage | null => { try { return globalThis.localStorage; } catch { return null; } };

export function gravarProgresso(passo: number, r: Respostas): void {
 const { safety: _s, pains: _p, semDor: _d, aparelhos: _a, sex: _x, ...guardar } = r;
 const p: Progresso = { v: 1, passo, r: guardar };
 try { local()?.setItem(chave(), JSON.stringify(p)); } catch { /* sem espaço ou sem acesso: só não retoma */ }
}
export function limparProgresso(): void { try { local()?.removeItem(chave()); } catch { /* sem acesso */ } }

const de = <T,>(lista: readonly T[], v: unknown): v is T => lista.includes(v as T);
const textos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Progresso guardado, conferido campo a campo. Inválido ou ausente: null. */
export function lerProgresso(): { passo: number; r: Respostas } | null {
 try {
  const t = local()?.getItem(chave());
  if (!t) return null;
  const p = JSON.parse(t) as Partial<Progresso> | null;
  if (!p || p.v !== 1 || typeof p.passo !== 'number' || !Number.isInteger(p.passo) || p.passo < 0 || p.passo >= TOTAL_PERGUNTAS || !p.r || typeof p.r !== 'object') return null;
  const g = p.r as Partial<Record<keyof Guardadas, unknown>>;
  const r: Respostas = structuredClone(VAZIAS);
  if (de(['perder', 'massa', 'recomp', 'saude'] as const, g.goal)) r.goal = g.goal;
  if (de(['nunca', 'iniciante', 'intermediario'] as const, g.experience)) r.experience = g.experience;
  if (de([2, 3, 4, 5, 6] as const, g.daysPerWeek)) r.daysPerWeek = g.daysPerWeek;
  if (de(['curto', 'medio', 'longo'] as const, g.duration)) r.duration = g.duration;
  if (de(['academia', 'casa_equip', 'casa_livre'] as const, g.place)) r.place = g.place;
  if (Array.isArray(g.activities)) for (const a of g.activities as Partial<Atividade>[]) {
   if (!a || !de(['luta', 'esporte', 'corrida'] as const, a.kind) || r.activities.some(x => x.kind === a.kind) || !Array.isArray(a.days)) continue;
   r.activities.push({ kind: a.kind, days: a.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6), ...(typeof a.label === 'string' ? { label: a.label.slice(0, 30) } : {}) });
  }
  r.nenhumaAtividade = g.nenhumaAtividade === true;
  if (Array.isArray(g.equipment)) r.equipment = (g.equipment as unknown[]).filter((e): e is Equipment => de(['halteres', 'elastico', 'barra_fixa', 'banco'] as const, e));
  for (const k of ['idade', 'peso', 'altura'] as const) if (typeof g[k] === 'string') r[k] = (g[k] as string).slice(0, 12);
  if (de(['pouco', 'moderado', 'muito'] as const, g.lifestyle)) r.lifestyle = g.lifestyle;
  const f = g.food as Partial<FoodDraft> | undefined;
  if (f && typeof f === 'object') r.food = {
   style: de(['tudo', 'vegetariano', 'vegano'] as const, f.style) ? f.style : 'tudo',
   restrictions: textos(f.restrictions).filter((x): x is FoodDraft['restrictions'][number] => de(['sem_lactose', 'sem_gluten', 'ovo', 'peixe', 'amendoim', 'soja'] as const, x)),
   mealsPerDay: de([3, 4, 5] as const, f.mealsPerDay) ? f.mealsPerDay : 4,
   dedication: f.dedication === 'proteina' ? 'proteina' : 'cardapio',
   groups: textos(f.groups), whey: f.whey === true,
  };
  r.querCardapio = g.querCardapio !== false;
  r.semDieta = g.semDieta === true;
  // Sem as respostas que não são guardadas (sexo e segurança), a retomada nunca passa da Q5.
  return { passo: Math.min(p.passo, 4), r };
 } catch { return null; }
}
