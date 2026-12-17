import type { Detection } from '@/types';
import type { Intent } from './intent';
import type { ActionPlan } from './plannerAgent';
import type { VisionResult } from './visionAgent';
import type { StageHandler } from './graph';

export interface OrchestrationResult {
  intent: Intent;
  visionResult: VisionResult | null;
  plan: ActionPlan;
}

/** Ejecuta un comando a través del grafo de agentes (LangGraph). */
export async function orchestrateCommand(
  command: string,
  detections: Detection[],
  pose: { x: number; y: number; rotation: number },
  onStatusUpdate: (status: string) => void,
  onStage?: StageHandler,
): Promise<OrchestrationResult> {
  // Import dinámico: LangGraph se descarga aparte, no bloquea la carga inicial
  const { buildRobotGraph } = await import('./graph');
  const { x, y, rotation } = pose;
  const state = await buildRobotGraph(onStatusUpdate, onStage).invoke({
    command,
    detections,
    pose: { x, y, rotation },
  });

  const plan = state.actionPlan;
  onStatusUpdate(plan.actions.length > 0 ? '✅ Comando completado' : `⚠️ ${plan.reasoning}`);
  return { intent: state.intent, visionResult: state.vision, plan };
}
