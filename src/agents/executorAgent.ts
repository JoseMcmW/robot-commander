import { useRobotStore } from '@/store/useRobotStore';
import type { RobotAction } from './plannerAgent';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Divide un valor en tramos iguales de como máximo `max`, para animarlo sin pasarse. */
function chunks(total: number, max: number): number[] {
  const count = Math.ceil(Math.abs(total) / max);
  return Array<number>(count).fill(total / count);
}

export async function executeActions(actions: RobotAction[], frameMs = 100): Promise<void> {
  const store = useRobotStore.getState();
  for (const action of actions) {
    if (action.type === 'move') {
      for (const d of chunks(action.distance, 30)) {
        store.moveBy(d);
        await wait(frameMs);
      }
    } else if (action.type === 'turn') {
      for (const d of chunks(action.degrees, 15)) {
        store.turnBy(d);
        await wait(frameMs);
      }
    }
  }
  store.stop();
}
