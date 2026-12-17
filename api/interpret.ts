import { buildPrompt } from '../src/agents/prompt.js';

declare const process: { env: Record<string, string | undefined> };

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';
const MAX_COMMAND_LENGTH = 300;
const WINDOW_MS = 60_000;
const MAX_PER_IP = 10;
const MAX_TOTAL = 60;

// En memoria: es por instancia de la función, frena abusos simples.
const hits = new Map<string, number[]>();

function isRateLimited(ip: string, now = Date.now()): boolean {
  let total = 0;
  for (const [key, times] of hits) {
    const recent = times.filter((t) => now - t < WINDOW_MS);
    if (recent.length) hits.set(key, recent);
    else hits.delete(key);
    total += recent.length;
  }
  const mine = hits.get(ip) ?? [];
  if (mine.length >= MAX_PER_IP || total >= MAX_TOTAL) return true;
  hits.set(ip, [...mine, now]);
  return false;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(501, 'La demo no tiene configurado Gemini. Prueba un comando simple, como "avanza 3 pasos"');

  const body: unknown = await request.json().catch(() => null);
  const command = (body as { command?: unknown } | null)?.command;
  if (typeof command !== 'string' || !command.trim() || command.length > MAX_COMMAND_LENGTH) {
    return fail(400, `El comando debe ser texto de hasta ${MAX_COMMAND_LENGTH} caracteres`);
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  if (isRateLimited(ip)) return fail(429, 'Demasiados comandos seguidos, prueba en un minuto');

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 800));
    let response: Response;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(command) }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1024, responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(4_000),
      });
    } catch {
      continue;
    }
    if (response.status === 429) return fail(429, 'Gemini: se alcanzó el límite de peticiones, prueba en un momento');
    if (response.status >= 500) continue;
    if (!response.ok) return fail(502, `Gemini respondió con un error (${response.status})`);

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string') return fail(502, 'Gemini devolvió una respuesta vacía');
    return Response.json({ text });
  }
  return fail(502, 'Gemini no está respondiendo ahora, prueba en un momento');
}
