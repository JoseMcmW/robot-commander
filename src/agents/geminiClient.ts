const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

export const isDemoMode = !API_KEY || API_KEY === 'your_api_key_here';

export async function callGemini(prompt: string): Promise<string> {
  if (isDemoMode) throw new Error('No hay API key de Gemini configurada');

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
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
