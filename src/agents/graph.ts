import { Annotation, END, START, StateGraph } from '@langchain/langgraph/web';
import type { Detection } from '@/types';
import { executeActions } from './executorAgent';
import type { Intent } from './intent';
import { planAction, type ActionPlan } from './plannerAgent';
import { interpretCommand } from './speechAgent';
import { analyzeDetections, type VisionResult } from './visionAgent';

export type Stage = 'thinking' | 'scanning' | 'planning' | 'moving';
export type StageHandler = (stage: Stage) => void | Promise<void>;

type RobotPose = { x: number; y: number; rotation: number };

const RobotState = Annotation.Root({
  command: Annotation<string>(),
  detections: Annotation<Detection[]>(),
  pose: Annotation<RobotPose>(),
  intent: Annotation<Intent>(),
  vision: Annotation<VisionResult | null>(),
  actionPlan: Annotation<ActionPlan>(),
});

/**
 *  START -> speech --(go_to)--> vision -> planner -> executor -> END
 *                  --(resto)-------------> planner --(sin acciones)-> END
 */
export function buildRobotGraph(onStatus: (status: string) => void, onStage: StageHandler = () => {}) {
  return new StateGraph(RobotState)
    .addNode('speech', async (s) => {
      onStatus('🎤 Interpretando el comando...');
      await onStage('thinking');
      return { intent: await interpretCommand(s.command), vision: null };
    })
    .addNode('look', async (s) => {
      onStatus('👁️ Analizando objetos detectados...');
      if (s.intent.kind !== 'go_to' && s.intent.kind !== 'face') return {};
      await onStage('scanning');
      return { vision: analyzeDetections(s.detections, s.intent) };
    })
    .addNode('planner', async (s) => {
      onStatus('🧠 Planificando acciones...');
      await onStage('planning');
      return { actionPlan: planAction(s.intent, s.vision, s.pose) };
    })
    .addNode('executor', async (s) => {
      onStatus(`🤖 Ejecutando: ${s.actionPlan.reasoning}`);
      await onStage('moving');
      await executeActions(s.actionPlan.actions);
      return {};
    })
    .addEdge(START, 'speech')
    .addConditionalEdges('speech', (s) => (s.intent.kind === 'go_to' || s.intent.kind === 'face' ? 'look' : 'planner'), ['look', 'planner'])
    .addEdge('look', 'planner')
    .addConditionalEdges('planner', (s) => (s.actionPlan.actions.length > 0 ? 'executor' : END), ['executor', END])
    .addEdge('executor', END)
    .compile();
}
