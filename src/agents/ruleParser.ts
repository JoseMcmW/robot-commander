import { intentSchema, type Intent } from './intent';
import { findCocoClass, findColor, normalize } from './vocabulary';

/** Interpreta comandos simples sin llamar al LLM. Devuelve null si es ambiguo. */
export function parseWithRules(command: string): Intent | null {
  const t = normalize(command);
  if (!t) return null;

  // Negaciones y órdenes compuestas se dejan al LLM
  if (/\b(no|luego|despues)\b/.test(t)) return null;

  if (/\b(detente|detenete|para|parate|frena|alto|stop|quieto)\b/.test(t) && t.split(' ').length <= 3) {
    return { kind: 'stop' };
  }

  const number = t.match(/\b(\d{1,3})\b/);
  const n = number ? Number(number[1]) : undefined;

  if (/\b(gira|girar|dobla|rota|turn)\b/.test(t)) {
    const direction = /\b(izquierda|left)\b/.test(t) ? 'left' : /\b(derecha|right)\b/.test(t) ? 'right' : null;
    if (!direction) return null;
    const parsed = intentSchema.safeParse({ kind: 'turn', direction, degrees: n });
    return parsed.success ? parsed.data : null;
  }

  if (/\b(ve|anda|vete|busca|encontra|encuentra|acercate|dirigete|go to|find)\b/.test(t)) {
    const target = findCocoClass(t);
    const color = findColor(t);
    if (target || color) return { kind: 'go_to', target, color };
  }

  const backward = /\b(retrocede|atras|backward|back)\b/.test(t);
  const forward = /\b(adelante|avanza|avanzar|forward)\b/.test(t);
  if (backward !== forward) {
    const parsed = intentSchema.safeParse({ kind: 'move', direction: backward ? 'backward' : 'forward', steps: n });
    return parsed.success ? parsed.data : null;
  }

  return null;
}
