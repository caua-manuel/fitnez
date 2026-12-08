import type { Plan } from '../application/repository';
import type { DayIso } from './calendar';
import type { MealKey } from './diet';
import { muscleGroupOf, type MuscleGroup } from './muscleGroups';

// Textos do Início v2 (T2, r2/01 e r2/02). Funções puras; a tela só junta os dados.

const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'] as const;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const;

/** "Quinta, 4 de dezembro". */
export function dataDoTopo(dia: DayIso): string {
 const d = new Date(`${dia}T12:00:00Z`);
 return `${DIAS[(d.getUTCDay() + 6) % 7]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

/** "Bora, Cauã" ou "Bora!" sem nome. */
export function saudacao(nome: string | null | undefined): string {
 const n = nome?.trim();
 return n ? `Bora, ${n}` : 'Bora!';
}

const ROTULO: Record<MuscleGroup, string> = {
 peito: 'peito', costas: 'costas', 'ombro-lateral': 'ombros', 'ombro-posterior': 'ombros', press: 'ombros', biceps: 'bíceps', triceps: 'tríceps',
 quadriceps: 'quadríceps', 'posterior-gluteos': 'posterior', panturrilha: 'panturrilha', core: 'core',
};

/** Lista em português: "a", "a e b", "a, b e c". */
export function emLista(itens: readonly string[]): string {
 if (itens.length <= 1) return itens[0] ?? '';
 return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

/** Grupos trabalhados, na ordem dos exercícios: "Quadríceps, posterior e panturrilha". No máximo 4. */
export function gruposDoTreino(plan: Plan, sessionId: string): string {
 const nomes: string[] = [];
 for (const id of plan.sess[sessionId]?.ex ?? []) {
  const ex = plan.ex[id];
  const g = ex ? muscleGroupOf(id, ex) : null;
  if (g && !nomes.includes(ROTULO[g])) nomes.push(ROTULO[g]);
 }
 const texto = emLista(nomes.slice(0, 4));
 return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
}

const REFEICAO: Record<MealKey, string> = { cafe: 'o café', almoco: 'o almoço', lanche: 'o lanche', pos: 'o pós-treino', jantar: 'o jantar' };

/** "Faltam o lanche e o jantar", "Falta o jantar" ou "Todas as refeições marcadas". */
export function faltamRefeicoes(faltam: readonly MealKey[]): string {
 if (!faltam.length) return 'Todas as refeições marcadas';
 return `${faltam.length === 1 ? 'Falta' : 'Faltam'} ${emLista(faltam.map(m => REFEICAO[m]))}`;
}

/** Água no mesmo formato em todo o app (T5.2): litros com vírgula, até uma casa, sem ",0": "2,5", "2", "0". */
export const litrosTexto = (l: number): string => (Math.round(l * 10) / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** "2,5 L". */
export const litros = (l: number): string => `${litrosTexto(l)} L`;
