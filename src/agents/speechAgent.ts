import { safeJsonParse } from '@/utils/safeJson';
import { callGemini, isDemoMode } from './geminiClient';
import { intentSchema, type Intent } from './intent';
import { parseWithRules } from './ruleParser';

const buildPrompt = (command: string) => `Clasifica la orden para un robot móvil. Responde solo con un objeto JSON, con una de estas formas:
{"kind":"move","direction":"forward"|"backward","steps":1-20}
{"kind":"turn","direction":"left"|"right","degrees":1-360}
{"kind":"stop"}
{"kind":"go_to","target":"<clase COCO-SSD en inglés, p. ej. bottle, cell phone>"|null,"color":"red"|"blue"|"green"|"yellow"|null}
{"kind":"face","target":"<clase COCO-SSD en inglés>"|null,"color":"red"|"blue"|"green"|"yellow"|null}
{"kind":"unknown"}
Usa "face" para girar hacia o mirar un objeto sin avanzar, y "go_to" para desplazarse hasta él.
Usa "unknown" si no es una orden para el robot.
Orden: ${JSON.stringify(command)}`;

/** Reglas primero; Gemini solo para lo que las reglas no entienden. */
export async function interpretCommand(command: string): Promise<Intent> {
  const byRules = parseWithRules(command);
  if (byRules) return byRules;
  if (isDemoMode) return { kind: 'unknown' };

  const parsed = intentSchema.safeParse(safeJsonParse(await callGemini(buildPrompt(command))));
  if (!parsed.success) throw new Error('Gemini devolvió una respuesta con un formato inesperado');
  return parsed.data;
}
