import { Component, lazy, Suspense, type ReactNode } from 'react';
import { RobotCanvas } from '@/components/RobotCanvas';

const Scene3D = lazy(() => import('./Scene3D'));

/** Si WebGL o el chunk 3D fallan, se muestra la vista 2D. */
class Fallback2D extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <RobotCanvas /> : this.props.children;
  }
}

export function RobotScene({ virtual }: { virtual: boolean }) {
  return (
    <Fallback2D>
      <Suspense
        fallback={
          <div className="w-full h-[55vh] min-h-[320px] max-h-[600px] rounded-xl border border-[#27313F] bg-[#0A0D12] grid place-items-center text-sm text-slate-400">
            Cargando escena 3D...
          </div>
        }
      >
        <Scene3D virtual={virtual} />
      </Suspense>
    </Fallback2D>
  );
}
