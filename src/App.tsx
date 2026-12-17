import { useCallback, useState } from 'react';
import { Dropdown } from './components/Dropdown';
import { HelpButton } from './components/HelpButton';
import { AgentGraph, type AgentRun } from './components/AgentGraph';
import { WebcamCapture } from './components/WebcamCapture';
import { VoiceInput } from './components/VoiceInput';
import { RobotScene } from './components/scene/RobotScene';
import { virtualDetections } from './components/scene/virtualObjects';
import type { Stage } from './agents/graph';
import { orchestrateCommand } from './agents/orchestrator';
import { isDemoMode } from './agents/geminiClient';
import { useRobotStore } from './store/useRobotStore';
import { Activity, Bot, Box, Camera, History } from 'lucide-react';
import type { Detection } from './types';

export default function App() {
  const [statuses, setStatuses] = useState(['🤖 Esperando comando...']);
  const setStatus = useCallback((text: string) => setStatuses((prev) => [text, ...prev].slice(0, 30)), []);
  const [isProcessing, setIsProcessing] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [useCamera, setUseCamera] = useState(false);
  const [run, setRun] = useState<AgentRun | null>(null);
  const robotState = useRobotStore();

  const handleListening = useCallback((listening: boolean) => {
    const { activity, setActivity } = useRobotStore.getState();
    if (listening) setActivity('listening');
    else if (activity === 'listening') setActivity('idle');
  }, []);

  const handleStage = async (stage: Stage) => {
    useRobotStore.getState().setActivity(stage === 'planning' ? 'thinking' : stage);
    setRun((prev) => ({ stages: [...(prev?.stages ?? []), stage], state: 'running' }));
    // Pausas breves para poder seguir cada agente con la vista (y ver el barrido del sensor)
    const pause = { thinking: 500, scanning: 1400, planning: 600, moving: 0 }[stage];
    if (pause) await new Promise((r) => setTimeout(r, pause));
  };

  const handleVoiceCommand = async (command: string) => {
    if (isProcessing) return;

    setIsProcessing(true);
    setRun(null);
    robotState.addCommand(command);

    try {
      const result = await orchestrateCommand(
        command,
        useCamera ? detections : virtualDetections,
        robotState,
        setStatus,
        handleStage
      );
      setRun((prev) => prev && { ...prev, state: 'done' });
      robotState.setActivity(
        result.intent.kind !== 'go_to' && result.intent.kind !== 'face' ? 'idle' : result.visionResult?.found ? 'arrived' : 'not_found'
      );

      // Actualizar el target en el store para visualización con coordenadas normalizadas
      if (!result.visionResult?.found) {
        robotState.clearTarget();
      } else {
        robotState.setTarget(
          result.visionResult.bestMatch,
          result.visionResult.position,
          result.visionResult.verticalPosition || 'middle',
          result.visionResult.normalizedX ?? 0.5,
          result.visionResult.normalizedY ?? 0.5
        );
      }
      if (result.plan?.reasoning) {
        robotState.setReasoning(result.plan.reasoning);
      }
    } catch (error) {
      console.error('Error:', error);
      setRun((prev) => prev && { ...prev, state: 'error' });
      robotState.setActivity('idle');
      robotState.stop();
      setStatus(`❌ ${error instanceof Error ? error.message : 'Error procesando comando'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const examples = useCamera
    ? ['Ve hacia la persona', 'Avanza 3 pasos', 'Gira a la izquierda', 'Detente']
    : ['Ve hacia la silla', 'Ve hacia la botella verde', 'Avanza 3 pasos', 'Gira a la izquierda'];
  const history = [...robotState.commandHistory].reverse();

  return (
    <div className="flex h-dvh min-h-[540px] flex-col gap-2 bg-[radial-gradient(ellipse_at_top,#0f1b26_0%,#0A0D12_60%)] p-2 text-[#E6EDF3] sm:gap-3 sm:p-3">
      <header className="flex shrink-0 items-center gap-2.5 px-1">
        <span className="grid size-9 place-items-center rounded-xl border border-[#22D3EE]/20 bg-[#22D3EE]/10 text-[#22D3EE]">
          <Bot size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base">
            Robot <span className="text-[#22D3EE]">Commander</span>
          </h1>
          <p className="truncate text-[11px] text-slate-500">Voz · Visión · LangGraph · Gemini</p>
        </div>
        {isDemoMode && (
          <span
            title="Sin API key de Gemini: funcionan los comandos simples; el lenguaje libre necesita una key."
            className="rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] text-[#F59E0B]"
          >
            Modo demo
          </span>
        )}
        <HelpButton />
      </header>

      <main className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-2 sm:gap-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-1 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="relative min-h-0 overflow-hidden rounded-2xl border border-white/[0.07] shadow-2xl shadow-black/40" aria-label="Simulación">
          <RobotScene virtual={!useCamera} />
          <AgentGraph run={run} />
          {useCamera && (
            <div className="absolute bottom-2 left-2 w-32 sm:w-48 xl:w-56">
              <WebcamCapture onDetectionsUpdate={setDetections} />
            </div>
          )}
        </section>

        <aside className="thin-scroll flex max-h-[48dvh] min-h-0 flex-col gap-2 overflow-y-auto sm:gap-3 lg:max-h-none">
          <div className="flex shrink-0 gap-1 rounded-2xl border border-white/[0.07] bg-[#141A23]/80 p-1 backdrop-blur" role="group" aria-label="Fuente de objetos">
            {[false, true].map((camera) => (
              <button
                key={String(camera)}
                type="button"
                disabled={isProcessing}
                aria-pressed={useCamera === camera}
                onClick={() => {
                  setUseCamera(camera);
                  setDetections([]);
                  robotState.clearTarget();
                }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                  useCamera === camera ? 'bg-[#22D3EE]/15 text-[#22D3EE]' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {camera ? <Camera size={15} /> : <Box size={15} />}
                {camera ? 'Mi cámara' : 'Objetos virtuales'}
              </button>
            ))}
          </div>

          <div className="shrink-0">
            <VoiceInput onCommand={handleVoiceCommand} disabled={isProcessing} onListeningChange={handleListening} />
          </div>

          <div className="thin-scroll flex shrink-0 gap-1.5 overflow-x-auto lg:flex-wrap" aria-label="Comandos de ejemplo">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                disabled={isProcessing}
                onClick={() => handleVoiceCommand(example)}
                className="shrink-0 rounded-full border border-white/[0.07] bg-white/[0.02] px-3 py-1.5 text-[11px] text-slate-400 transition-colors hover:border-[#22D3EE]/40 hover:text-[#22D3EE] disabled:opacity-40"
              >
                {example}
              </button>
            ))}
          </div>

          <div className="shrink-0">
            <Dropdown icon={<Activity size={16} />} title="Estado del sistema" summary={statuses[0]} items={statuses} empty="Sin actividad aún" />
          </div>
          <div className="shrink-0">
            <Dropdown icon={<History size={16} />} title="Historial de comandos" summary={history[0] ?? 'Sin comandos aún'} items={history} empty="Sin comandos aún" />
          </div>
        </aside>
      </main>
    </div>
  );
}
