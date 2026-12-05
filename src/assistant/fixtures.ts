import { EXERCISES } from '../data/exercises';
import { HISTORY } from '../data/history';
import { MORNING_ROUTINES, ROUTINES, WEEK_PLAN } from '../data/routines';
import type { AssistantContext } from './engine';

/**
 * Contexto fijo para probar y medir el asistente: martes 3/11/2026 a las 8, con las rutinas como están en
 * tu celular (martes y jueves de ~40 min) y tu historial previo. Así una frase da siempre lo mismo.
 */
export const assistantTestContext = (extra: Partial<AssistantContext> = {}): AssistantContext => ({
  now: new Date(2026, 10, 3, 8, 0),
  exercises: EXERCISES,
  routines: ROUTINES.map((r) => (r.id in MORNING_ROUTINES ? { ...r, ...MORNING_ROUTINES[r.id as keyof typeof MORNING_ROUTINES] } : r)),
  weekPlan: WEEK_PLAN,
  sessions: HISTORY,
  metrics: [],
  ownMedia: new Set(),
  ...extra,
});
