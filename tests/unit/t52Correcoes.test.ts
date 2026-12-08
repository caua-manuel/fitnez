import { describe, expect, it } from 'vitest';
import type { Payload, StateV3 } from '../../src/application/repository';
import { applyAdjustments, type DietOption } from '../../src/domain/diet';
import { linhaDaRefeicao, nomeCurto, nomeDaOpcao, nomeDoPrato, opcaoParaRegistrar, porcaoTexto, resumoDasOpcoes } from '../../src/domain/dietaV2';
import divisoes from '../../src/data/divisoes-padrao.json';
import { tipoDoTreino, treinoDaRotina, treinoDoDia, type DivisaoJson, type DivisoesJson } from '../../src/domain/divisoes';
import { litros, litrosTexto } from '../../src/domain/inicioV2';
import { ofensiva } from '../../src/domain/ofensiva';
import { semanaComAtividades } from '../../src/domain/primeiroAcesso';
import { dayTypeFor } from '../../src/features/dieta/dietData';

// T5.2 (rodada corretiva do dono): regras puras de cada item.
const dados = divisoes as unknown as DivisoesJson;
const divisao = (id: string) => dados.divisoes.find(d => d.id === id) as DivisaoJson;

// T5.3 (resposta 1 do dono): a semana não é mais forçada a começar pelo Upper A; os dias livres vêm primeiro e a ordem
// A/B se ajusta dentro de cada tipo. Os testes do item 1 foram reescritos com a semana nova (mesmas regras de pernas).
describe('1) qual treino cai em cada dia: fonte única, dias livres primeiro e A antes de B em cada tipo', () => {
 const ehPerna = (div: DivisaoJson, i: number) => tipoDoTreino(div.treinos[i].nome) === 'pernas';
 const temPerna = (div: DivisaoJson, i: number) => ehPerna(div, i) || tipoDoTreino(div.treinos[i].nome) === 'inteiro';

 it('Upper/Lower + esporte com jiu-jitsu na quarta e vôlei no sábado: seg Lower A, ter Upper A, qui Lower B, sex Upper B', () => {
  const div = divisao('upper-lower-esporte');
  const { week, sched } = semanaComAtividades(div, { daysPerWeek: 4, activities: [{ kind: 'luta', days: [2] }, { kind: 'esporte', days: [5], label: 'Vôlei' }] });
  const nomes = week.map(i => (i === null ? null : div.treinos[i].nome));
  expect(nomes).toEqual(['Lower A', 'Upper A', null, 'Lower B', 'Upper B', null, null]);
  // Pernas nunca no dia nem na véspera do jiu-jitsu (quarta) e do vôlei (sábado): terça e sexta sem Lower.
  expect([week[1], week[4]].every(i => i === null || !ehPerna(div, i))).toBe(true);
  expect(sched[2]).toEqual({ k: 'bjj', gi: true });
  expect(sched[5]).toEqual({ k: 'esporte', label: 'Vôlei' });
  // A rotina gravada diz o mesmo que a semana do Plano pronto.
  week.forEach((i, d) => expect(treinoDaRotina(sched, d)).toBe(i === null ? null : String(i)));
 });

 it('sem atividades, a semana segue o JSON (segunda Upper A, terça Lower A)', () => {
  const div = divisao('upper-lower');
  const { week } = semanaComAtividades(div, { daysPerWeek: 4, activities: [] });
  expect(div.treinos[week[0]!].nome).toBe('Upper A');
  expect(div.treinos[week[1]!].nome).toBe('Lower A');
 });

 it('todas as divisões, de 2 a 6 dias, com e sem atividades: em cada tipo o A vem antes do B e as regras de perna valem', () => {
  const atividades = [[], [{ kind: 'luta' as const, days: [2] }], [{ kind: 'luta' as const, days: [2] }, { kind: 'esporte' as const, days: [5], label: 'Vôlei' }]];
  const RECOMENDADOS: Record<string, number[]> = { 'full-body': [2, 3], 'upper-lower': [4], 'upper-lower-esporte': [4] };
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'] as const;
  for (const div of dados.divisoes) for (const n of [2, 3, 4, 5, 6] as const) for (const act of atividades) {
   const { week } = semanaComAtividades(div, { daysPerWeek: n, activities: act });
   const ocupado = act.flatMap(a => a.days);
   const dias = week.map((t, d) => (t === null ? -1 : d)).filter(d => d >= 0);
   const ordemJson = DIAS.map(k => div.semana[k]).filter((id): id is string => !!id).map(id => div.treinos.findIndex(t => t.id === id));
   const regras = dias.every(d => {
    const t = week[d]!;
    const prox = week[(d + 1) % 7];
    return !ocupado.includes(d) && !(ehPerna(div, t) && ocupado.includes((d + 1) % 7)) && !(temPerna(div, t) && prox !== null && temPerna(div, prox));
   });
   // Nos casos que o app recomenda (Full body com 2 ou 3 dias, Upper/Lower com 4), as regras de pernas sempre valem.
   // (4 ou mais Full body na semana não cabem sem dias seguidos: lá fica a semana do distribuidor.)
   if (RECOMENDADOS[div.id]?.includes(n)) expect(regras, `${div.id} ${n} dias ${JSON.stringify(act)}`).toBe(true);
   // Dentro de cada tipo (pernas ou não), os treinos seguem a ordem do JSON: o Lower A antes do Lower B, o Upper A antes do Upper B.
   for (const pernas of [true, false]) {
    const naSemana = dias.map(d => week[d]!).filter(t => ehPerna(div, t) === pernas);
    const primeiros = ordemJson.filter(t => ehPerna(div, t) === pernas).slice(0, naSemana.length);
    if (naSemana.length <= primeiros.length) expect(naSemana, `${div.id} ${n} dias ${JSON.stringify(act)}`).toEqual(primeiros);
   }
  }
 });

 it('com 4 dias, jiu-jitsu na quarta e vôlei no sábado, nenhum treino no domingo', () => {
  for (const id of ['upper-lower', 'upper-lower-esporte']) {
   const { week } = semanaComAtividades(divisao(id), { daysPerWeek: 4, activities: [{ kind: 'luta', days: [2] }, { kind: 'esporte', days: [5], label: 'Vôlei' }] });
   expect(week[6], id).toBeNull();
  }
 });

 it('treino do dia: a rotina; a troca gravada; o treino que a pessoa fez num dia de outro treino', () => {
  const sched: Payload[] = [{ k: 'gym', s: 'LA' }, { k: 'gym', s: 'UA' }, { k: 'bjj' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }];
  expect(treinoDoDia(sched, 0)).toBe('LA');
  expect(treinoDoDia(sched, 2)).toBeNull();
  expect(treinoDoDia(sched, 0, { over: 'UB' })).toBe('UB');
  expect(treinoDoDia(sched, 0, { workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done', sets: 1, volume: 0 } })).toBe('UA');
  // Fez o treino do dia: continua o do dia.
  expect(treinoDoDia(sched, 0, { workout: { sessionId: 'LA', startedAt: 1, status: 'partial', sets: 0, volume: 0 } })).toBe('LA');
 });
});

describe('2) a dica da refeição segue o treino do dia', () => {
 const estado = (dia: Record<string, unknown> | undefined) => ({
  settings: { sched: [{ k: 'gym', s: 'LA' }, { k: 'gym', s: 'UA' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }, { k: 'rest' }] },
  history: { days: dia ? { '2026-12-07': dia } : {} },
  catalog: { plan: { sess: { LA: { name: 'Lower A', ex: [] }, UA: { name: 'Upper A', ex: [] } } } },
 }) as unknown as StateV3;
 const opcao: DietOption = { key: 't1', name: 'Dia de treino', kcal: 240, p: 21, c: 13, g: 11, items: [] };

 it('segunda (rotina: Lower A) sem treino feito é dia de perna e tem a dica de perna', () => {
  expect(dayTypeFor(estado(undefined), '2026-12-07')).toBe('perna');
  expect(applyAdjustments(opcao, 'perna', 'lanche').note).toBe('Dia de perna: some +1 banana no pré-treino.');
 });
 it('fez Upper A na segunda: não é dia de perna e a dica de perna some', () => {
  const tipo = dayTypeFor(estado({ workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done' } }), '2026-12-07');
  expect(tipo).toBe('academia');
  expect(applyAdjustments(opcao, tipo, 'lanche').note).toBeUndefined();
 });
});

describe('3) ofensiva: concluir um treino já conta', () => {
 const sched: Payload[] = [{ k: 'gym', s: 'UA' }, { k: 'gym', s: 'LA' }, { k: 'bjj' }, { k: 'gym', s: 'UB' }, { k: 'gym', s: 'LB' }, { k: 'esporte' }, { k: 'rest' }];
 const feito = { workout: { sessionId: 'UA', startedAt: 1, finishedAt: 2, status: 'done' as const, sets: 1, volume: 0 } };
 it('plano começa na semana que vem e o treino foi concluído hoje: 1 dia de ofensiva e maior ofensiva 1', () => {
  expect(ofensiva({ start: '2026-12-14', today: '2026-12-07', sched, days: { '2026-12-07': feito } })).toMatchObject({ atual: 1, maior: 1, hojeConta: true });
 });
 it('plano já começado: o treino concluído hoje conta na hora', () => {
  expect(ofensiva({ start: '2026-12-07', today: '2026-12-07', sched, days: { '2026-12-07': feito } })).toMatchObject({ atual: 1, maior: 1 });
 });
 it('antes do início, dia sem treino não quebra', () => {
  expect(ofensiva({ start: '2026-12-14', today: '2026-12-09', sched, days: { '2026-12-07': feito } })).toMatchObject({ atual: 1, maior: 1 });
 });
});

describe('4) cardápio com uma opção só', () => {
 const sardinha: DietOption = { key: 't1', name: 'Dia de treino', kcal: 239, p: 21, c: 13, g: 11, items: ['Sardinha em lata drenada (1 lata = 85 g): 85 g', 'Aveia em flocos (30 g = 3 col. sopa): 20 g (a verificar)'] };
 it('nome curto do alimento: sem medida, sem preparo, sem "em lata"', () => {
  expect(nomeCurto('Sardinha em lata drenada (1 lata = 85 g): 85 g')).toBe('Sardinha');
  expect(nomeCurto('Peito de frango grelhado: 150 g')).toBe('Peito de frango');
  expect(nomeCurto('Arroz branco cozido (100 g = 4 col. sopa): 120 g')).toBe('Arroz branco');
  expect(nomeCurto('Coxa de frango assada sem pele: 120 g')).toBe('Coxa de frango');
 });
 it('nome do prato pelos dois alimentos principais (o azeite não dá nome)', () => {
  expect(nomeDoPrato(sardinha)).toBe('Sardinha com aveia');
  expect(nomeDoPrato({ items: ['Peito de frango grelhado: 150 g', 'Azeite de oliva (1 col. sopa = 10 g): 10 g', 'Arroz branco cozido: 120 g', 'Feijão carioca cozido: 100 g'] })).toBe('Peito de frango com arroz branco');
 });
 it('uma opção: o título é o nome do prato e some o "1 opção"; "Opção A/B/C" só com mais de uma', () => {
  expect(nomeDaOpcao(sardinha, 0, 1)).toBe('Sardinha com aveia');
  expect(nomeDaOpcao(sardinha, 0, 2)).toBe('Opção A');
  expect(resumoDasOpcoes([sardinha])).toBe('cerca de 240 kcal');
  const l = linhaDaRefeicao([sardinha], { pick: {}, eaten: {}, skip: {}, water: 0, crea: false }, 'lanche');
  expect(l.titulo).toBe('Sardinha com aveia');
  expect(l.detalhe).not.toMatch(/opç/);
 });
 it('dia registrado mostra o nome do que foi comido, mesmo depois de editar a opção', () => {
  const editada: DietOption = { key: 'A', name: 'Café editado', kcal: 100, p: 5, c: 10, g: 2, items: ['Pão francês: 50 g'] };
  const dia = { pick: { cafe: 'A' }, eaten: { cafe: true }, skip: {}, water: 0, crea: false, consumed: { cafe: { key: 'A', name: 'Ovos, pão e leite', kcal: 495, p: 27, c: 0, g: 0 } } };
  expect(linhaDaRefeicao([editada], dia, 'cafe').titulo).toBe('Ovos, pão e leite');
  // Registrada com o nome do tipo de dia (cardápio gerado): o nome do prato, tirado da opção.
  const gerada = { ...dia, consumed: { cafe: { key: 't1', name: 'Dia de treino', kcal: 239, p: 21, c: 0, g: 0 } }, pick: { cafe: 't1' } };
  expect(linhaDaRefeicao([sardinha], gerada, 'cafe').titulo).toBe('Sardinha com aveia');
 });
 it('com uma opção só, ela é a que "Registrar" e "Comi esta opção" usam; com mais de uma, só a escolhida', () => {
  expect(opcaoParaRegistrar([sardinha], undefined)).toBe(sardinha);
  const outra = { ...sardinha, key: 'B', name: 'Iogurte' };
  expect(opcaoParaRegistrar([sardinha, outra], undefined)).toBeUndefined();
  expect(opcaoParaRegistrar([sardinha, outra], 'B')).toBe(outra);
 });
});

describe('5) porções sem repetir a medida', () => {
 it('"(1 lata = 85 g): 85 g" vira "1 lata (85 g)"', () => {
  expect(porcaoTexto('Sardinha em lata drenada (1 lata = 85 g): 85 g')).toBe('Sardinha em lata drenada: 1 lata (85 g)');
 });
 it('medida caseira proporcional quando dá número redondo; senão, só os gramas', () => {
  expect(porcaoTexto('Aveia em flocos (30 g = 3 col. sopa): 20 g')).toBe('Aveia em flocos: 2 col. sopa (20 g)');
  expect(porcaoTexto('Ovo cozido (1 un = 50 g): 100 g')).toBe('Ovo cozido: 2 un (100 g)');
  expect(porcaoTexto('Feijão carioca cozido (1 concha = 100 g): 200 g')).toBe('Feijão carioca cozido: 2 conchas (200 g)');
  expect(porcaoTexto('Pão de forma integral (2 fatias = 50 g): 25 g')).toBe('Pão de forma integral: 1 fatia (25 g)');
  expect(porcaoTexto('Mamão papaia (1/2 un = 150 g): 150 g')).toBe('Mamão papaia: 1/2 un (150 g)');
  expect(porcaoTexto('Arroz branco cozido (100 g = 4 col. sopa): 130 g')).toBe('Arroz branco cozido: 130 g');
 });
 it('líquidos sem "(ml)" repetido e itens sem medida ficam iguais', () => {
  expect(porcaoTexto('Leite desnatado (ml): 200 ml')).toBe('Leite desnatado: 200 ml');
  expect(porcaoTexto('Peito de frango grelhado: 150 g')).toBe('Peito de frango grelhado: 150 g');
  expect(porcaoTexto('2 ovos mexidos')).toBe('2 ovos mexidos');
 });
});

describe('7) água no mesmo formato em todo lugar', () => {
 it('litros com vírgula, sem ",0"', () => {
  expect(litros(2.5)).toBe('2,5 L');
  expect(litros(2)).toBe('2 L');
  expect(litros(0)).toBe('0 L');
  expect(litrosTexto(1.25)).toBe('1,3');
 });
});
