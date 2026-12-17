import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const post = async (command: unknown, ip = '1.1.1.1') => {
  const { POST } = await import('../../api/interpret');
  return POST(new Request('http://localhost/api/interpret', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify({ command }),
  }));
};
const ok = () => Response.json({ candidates: [{ content: { parts: [{ text: '{"kind":"stop"}' }] } }] });

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  vi.stubGlobal('fetch', vi.fn(async () => ok()));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('/api/interpret', () => {
  it('devuelve la respuesta de Gemini sin exponer la key', async () => {
    const response = await post('quédate quieto ahí');
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain('test-key');
  });
  it.each([[''], [42], ['a'.repeat(301)]])('rechaza un comando inválido (%#)', async (command) => {
    expect((await post(command)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('responde 501 sin key configurada', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    expect((await post('hola')).status).toBe(501);
  });
  it('limita a 10 comandos por minuto por IP', async () => {
    for (let i = 0; i < 10; i++) expect((await post('hola')).status).toBe(200);
    expect((await post('hola')).status).toBe(429);
    expect((await post('hola', '2.2.2.2')).status).toBe(200);
  });
  it('reintenta una vez si Gemini da 503', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response('', { status: 503 }));
    expect((await post('hola')).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('avisa si Gemini sigue caído', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('', { status: 503 }));
    expect((await post('hola')).status).toBe(502);
  });
});
