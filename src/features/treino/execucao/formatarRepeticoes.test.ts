import { describe, expect, it } from 'vitest';
import { formatarRepeticoes } from './formatarRepeticoes';

describe('formatarRepeticoes', () => {
 it.each([
  ['8–10', '8 a 10'],
  ['12', '12'],
  ['8–10 por perna', '8 a 10 por perna'],
  ['8-10 por lado', '8 a 10 por lado'],
 ])('exibe %s como %s', (input, output) => {
  expect(formatarRepeticoes(input)).toBe(output);
 });
});
