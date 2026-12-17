import { describe, expect, it } from 'vitest';
import { analyzeRegionColor } from '@/ml/colorDetection';

const solid = (r: number, g: number, b: number) =>
  ({ data: new Uint8ClampedArray([r, g, b, 255, r, g, b, 255]) }) as ImageData;

describe('analyzeRegionColor', () => {
  it('flags a red region', () => {
    expect(analyzeRegionColor(solid(220, 20, 20)).isRed).toBe(true);
  });
  it('does not flag a blue region', () => {
    expect(analyzeRegionColor(solid(20, 20, 220)).isRed).toBe(false);
  });
});
