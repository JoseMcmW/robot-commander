import { describe, expect, it } from 'vitest';
import { analyzeRegionColor } from '@/ml/colorDetection';

const solid = (r: number, g: number, b: number) =>
  ({ data: new Uint8ClampedArray([r, g, b, 255, r, g, b, 255]) }) as ImageData;

describe('analyzeRegionColor', () => {
  it.each([
    ['red', [220, 20, 20]],
    ['blue', [20, 20, 220]],
    ['green', [20, 200, 40]],
    ['yellow', [230, 210, 20]],
  ] as const)('detects %s', (name, [r, g, b]) => {
    expect(analyzeRegionColor(solid(r, g, b)).colors).toEqual([name]);
  });
  it('ignores grays', () => {
    expect(analyzeRegionColor(solid(128, 128, 128)).colors).toEqual([]);
  });
});
