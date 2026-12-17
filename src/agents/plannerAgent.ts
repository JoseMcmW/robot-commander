import type { Intent } from './intent';
import type { VisionResult } from './visionAgent';

export type RobotAction =
  | { type: 'move'; distance: number } // px; negativo = retroceder
  | { type: 'turn'; degrees: number } // grados; negativo = izquierda
  | { type: 'stop' };

export interface ActionPlan {
  actions: RobotAction[];
  reasoning: string;
}

const STEP_PX = 30;
const ARENA_PX = 600;
/** Distancia a la que el robot frena frente al objetivo */
export const STOP_DISTANCE_PX = 70;

export function planAction(
  intent: Intent,
  vision: VisionResult | null,
  robot: { x: number; y: number; rotation: number },
): ActionPlan {
  switch (intent.kind) {
    case 'move': {
      const forward = intent.direction === 'forward';
      return {
        actions: [{ type: 'move', distance: intent.steps * STEP_PX * (forward ? 1 : -1) }],
        reasoning: `${forward ? 'Avanzando' : 'Retrocediendo'} ${intent.steps} pasos`,
      };
    }
    case 'turn': {
      const left = intent.direction === 'left';
      return {
        actions: [{ type: 'turn', degrees: intent.degrees * (left ? -1 : 1) }],
        reasoning: `Girando ${intent.degrees}° a la ${left ? 'izquierda' : 'derecha'}`,
      };
    }
    case 'face':
    case 'go_to': {
      if (!vision?.found) {
        return { actions: [], reasoning: `No encontré "${vision?.requestedTarget ?? intent.target ?? intent.color}" en la escena` };
      }
      const dx = vision.normalizedX * ARENA_PX - robot.x;
      const dy = vision.normalizedY * ARENA_PX - robot.y;
      let turn = (Math.atan2(dy, dx) * 180) / Math.PI - robot.rotation;
      turn = ((((turn + 180) % 360) + 360) % 360) - 180;
      if (intent.kind === 'face') {
        return {
          actions: [{ type: 'turn', degrees: turn }],
          reasoning: `Girando ${Math.round(Math.abs(turn))}° para mirar hacia ${vision.bestMatch}`,
        };
      }
      const distance = Math.max(0, Math.hypot(dx, dy) - STOP_DISTANCE_PX);
      if (distance === 0) return { actions: [{ type: 'stop' }], reasoning: `Ya estoy frente a ${vision.bestMatch}` };
      return {
        actions: [{ type: 'turn', degrees: turn }, { type: 'move', distance }],
        reasoning: `Girando ${Math.round(Math.abs(turn))}° y avanzando hacia ${vision.bestMatch}`,
      };
    }
    case 'stop':
      return { actions: [{ type: 'stop' }], reasoning: 'Deteniendo el robot' };
    case 'unknown':
      return { actions: [], reasoning: 'No entendí el comando. Prueba con "avanza", "gira a la izquierda" o "ve hacia la persona"' };
  }
}
