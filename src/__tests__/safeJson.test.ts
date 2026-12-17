import { describe, expect, it } from 'vitest';
import { safeJsonParse } from '@/utils/safeJson';

describe('safeJsonParse', () => {
  it('parses plain JSON', () => {
    expect(safeJsonParse('{"a":1}')).toEqual({ a: 1 });
  });
  it('parses JSON wrapped in a markdown fence', () => {
    expect(safeJsonParse('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
  it('extracts JSON surrounded by prose', () => {
    expect(safeJsonParse('Claro: {"a":1} listo')).toEqual({ a: 1 });
  });
  it('throws when there is no JSON', () => {
    expect(() => safeJsonParse('nada')).toThrow();
  });
});
