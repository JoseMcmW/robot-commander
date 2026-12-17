import type { ColorName } from '@/agents/intent';
import type { Detection } from '@/types';

export interface VirtualObject {
  class: 'bottle' | 'chair' | 'person';
  label: string;
  x: number;
  y: number;
  color: ColorName;
}

export const VIRTUAL_OBJECTS: VirtualObject[] = [
  { class: 'bottle', label: 'Botella verde', x: 120, y: 190, color: 'green' },
  { class: 'chair', label: 'Silla roja', x: 480, y: 220, color: 'red' },
  { class: 'person', label: 'Persona azul', x: 290, y: 90, color: 'blue' },
];

/** Los objetos virtuales entran al grafo con el mismo formato que COCO-SSD (video 640x480). */
export const virtualDetections: Detection[] = VIRTUAL_OBJECTS.map((o) => ({
  class: o.class,
  score: 0.99,
  bbox: [(o.x / 600) * 640 - 30, (o.y / 600) * 480 - 30, 60, 60],
  colorAnalysis: { colors: [o.color] },
}));
