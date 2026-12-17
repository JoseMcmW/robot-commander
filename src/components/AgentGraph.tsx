import { Fragment } from 'react';
import { Brain, Car, Eye, MessageSquareText } from 'lucide-react';
import type { Stage } from '@/agents/graph';

export interface AgentRun {
  /** Nodos por los que pasó el comando, en orden */
  stages: Stage[];
  state: 'running' | 'done' | 'error';
}

const NODES = [
  { stage: 'thinking', label: 'Voz', Icon: MessageSquareText },
  { stage: 'scanning', label: 'Visión', Icon: Eye },
  { stage: 'planning', label: 'Planner', Icon: Brain },
  { stage: 'moving', label: 'Ejecutor', Icon: Car },
] as const;

type NodeState = 'idle' | 'active' | 'done' | 'error' | 'skipped';

function nodeState(stage: Stage, run: AgentRun | null): NodeState {
  if (!run) return 'idle';
  const index = run.stages.indexOf(stage);
  if (index === -1) return run.state === 'running' ? 'idle' : 'skipped';
  if (index < run.stages.length - 1 || run.state === 'done') return 'done';
  return run.state === 'error' ? 'error' : 'active';
}

const STYLES: Record<NodeState, string> = {
  idle: 'border-white/10 text-slate-500',
  active: 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE] shadow-[0_0_16px_rgba(34,211,238,0.55)] motion-safe:animate-pulse',
  done: 'border-[#34D399]/60 bg-[#34D399]/10 text-[#34D399]',
  error: 'border-[#F43F5E]/70 bg-[#F43F5E]/10 text-[#F43F5E]',
  skipped: 'border-dashed border-white/10 text-slate-600',
};

const NAMES: Record<NodeState, string> = {
  idle: 'en espera', active: 'trabajando', done: 'listo', error: 'falló', skipped: 'no se usó',
};

export function AgentGraph({ run }: { run: AgentRun | null }) {
  return (
    <div
      role="group"
      aria-label="Grafo de agentes"
      className="pointer-events-none absolute left-1/2 top-14 flex -translate-x-1/2 items-start rounded-2xl border border-white/10 bg-[#0A0D12]/85 px-2.5 py-2 backdrop-blur lg:top-3"
    >
      {NODES.map(({ stage, label, Icon }, i) => {
        const state = nodeState(stage, run);
        return (
          <Fragment key={stage}>
            {i > 0 && (
              <span className={`mt-4 h-px w-3 transition-colors sm:w-5 ${state === 'idle' || state === 'skipped' ? 'bg-white/10' : 'bg-[#22D3EE]/60'}`} />
            )}
            <span className="flex w-12 flex-col items-center gap-1 sm:w-14" title={`${label}: ${NAMES[state]}`}>
              <span className={`grid size-8 place-items-center rounded-xl border transition-all duration-300 ${STYLES[state]}`}>
                <Icon size={16} aria-hidden />
              </span>
              <span className={`text-[9px] ${state === 'idle' || state === 'skipped' ? 'text-slate-600' : 'text-slate-300'}`}>{label}</span>
              <span className="sr-only">{NAMES[state]}</span>
            </span>
          </Fragment>
        );
      })}
    </div>
  );
}
