import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Detection } from '@/types';
import type { ColorName } from '@/agents/intent';

const det = (cls: string, colors: ColorName[] = []): Detection => ({
  class: cls, score: 0.9, bbox: [400, 100, 120, 200], colorAnalysis: { colors },
});

async function run(command: string, detections: Detection[] = [], key = '') {
  vi.resetModules();
  vi.stubEnv('VITE_GEMINI_API_KEY', key);
  const { orchestrateCommand } = await import('@/agents/orchestrator');
  const { useRobotStore: store } = await import('@/store/useRobotStore');
  const result = await orchestrateCommand(command, detections, store.getState(), () => {});
  return { ...result, robot: store.getState() };
}

const geminiReplies = (body: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }],
  })));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('sin API key', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => { throw new Error('no debe llamar a la red'); }));
  });

  it('avanza', async () => {
    const { robot } = await run('Robot, muévete hacia adelante');
    expect(robot.y).toBeCloseTo(300);
  });
  it('retrocede', async () => {
    const { robot } = await run('retrocede 2 pasos');
    expect(robot.y).toBeCloseTo(510);
  });
  it.each([
    ['Gira a la izquierda', -135],
    ['gira a la derecha', -45],
    ['gira 90 grados a la derecha', 0],
  ])('%s', async (command, rotation) => {
    const { robot } = await run(command, [det('person')]);
    expect(robot.rotation).toBeCloseTo(rotation);
  });
  it('detente', async () => {
    const { intent, robot } = await run('detente');
    expect(intent.kind).toBe('stop');
    expect(robot.y).toBe(450);
  });
  it.each([
    ['Ve hacia la persona', det('person')],
    ['ve hacia el teléfono', det('cell phone')],
    ['ve hacia el teclado', det('keyboard')],
    ['Busca el objeto rojo', det('bottle', ['red'])],
    ['busca el objeto azul', det('bottle', ['blue'])],
  ])('%s', async (command, detection) => {
    const { visionResult, robot } = await run(command, [detection]);
    expect(visionResult?.bestMatch).toBe(detection.class);
    const tx = visionResult!.normalizedX * 600, ty = visionResult!.normalizedY * 600;
    expect(Math.hypot(tx - robot.x, ty - robot.y)).toBeCloseTo(70, 0);
  });
  it.each([
    ['ve hacia la cartera', [det('car')]],
    ['ve a la botella', []],
    ['ve hacia el perro', [det('hot dog')]],
    ['busca la botella azul', [det('bottle', ['red'])]],
  ])('no se mueve: %s', async (command, detections) => {
    const { visionResult, plan, robot } = await run(command, detections);
    expect(visionResult?.found).toBe(false);
    expect(plan.actions).toEqual([]);
    expect(robot.y).toBe(450);
  });
  it.each([
    'gira en dirección hacia la persona',
    'gira hacia la persona',
    'mira a la persona',
    'apunta a la persona',
  ])('gira sin avanzar: %s', async (command) => {
    const { intent, robot } = await run(command, [det('person')]);
    expect(intent.kind).toBe('face');
    expect(robot.rotation).toBeCloseTo(-56.7, 0);
    expect(robot.x).toBe(300);
    expect(robot.y).toBe(450);
  });
  it('no gira si el objeto no está', async () => {
    const { plan, robot } = await run('gira hacia la botella', [det('person')]);
    expect(plan.actions).toEqual([]);
    expect(robot.rotation).toBe(-90);
  });
  it('avisa cuando no entiende', async () => {
    const { intent, plan } = await run('contame un chiste');
    expect(intent.kind).toBe('unknown');
    expect(plan.reasoning).toMatch(/No entendí/);
  });
});

describe('nodos del grafo', () => {
  it.each([
    ['avanza', [], ['thinking', 'planning', 'moving']],
    ['ve hacia la persona', [det('person')], ['thinking', 'scanning', 'planning', 'moving']],
    ['ve a la botella', [], ['thinking', 'scanning', 'planning']],
  ])('%s', async (command, detections, expected) => {
    vi.resetModules();
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    const { orchestrateCommand } = await import('@/agents/orchestrator');
    const stages: string[] = [];
    await orchestrateCommand(command, detections, { x: 300, y: 450, rotation: -90 }, () => {}, (s) => {
      stages.push(s);
    });
    expect(stages).toEqual(expected);
  });
});

describe('con API key', () => {
  it('no llama a Gemini para comandos simples', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await run('detente', [], 'test-key');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('usa Gemini para lenguaje libre, con la key en un header', async () => {
    geminiReplies({ kind: 'turn', direction: 'left', degrees: 30 });
    const { robot } = await run('ponte mirando un poco hacia la ventana', [], 'test-key');
    expect(robot.rotation).toBeCloseTo(-120);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).not.toContain('test-key');
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
  });
  it('rechaza una respuesta fuera de esquema', async () => {
    geminiReplies({ kind: 'move', direction: 'forward', steps: 100000 });
    await expect(run('haz algo increíble', [], 'test-key')).rejects.toThrow(/formato inesperado/);
  });
  it('muestra el error cuando Gemini falla', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 429 })));
    await expect(run('haz algo increíble', [], 'test-key')).rejects.toThrow(/límite de peticiones/);
  });
});
