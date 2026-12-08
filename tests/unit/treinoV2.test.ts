import { describe, expect, it } from 'vitest';
import dados from '../../src/data/divisoes-padrao.json';
import seed from '../../data/plan.json';
import { catalogoDivisoes, rascunhoDaDivisao, treinoDoChip, type DivisoesJson } from '../../src/domain/divisoes';
import { manualPrescription, validateManualDraft } from '../../src/domain/manualPlan';
import type { Plan } from '../../src/application/repository';
import {
 adicionarItens, adicionarTreinoPronto, ajustarPrescricao, criarExercicio, duplicarTreino, edicaoDoTreino, linhaDoItem, minutosDoTreino,
 moverItem, moverTreino, nomeCurto, notaDaSemana, novoTreinoEmBranco, passaFiltro, passoFaixa, pilulaPrescricao, prescricaoDetalhe,
 quandoFoiFeito, rascunhoProprio, atividadesDaSemana, siglaTreino, citadoNaNota, diaDoTreino, ordemBiblioteca, notaDaRevisao, removerItem, removerTreino, resumoDoDia, salvarEdicao, semanaSugerida, trocarDia, trocarItem, ultimoFeito,
} from '../../src/domain/treinoV2';

const json = dados as DivisoesJson;
const perfil = { experience: 'intermediario', duration: 'medio', place: 'academia' } as const;
const catalogo = { ...catalogoDivisoes(), ...(seed.plan.ex as Plan['ex']) };
const ulEsporte = () => rascunhoDaDivisao(json.divisoes[0], perfil);

describe('nome curto das pílulas da semana', () => {
 it('fica com no máximo 6 letras e não quebra em duas linhas', () => {
  expect(nomeCurto('Upper A')).toBe('Up A');
  expect(nomeCurto('Full body B')).toBe('FB B');
  expect(nomeCurto('Peito e braços')).toBe('Peito');
  expect(nomeCurto('Superior A')).toBe('Sup A');
  expect(nomeCurto('Pernas B')).toBe('Pern B');
  expect(nomeCurto('Lower B')).toBe('Low B');
  expect(nomeCurto('Push')).toBe('Push');
  for (const d of json.divisoes) for (const t of d.treinos) expect(nomeCurto(t.nome).length, t.nome).toBeLessThanOrEqual(6);
  expect(nomeCurto('Panturrilha e glúteo')).toBe('Pantur');
 });
});

describe('siglas, nota e ordem', () => {
 it('sigla do treino na semana sugerida', () => {
  expect(['Upper A', 'Lower A', 'Full body B', 'Peito e braços', 'Push', 'Pull', 'Legs', 'Braços e ombros', 'Tronco A'].map(siglaTreino)).toEqual(['UA', 'LA', 'FB', 'PB', 'Pus', 'Pul', 'Leg', 'BO', 'TA']);
 });
 it('o exercício citado na nota da divisão ganha "*"', () => {
  const nota = json.divisoes[0].nota;
  expect(citadoNaNota('Step-up baixo', nota)).toBe(true);
  expect(citadoNaNota('Leg press', nota)).toBe(false);
  expect(citadoNaNota('Step-up baixo', undefined)).toBe(false);
 });
 it('nota da Revisão: o foco da divisão confere com as séries; na divisão criada, o retorno do plano manual', () => {
  const r = ulEsporte();
  expect(notaDaRevisao(r, catalogo, json.divisoes[0].resumo)).toBe('Ombros e braços têm mais séries que peito. Combina com o foco desta divisão.');
  expect(notaDaRevisao(rascunhoDaDivisao(json.divisoes[1], perfil), catalogo, json.divisoes[1].resumo)).toBeNull();
  const livre = trocarDia(adicionarItens(rascunhoProprio(perfil), 0, ['supino', 'supino'], catalogo), 0, 0);
  expect(notaDaRevisao(livre, catalogo)).toMatch(/aparece mais de uma vez|ainda não aparece|abaixo/);
 });
 it('dia do treino e ordem da Biblioteca', () => {
  expect(diaDoTreino([0, 1, null, 2, null, 3, null], 3)).toBe('Sáb');
  expect(diaDoTreino([0, null, null, null, null, null, null], 1)).toBe('Sem dia');
  expect(ordemBiblioteca(['a', 'b', 'c', 'd'], new Set(['c']))).toEqual(['c', 'a', 'b', 'd']);
 });
});

