import type { DietDay, DietOption, MealKey } from './diet';
import { nomeDaOpcao, nomeDoPrato } from './dietaV2';

// Próxima refeição no Início (issue #30). Só escolhe o que mostrar: não muda cardápio, porções nem metas, e refeição que
// passou da hora some sem aviso.

/** Até que horas cada refeição aparece (minutos do dia). Meio do caminho entre os horários do cardápio (7h, 12h, 16h e 20h). */
export const ATE: Readonly<Record<Exclude<MealKey, 'pos'>, number>> = { cafe: 10 * 60 + 30, almoco: 15 * 60, lanche: 18 * 60 + 30, jantar: 24 * 60 };
const ORDEM = ['cafe', 'almoco', 'lanche', 'jantar'] as const;

export function proximaRefeicao({ meals, dia, minuto, treinou }: { meals: readonly MealKey[]; dia: Pick<DietDay, 'eaten' | 'skip'>; minuto: number; /** Há treino concluído hoje: o pós-treino passa na frente. */ treinou: boolean }): MealKey | null {
 const livre = (m: MealKey) => meals.includes(m) && !dia.eaten?.[m] && !dia.skip?.[m];
 if (treinou && livre('pos')) return 'pos';
 return ORDEM.find(m => livre(m) && minuto < ATE[m]) ?? null;
}

/** Nome para o botão: o da opção ou, quando seria só "Opção A", o prato montado pelos itens. */
export function nomeParaEscolher(o: DietOption, indice: number, total: number): string {
 const nome = nomeDaOpcao(o, indice, total);
 return /^Opção \S+$/.test(nome) ? nomeDoPrato({ items: [...(o.items ?? [])] }) || nome : nome;
}
