import { beforeEach, describe, expect, it } from 'vitest';
import { useRobotStore } from '@/store/useRobotStore';

describe('useRobotStore', () => {
  beforeEach(() => useRobotStore.setState(useRobotStore.getInitialState(), true));

  it('moves forward along its heading', () => {
    useRobotStore.getState().moveForward();
    expect(useRobotStore.getState().x).toBeCloseTo(300);
    expect(useRobotStore.getState().y).toBeCloseTo(420);
  });
  it('stays inside the arena', () => {
    for (let i = 0; i < 100; i++) useRobotStore.getState().moveForward();
    expect(useRobotStore.getState().y).toBe(40);
  });
  it('keeps the last 10 commands', () => {
    for (let i = 0; i < 15; i++) useRobotStore.getState().addCommand(`c${i}`);
    expect(useRobotStore.getState().commandHistory).toHaveLength(10);
    expect(useRobotStore.getState().commandHistory[0]).toBe('c5');
  });
});
