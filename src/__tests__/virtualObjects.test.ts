import { describe, expect, it } from 'vitest';
import { virtualDetections, VIRTUAL_OBJECTS } from '@/components/scene/virtualObjects';
import { analyzeDetections } from '@/agents/visionAgent';

describe('objetos virtuales', () => {
  it.each(VIRTUAL_OBJECTS)('$label se encuentra por clase y color en su posición', (o) => {
    const result = analyzeDetections(virtualDetections, { kind: 'go_to', target: o.class, color: o.color });
    expect(result.found).toBe(true);
    expect(result.normalizedX * 600).toBeCloseTo(o.x);
    expect(result.normalizedY * 600).toBeCloseTo(o.y);
  });

  it('no inventa objetos que no están', () => {
    expect(analyzeDetections(virtualDetections, { kind: 'go_to', target: 'giraffe', color: null }).found).toBe(false);
  });
});
