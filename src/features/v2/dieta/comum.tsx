import type { MealKey } from '../../../domain/diet';
import { nf1 } from '../../dieta/dietData';

/** Nomes das refeições no desenho (html/r3): "Lanche" no lugar de "Pré-treino ou lanche". */
export const NOME: Readonly<Record<MealKey, string>> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', pos: 'Pós-treino', jantar: 'Jantar' };

/** Texto de saúde da Dieta de hoje (não muda). */
export const NOTA_ESTIMATIVA = 'Calorias e proteínas são estimativas e variam com marca, preparo e porção. O app não substitui nutricionista ou médico.';

/** "1,4", "2,5", "3" (litros, sem ",0"). */
export const litrosTexto = (l: number) => nf1.format(l).replace(/,0$/, '');

/** Anel da água (html/r3/01 e 05): r 18, traço 6, começa no topo. */
export function AnelAgua({ litros, meta, size = 44 }: { litros: number; meta: number; size?: number }) {
 const c = 2 * Math.PI * 18, parte = meta > 0 ? Math.min(1, litros / meta) : 0;
 return <svg width={size} height={size} viewBox="0 0 44 44" role="img" aria-label={`Água: ${litrosTexto(litros)} de ${litrosTexto(meta)} litros`}>
  <circle cx="22" cy="22" r="18" fill="none" className="dv2-trilho" strokeWidth="6" />
  {parte > 0 ? <circle cx="22" cy="22" r="18" fill="none" className="dv2-agua-cheio" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${c * parte} ${c}`} transform="rotate(-90 22 22)" /> : null}
 </svg>;
}
