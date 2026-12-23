import { describe, expect, it } from 'vitest';
import { ajustarExercicio, cargaTexto, concluirExercicio, desfazerExercicio, fizMais, passoDaCarga, passoDasRepeticoes, resumoDoExercicio, type Contexto } from '../../src/domain/registroRapido';
import { suggestNext } from '../../src/domain/progression';
import { confirmSet, placeholderFor } from '../../src/domain/setPlaceholder';
import type { SetEntry } from '../../src/domain/workout';
import type { Exercise } from '../../src/application/repository';

// Issue #27: ✓ do exercício = "fiz como sugerido".
const ex = (m = 'kg'): Exercise => ({ n: 'Supino', s: [3, 3, 3], r: ['6–8', '6–8', '6–8'], m });
const s = (kg: string, reps: string, extra: Partial<SetEntry> = {}): SetEntry => ({ kg, reps, done: true, ...extra });
const vazias = (n = 3): SetEntry[] => Array.from({ length: n }, () => ({ kg: '', reps: '', done: false }));
const ctx = (previous: SetEntry[], e = ex()): Contexto => ({ ex: e, week: 0, previous, suggestion: suggestNext({ ex: e, week: 0, history: previous.length ? [previous] : [], lower: false }) });

/** O que o "série por série" grava tocando no ✓ de cada série, na ordem. */
function umaAUma(rows: SetEntry[], c: Contexto): SetEntry[] {
 const out = rows.map(r => ({ ...r }));
 out.forEach((r, i) => { const x = confirmSet({ kg: r.kg, reps: r.reps }, placeholderFor({ ...c, today: out, index: i }), c.ex); if (x.ok) out[i] = x.set; });
 return out;
}

describe('concluir com 1 toque', () => {
 it.each([['mesmas repetições', [s('40', '7'), s('40', '7'), s('40', '7')]], ['repetições diferentes', [s('40', '8'), s('40', '7'), s('37,5', '6')]], ['topo da faixa (sobe a carga)', [s('40', '8'), s('40', '8'), s('40', '8')]]])('%s: grava igual ao série por série', (_n, anterior) => {
  const c = ctx(anterior as SetEntry[]), r = concluirExercicio(vazias(), c);
  expect(r).toEqual({ ok: true, rows: umaAUma(vazias(), c) });
 });
 it('mantém o que já tinha sido feito ou digitado', () => {
  const r = concluirExercicio([s('45', '6'), { kg: '45', reps: '', done: false }, ...vazias(1)], ctx([s('40', '7'), s('40', '7'), s('40', '7')]));
  expect(r.ok && r.rows.map(x => [x.kg, x.reps, x.done])).toEqual([['45', '6', true], ['45', '7', true], ['45', '7', true]]);
 });
 it('aquecimento fica como está', () => {
  const r = concluirExercicio([{ kg: '', reps: '', done: false, kind: 'warm' }, ...vazias()], ctx([s('40', '7')]));
  expect(r.ok && r.rows[0]).toEqual({ kg: '', reps: '', done: false, kind: 'warm' });
 });
 it('sem histórico não inventa valor', () => { expect(concluirExercicio(vazias(), ctx([]))).toEqual({ ok: false, falta: 'reps' }); });
});

describe('desfazer, ajustar e resumo', () => {
 it('desfazer deixa as séries em branco; ajustar vale para todas', () => {
  expect(desfazerExercicio([s('40', '7'), s('40', '7')])).toEqual(vazias(2));
  expect(ajustarExercicio(vazias(2), '42,5', '6')).toEqual([s('42,5', '6'), s('42,5', '6')]);
 });
 it('texto da linha', () => {
  expect(resumoDoExercicio(vazias(), ctx([s('40', '7'), s('40', '7'), s('40', '7')]))).toEqual({ kg: '40', reps: '3 × 7', feito: false });
  expect(resumoDoExercicio(vazias(), ctx([s('40', '8'), s('40', '7'), s('40', '6')])).reps).toBe('8, 7 e 6');
  expect(resumoDoExercicio(vazias(), ctx([]))).toEqual({ kg: null, reps: '3 × 6–8', feito: false });
  expect(resumoDoExercicio([s('40', '7'), s('40', '7'), s('40', '7')], ctx([]))).toMatchObject({ reps: '3 × 7', feito: true });
 });
});

// Issue #28
describe('Fiz mais', () => {
 it('soma 1 repetição por série, até o topo da faixa; no topo, some', () => {
  expect(fizMais([s('40', '7'), s('40', '8'), s('40', '6')], ex(), 0)).toEqual([s('40', '8'), s('40', '8'), s('40', '7')]);
  expect(fizMais([s('40', '8'), s('40', '8'), s('40', '8')], ex(), 0)).toBeNull();
 });
 it('só depois de feito, e não para tempo', () => {
  expect(fizMais(vazias(), ex(), 0)).toBeNull();
  expect(fizMais([s('', '30')], { ...ex('s'), r: ['30–40', '30–40', '30–40'] }, 0)).toBeNull();
 });
 it('aquecimento não muda', () => {
  const w: SetEntry = { kg: '20', reps: '5', done: true, kind: 'warm' };
  expect(fizMais([w, s('40', '7')], ex(), 0)).toEqual([w, s('40', '8')]);
 });
 it('com todas no topo, a próxima sessão sugere a carga maior; sem "Fiz mais", ela nunca sobe', () => {
  const sessao = (h: SetEntry[][], mais: boolean) => { const c = { ex: ex(), week: 0, previous: h.at(-1)!, suggestion: suggestNext({ ex: ex(), week: 0, history: h, lower: false }) }; const r = concluirExercicio(vazias(), c); if (!r.ok) throw Error(); return mais ? fizMais(r.rows, ex(), 0) ?? r.rows : r.rows; };
  const rodar = (mais: boolean) => { const h = [[s('40', '6'), s('40', '6'), s('40', '6')]]; for (let i = 0; i < 4; i++) h.push(sessao(h, mais)); return h.map(x => `${x[0]!.kg}x${x[0]!.reps}`); };
  expect(rodar(false)).toEqual(['40x6', '40x6', '40x6', '40x6', '40x6']);
  expect(rodar(true)).toEqual(['40x6', '40x7', '40x8', '42,5x7', '42,5x8']);
 });
});
describe('passo da carga', () => {
 it('usa o mesmo da progressão: 2,5 kg em cima e 5 kg nas pernas; nunca abaixo de 0; sem valor começa no passo', () => {
  expect(passoDaCarga('40', 1, false)).toBe('42,5'); expect(passoDaCarga('40', 1, true)).toBe('45');
  expect(passoDaCarga('2,5', -1, true)).toBe('0'); expect(passoDaCarga('', 1, false)).toBe('2,5');
  expect(passoDasRepeticoes('7', 1)).toBe('8'); expect(passoDasRepeticoes('1', -1)).toBe('1'); expect(passoDasRepeticoes('', 1, '6–8')).toBe('6');
 });
});

describe('carga na lista', () => {
 it('peso do corpo sem carga extra não mostra "0 kg"; com carga extra ou exercício de carga, mostra', () => {
  expect(cargaTexto('0', ex('bw'))).toBe('');
  expect(cargaTexto('5', ex('bw'))).toBe(' · 5 kg');
  expect(cargaTexto('0', ex('kg'))).toBe(' · 0 kg');
  expect(cargaTexto('22,5', ex('kg'))).toBe(' · 22,5 kg');
  expect(cargaTexto(null, ex('kg'))).toBe('');
 });
});
