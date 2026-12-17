import { buildPrompt } from './prompt';

// La key local solo se lee en desarrollo: un build de producción nunca la incluye.
const API_KEY: string = import.meta.env.DEV ? (import.meta.env.VITE_GEMINI_API_KEY ?? '') : '';
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

export const isDemoMode = import.meta.env.DEV && (!API_KEY || API_KEY === 'your_api_key_here');

/** En producción la llamada pasa por /api/interpret, que tiene la key en el servidor. */
async function callProxy(command: string): Promise<string> {
  const response = await fetch('/api/interpret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command }),
    signal: AbortSignal.timeout(15_000),
  });
  const data: { text?: unknown; error?: unknown } | null = await response.json().catch(() => null);
  if (response.ok && typeof data?.text === 'string') return data.text;
  throw new Error(typeof data?.error === 'string' ? data.error : `El servidor respondió con un error (${response.status})`);
}

/** Devuelve el JSON (como texto) con el que Gemini clasifica el comando. */
export async function callGemini(command: string): Promise<string> {
  if (!import.meta.env.DEV) return callProxy(command);
  if (isDemoMode) throw new Error('No hay API key de Gemini configurada');

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(command) }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1024,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    if (response.status === 429) throw new Error('Gemini: se alcanzó el límite de peticiones, prueba en un momento');
    throw new Error(`Gemini respondió con un error (${response.status})`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== 'string') throw new Error('Gemini devolvió una respuesta vacía');
  return text;
}
