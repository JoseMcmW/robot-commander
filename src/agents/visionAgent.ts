import type { Detection } from '@/types';
import type { Intent } from './intent';
import { findCocoClass } from './vocabulary';

export interface VisionResult {
  found: boolean;
  bestMatch: string | null;
  confidence: number;
  position: 'left' | 'center' | 'right';
  verticalPosition: 'top' | 'middle' | 'bottom';
  normalizedX: number;
  normalizedY: number;
  requestedTarget: string;
}

const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

export function analyzeDetections(
  detections: Detection[],
  intent: Extract<Intent, { kind: 'go_to' | 'face' }>,
): VisionResult {
  const wanted = intent.target ? (findCocoClass(intent.target) ?? intent.target.toLowerCase()) : null;
  const { color } = intent;
  const best = detections
    .filter((d) => !wanted || d.class === wanted)
    .filter((d) => !color || d.colorAnalysis?.colors.includes(color))
    .sort((a, b) => b.score - a.score)[0];

  const requestedTarget = [wanted ?? 'objeto', color].filter(Boolean).join(' ');
  if (!best) {
    return {
      found: false, bestMatch: null, confidence: 0, position: 'center', verticalPosition: 'middle',
      normalizedX: 0.5, normalizedY: 0.5, requestedTarget,
    };
  }

  const [x, y, width, height] = best.bbox;
  const normalizedX = (x + width / 2) / VIDEO_WIDTH;
  const normalizedY = (y + height / 2) / VIDEO_HEIGHT;
  return {
    found: true,
    bestMatch: best.class,
    confidence: best.score,
    position: normalizedX < 0.33 ? 'left' : normalizedX > 0.66 ? 'right' : 'center',
    verticalPosition: normalizedY < 0.33 ? 'top' : normalizedY > 0.66 ? 'bottom' : 'middle',
    normalizedX,
    normalizedY,
    requestedTarget,
  };
}