describe('textos', () => {
 it('quando foi feito', () => {
  const hoje = '2026-12-02'; // quarta
  expect(quandoFoiFeito(null, hoje)).toBe('ainda não feito');
  expect(quandoFoiFeito('2026-12-02', hoje)).toBe('hoje');
  expect(quandoFoiFeito('2026-12-01', hoje)).toBe('ontem');
  expect(quandoFoiFeito('2026-11-29', hoje)).toBe('há 3 dias');
  expect(quandoFoiFeito('2026-11-27', hoje)).toBe('sexta passada');
  expect(quandoFoiFeito('2026-11-10', hoje)).toBe('há 3 semanas');
 });
 it('prescrição na pílula e no Detalhe', () => {
  expect(pilulaPrescricao(2, '5–8')).toBe('2 × 5–8');
  expect(pilulaPrescricao(2, '12–15', 1)).toBe('1–2 × 12–15');
  expect(pilulaPrescricao(2, '')).toBe('2 séries');
  expect(prescricaoDetalhe(4, '6–8')).toBe('4 × 6 a 8');
  expect(prescricaoDetalhe(4, '8–10 por perna')).toBe('4 × 8 a 10 por perna');
 });
 it('as repetições andam pelas faixas', () => {
  expect(passoFaixa('6–8', 1)).toBe('6–10');
  expect(passoFaixa('6–8', -1)).toBe('5–8');
  expect(passoFaixa('8–12 por perna', 1)).toBe('10–12');
  expect(passoFaixa('20–30', 1)).toBe('20–30');
 });
 it('filtros da Biblioteca', () => {
  expect(passaFiltro('biceps', 'Braços')).toBe(true);
  expect(passaFiltro('panturrilha', 'Pernas')).toBe(true);
  expect(passaFiltro('peito', 'Costas')).toBe(false);
 });
});

describe('Montar: ações do rascunho', () => {
 it('a linha mostra grupo, RIR, alternativa e "2 × 5–8"', () => {
  const r = ulEsporte();
  expect(linhaDoItem(r, r.days[0].exercises[0], catalogo)).toMatchObject({ nome: 'Supino reto', grupo: 'peito', series: 2, reps: '5–8', rir: '2', alternativa: 'supino máquina' });
  expect(resumoDoDia(r, 0, catalogo)).toMatchObject({ exercicios: 9, series: 16 });
 });
 it('muda séries, repetições e RIR, sem tocar nos outros', () => {
  const r = ulEsporte();
  const key = r.days[0].exercises[0].key;
  const novo = ajustarPrescricao(r, 0, key, catalogo, { series: 3, reps: '6–8', rir: '1' });
  expect(manualPrescription(novo, novo.days[0].exercises[0], catalogo)).toMatchObject({ s: [3, 3, 3], r: ['6–8', '6–8', '6–8'], rir: '1' });
  const doPlano = ajustarPrescricao(novo, 0, key, catalogo, { series: 3, reps: '6–8', rir: '' });
  expect(doPlano.days[0].exercises[0].rir).toBeUndefined();
  expect(novo.days[0].exercises[1]).toEqual(r.days[0].exercises[1]);
 });
 it('remove, reordena e troca de vez (o antigo vira a alternativa)', () => {
  const r = ulEsporte();
  const [a, b] = r.days[0].exercises;
  expect(removerItem(r, 0, a.key).days[0].exercises[0]).toEqual(b);
  expect(moverItem(r, 0, 0, 2).days[0].exercises.map(i => i.key).slice(0, 3)).toEqual([r.days[0].exercises[1].key, r.days[0].exercises[2].key, a.key]);
  const trocado = trocarItem(r, 0, a.key, 'supino_maquina', catalogo).days[0].exercises[0];
  expect(trocado).toMatchObject({ sourceId: 'supino_maquina', alt: ['supino'], altNames: ['Supino reto'], rir: '2' });
  expect(manualPrescription(r, trocado, catalogo)).toMatchObject({ s: [2, 2, 2], r: ['5–8', '5–8', '5–8'] });
 });
 it('adiciona vários exercícios; divisão pronta para em 10, a criada não tem teto próprio', () => {
  const r = ulEsporte();
  expect(adicionarItens(r, 0, ['face', 'cruc', 'rosca_a'], catalogo).days[0].exercises).toHaveLength(10);
  let livre = rascunhoProprio(perfil);
  livre = adicionarItens(livre, 0, Array(15).fill('supino'), catalogo);
  expect(livre.days[0].exercises).toHaveLength(15);
  expect(validateManualDraft(livre, catalogo).exercises[0]).toBe('');
 });
 it('cria exercício novo e usa no treino', () => {
  const { draft, id } = criarExercicio(rascunhoProprio(perfil), 'Remada na máquina articulada', 'costas');
  const cat = { ...catalogo, ...draft.custom };
  const usado = adicionarItens(draft, 0, [id], cat);
  expect(linhaDoItem(usado, usado.days[0].exercises[0], cat)).toMatchObject({ nome: 'Remada na máquina articulada', grupo: 'costas' });
 });
});

