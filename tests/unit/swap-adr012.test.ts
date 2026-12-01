import { describe, expect, it } from 'vitest';
import { SWAP_GROUPS, extraSwapOptions, swapOptions } from '../../src/domain/swap';
import { guideFor } from '../../src/domain/exerciseNotes';
import seed from '../../data/plan.json';

describe('identidades das trocas', () => {
 it('oferece Hip thrust com barra uma vez e mantém a ordem', () => {
  expect(swapOptions('stiff')).toEqual(['mesa', 'nordic', 'stiff_uni', 'hip_b', 'ponte_h', 'ponte', 'ponte_uni']);
  expect(swapOptions('stiff', 'academia', 'intermediario', ['hip_l'])).not.toContain('hip_b');
 });
 it('não repete nomes do plano em nenhum local ou experiência', () => {
  const places = ['academia', 'casa_equip', 'casa_livre'] as const;
  const exercises: Record<string, { n: string }> = seed.plan.ex;
  const ids = new Set(SWAP_GROUPS.flatMap(group => places.flatMap(place => group[place])));
  for (const id of ids) for (const place of places) for (const experience of ['nunca', 'iniciante', 'intermediario'] as const) {
   const names = swapOptions(id, place, experience).flatMap(option => exercises[option]?.n ?? []);
   expect(new Set(names).size, `${id}, ${place}, ${experience}`).toBe(names.length);
  }
 });
});

describe('mais opções do mesmo grupo', () => {
 const original = seed.plan.ex.supino;
 const catalog = {
  ...seed.plan.ex,
  proprio: { ...original, n: 'Meu supino', g: 'peito' },
  no_treino: { ...original, n: 'Outro supino', g: 'peito' },
  outro_grupo: { ...original, n: 'Minha remada', g: 'costas' },
  sem_grupo: { ...original, n: 'Sem grupo', g: '' },
 };
 it('só oferece exercícios próprios do grupo que estão fora do treino, em qualquer local', () => {
  for (const place of ['academia', 'casa_equip', 'casa_livre'] as const) {
   expect(extraSwapOptions('supino', catalog, place, 'nunca', ['supino', 'no_treino'])).toEqual(['proprio']);
  }
  expect(extraSwapOptions('proprio', catalog, 'casa_livre', 'nunca', ['no_treino'])).toEqual(['flexao']);
  expect(extraSwapOptions('sem_grupo', catalog)).toEqual([]);
 });
 it('respeita o local, as exclusões, os aliases e a lista curada', () => {
  expect(extraSwapOptions('stiff', seed.plan.ex)).toEqual([]);
  expect(extraSwapOptions('proprio', { ...catalog, proprio: { ...original, g: 'costas' } }, 'academia', 'nunca')).not.toContain('barra');
 });
});

// Trocas e instruções dos exercícios novos do ADR 012 (docs/handoffs/conteudo-adr-012-textos.md, itens 3 e 4).
describe('trocas de ponte e sentar_levantar', () => {
 it('em casa sem equipamento, nos dois sentidos', () => {
  expect(swapOptions('sentar_levantar', 'casa_livre', 'nunca')).toEqual(['agach_livre', 'afundo_livre']);
  expect(swapOptions('agach_livre', 'casa_livre', 'nunca')).toEqual(['sentar_levantar', 'afundo_livre']);
  expect(swapOptions('ponte', 'casa_livre', 'nunca')).toEqual(['ponte_uni', 'stiff_uni']);
  expect(swapOptions('ponte_uni', 'casa_livre', 'nunca')).toEqual(['ponte', 'stiff_uni']);
 });
 it('ponte antes de ponte_uni; sentar_levantar por último no bilateral', () => {
  expect(swapOptions('hip_b', 'academia', 'iniciante')).toEqual(['ponte_h', 'ponte', 'ponte_uni', 'stiff', 'mesa', 'stiff_uni']);
  expect(swapOptions('hip_l', 'academia', 'iniciante')).toEqual(['ponte_h', 'ponte', 'ponte_uni', 'stiff', 'mesa', 'stiff_uni']);
  expect(swapOptions('ponte_h', 'casa_equip', 'nunca')).toEqual(['ponte', 'ponte_uni', 'stiff', 'stiff_uni']);
  expect(swapOptions('agach', 'academia', 'intermediario')).toEqual(['leg', 'goblet', 'agach_livre', 'sentar_levantar', 'bulg', 'afundo', 'afundo_livre']);
  expect(swapOptions('sentar_levantar', 'casa_equip', 'nunca')).toEqual(['goblet', 'agach_livre', 'bulg', 'afundo', 'afundo_livre']);
 });
 it('não oferece o que já está no treino do dia', () => {
  expect(swapOptions('sentar_levantar', 'casa_livre', 'nunca', ['afundo_livre'])).toEqual(['agach_livre']);
 });
});

describe('instruções finais', () => {
 it('ponte e sentar_levantar com os textos do conteúdo', () => {
  expect(guideFor('ponte')).toEqual({ passos: ['Deitado de costas, joelhos dobrados e pés no chão, afastados na largura do quadril.', 'Suba o quadril até ficar alinhado com os joelhos, aperte o glúteo por 1 segundo e desça devagar.'], erro: 'subir demais arqueando a lombar, em vez de subir apertando o glúteo.' });
  const s = guideFor('sentar_levantar')!;
  expect(s.passos).toEqual(['Sente na ponta de uma cadeira firme encostada na parede, pés afastados na largura do quadril.', 'Incline o tronco um pouco à frente e levante empurrando o chão com os pés; volte a sentar devagar, sem cair na cadeira.', 'Se precisar, apoie as mãos nos joelhos.']);
  expect(s.erro).toBe('sentar de uma vez, sem controlar a descida, ou deixar os joelhos se fecharem para dentro.');
 });
});
