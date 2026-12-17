import { z } from 'zod';

export const COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type ColorName = (typeof COLORS)[number];

export const intentSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('move'),
    direction: z.enum(['forward', 'backward']),
    steps: z.number().int().min(1).max(20).default(5),
  }),
  z.object({
    kind: z.literal('turn'),
    direction: z.enum(['left', 'right']),
    degrees: z.number().min(1).max(360).default(45),
  }),
  z.object({ kind: z.literal('stop') }),
  z
    .object({
      kind: z.literal('go_to'),
      // Clase COCO en inglés ("cell phone"); null si solo se pidió un color
      target: z.string().trim().min(1).nullable().default(null),
      color: z.enum(COLORS).nullable().default(null),
    })
    .refine((i) => i.target !== null || i.color !== null, 'go_to necesita target o color'),
  z
    .object({
      // Girar hasta quedar de frente al objeto, sin avanzar
      kind: z.literal('face'),
      target: z.string().trim().min(1).nullable().default(null),
      color: z.enum(COLORS).nullable().default(null),
    })
    .refine((i) => i.target !== null || i.color !== null, 'face necesita target o color'),
  z.object({ kind: z.literal('unknown') }),
]);

export type Intent = z.infer<typeof intentSchema>;