describe('Criar minha divisão', () => {
 it('começa com 3 treinos, acrescenta em branco e por sugestão, duplica, move e remove', () => {
  let r = rascunhoProprio(perfil);
  expect(r.days.map(d => d.name)).toEqual(['Treino A', 'Treino B', 'Treino C']);
  r = novoTreinoEmBranco(r);
  expect(r.days[3].name).toBe('Treino D');
  r = adicionarTreinoPronto(r, treinoDoChip('Core', json));
  expect(r.days[4]).toMatchObject({ name: 'Core' });
  expect(r.days[4].exercises.map(i => i.sourceId)).toEqual(['prancha', 'pallof', 'abdominal_polia', 'deadbug']);
  r = adicionarTreinoPronto(r, treinoDoChip('Upper', json));
  r = adicionarTreinoPronto(r, treinoDoChip('Upper', json));
  expect(r.days.map(d => d.name).slice(-2)).toEqual(['Upper A', 'Upper A (2)']);
  r = duplicarTreino(r, 0);
  expect(r.days[1].name).toBe('Treino A (cópia)');
  r = moverTreino(r, 1, 0);
  expect(r.days[0].name).toBe('Treino A (cópia)');
  r = removerTreino(r, 0);
  expect(r.days).toHaveLength(7);
 });
});

describe('Semana', () => {
 it('começa com a semana da divisão e troca um dia', () => {
  const r = ulEsporte();
  expect(semanaSugerida(r)).toEqual([0, 1, null, 2, null, 3, null]);
  expect(trocarDia(r, 2, 0).week).toEqual([0, 1, 0, 2, null, 3, null]);
  expect(trocarDia(r, 0, null).week![0]).toBeNull();
 });
 it('numa divisão criada usa o distribuidor que já existe', () => {
  const r = adicionarItens(rascunhoProprio(perfil), 0, ['supino'], catalogo);
  expect(semanaSugerida(r).filter(i => i !== null)).toHaveLength(3);
 });
 it('a nota é calculada', () => {
  const r = ulEsporte();
  expect(notaDaSemana(r, catalogo, true)).toBe('4 treinos na semana: cada parte do corpo treina 2 vezes. Os dias livres ficam para o esporte e o descanso.');
  expect(notaDaSemana(trocarDia(r, 2, 0), catalogo, false)).toBe('5 treinos na semana: cada parte do corpo treina de 2 a 3 vezes. Os dias livres ficam para o descanso.');
 });
});

describe('plano salvo: aba Treino, Detalhe e Editar', () => {
 const plan = structuredClone(seed.plan) as Plan;
 it('último dia feito e minutos', () => {
  const days = { '2026-11-20': { workouts: { UA: { status: 'done' } } }, '2026-11-25': { workout: { sessionId: 'UA', status: 'partial' } }, '2026-11-26': { workouts: { UB: { status: 'done' } } } };
  expect(ultimoFeito(days, 'UA')).toBe('2026-11-25');
  expect(ultimoFeito(days, 'LB')).toBeNull();
  expect(minutosDoTreino(plan, 'UA')).toBe(80);
 });
 it('o Editar grava nome, ordem, prescrição, troca e exercício novo; o histórico não muda', () => {
  const edicao = edicaoDoTreino(plan, 'UA')!;
  expect(edicao.nome).toBe('Upper A');
  const [primeiro, segundo, ...resto] = edicao.itens;
  const novos = [{ ...segundo, ex: { ...segundo.ex, s: [4, 4, 4] } }, primeiro, ...resto.slice(1), { key: 99, id: null, sourceId: 'face', ex: { ...plan.ex.face } }];
  const { plan: salvo, id } = salvarEdicao(plan, 'UA', { nome: 'Superior A', itens: novos });
  expect(id).toBe('UA');
  expect(salvo.sess.UA.name).toBe('Superior A');
  expect(salvo.sess.UA.ex[0]).toBe(segundo.id);
  expect(salvo.ex[segundo.id!].s).toEqual([4, 4, 4]);
  expect(salvo.sess.UA.ex).not.toContain(resto[0].id);
  expect(salvo.sess.UA.ex.at(-1)).toMatch(/^manual-ex-\d+-face$/);
  expect(salvo.ex[resto[0].id!]).toEqual(plan.ex[resto[0].id!]);
  const criado = salvarEdicao(plan, null, { nome: 'Novo treino', itens: [] });
  expect(criado.plan.order).toContain(criado.id);
 });
});

describe('atividadesDaSemana (T1.1: a Semana mostra a atividade fixa ao lado do dia)', () => {
 it('usa as respostas: jiu-jitsu na segunda e na quinta, esporte com o nome dado e corrida', () => {
  const dias = atividadesDaSemana([{ kind: 'luta', days: [0, 3] }, { kind: 'esporte', days: [5], label: 'Vôlei de praia' }, { kind: 'corrida', days: [6] }]);
  expect(dias).toEqual(['Jiu-jitsu', null, null, 'Jiu-jitsu', null, 'Vôlei de praia', 'Corrida']);
 });
 it('esporte sem nome vira "Esporte"; dia repetido fica com a primeira atividade, como na rotina', () => {
  expect(atividadesDaSemana([{ kind: 'luta', days: [1] }, { kind: 'esporte', days: [1, 2], label: '  ' }])).toEqual([null, 'Jiu-jitsu', 'Esporte', null, null, null, null]);
 });
 it('sem respostas, nenhum dia tem atividade', () => {
  expect(atividadesDaSemana([])).toEqual(Array(7).fill(null));
 });
});
