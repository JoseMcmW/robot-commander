import { safeJsonParse } from '@/utils/safeJson';
import { callGemini, isDemoMode } from './geminiClient';
import { intentSchema, type Intent } from './intent';
import { parseWithRules } from './ruleParser';

/** Reglas primero; Gemini solo para lo que las reglas no entienden. */
export async function interpretCommand(command: string): Promise<Intent> {
  const byRules = parseWithRules(command);
  if (byRules) return byRules;
  if (isDemoMode) return { kind: 'unknown' };

  const parsed = intentSchema.safeParse(safeJsonParse(await callGemini(command)));
  if (!parsed.success) throw new Error('Gemini devolvió una respuesta con un formato inesperado');
  return parsed.data;
}
