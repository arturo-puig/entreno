import { respond, type AssistantContext, type Reply } from './engine';
import type { IntentId } from './intents';

/**
 * Medición del asistente con bancos de frases congelados (idea tomada de Controlito).
 * Tres bancos que no se mezclan: desarrollo (bank.test.ts, se programa mirándolo), medición (frases tuyas
 * escritas sin ver el asistente) y uso real (tus pedidos exportados). Los dos últimos se congelan con una
 * huella antes de programar: nunca se ajusta el asistente mirando sus fallas.
 *
 * «Funcionar bien», en este orden:
 * 1. Cero errores con daño: proponer una acción equivocada (o una que pediste NO hacer).
 * 2. Cero respuestas sin salida: siempre hay botones, sugerencias o Sí / No.
 * 3. Como mucho una pregunta, y con la opción correcta entre los botones.
 * 4. Meta: 95 % resuelto a la primera.
 */

/** Lo que se espera: la intención correcta, o «nada» (pedido negado: no hacer nada). */
export interface BankItem {
  texto: string;
  espera: IntentId | 'nada';
  [extra: string]: unknown;
}

export interface Bank {
  nombre: string;
  /** Quién escribió las frases (y si vio o no el asistente). */
  quien: string;
  /** AAAA-MM-DD en que se congeló. */
  congelado: string;
  /** SHA-256 de `items`: si alguien lo toca después de congelarlo, la prueba falla. */
  huella: string;
  items: BankItem[];
}

export type Outcome =
  | 'resuelto'
  | 'pregunta-con-opcion'
  | 'pregunta-sin-opcion'
  | 'no-entendio'
  | 'equivocado'
  | 'error-con-dano'
  | 'sin-salida';

export const OUTCOMES: Outcome[] = ['resuelto', 'pregunta-con-opcion', 'pregunta-sin-opcion', 'no-entendio', 'equivocado', 'error-con-dano', 'sin-salida'];

/** Cómo le fue a una respuesta frente a lo esperado. */
export function judge(item: BankItem, r: Reply): Outcome {
  if (!r.chips?.length && !r.buttons?.length && !r.confirm) return 'sin-salida';
  if (item.espera === 'nada') {
    if (r.confirm) return 'error-con-dano';
    return r.entities.negated === true ? 'resuelto' : 'equivocado';
  }
  // Empate entre dos intenciones: el asistente pregunta con botones.
  const options = (r.chips ?? []).flatMap((c) => (c.action.type === 'force' && !c.action.exerciseId ? [c.action.intent] : []));
  if (r.text.startsWith('¿Qué querés:') && options.length) return options.includes(item.espera) ? 'pregunta-con-opcion' : 'pregunta-sin-opcion';
  if (r.intent === item.espera) return 'resuelto';
  if (r.confirm) return 'error-con-dano';
  return r.intent === 'no-entendi' ? 'no-entendio' : 'equivocado';
}

export interface Measurement {
  total: number;
  porResultado: Record<Outcome, number>;
  /** Resueltos a la primera ÷ total (meta: 0,95). */
  primeraVez: number;
  detalle: { texto: string; espera: string; obtuvo: IntentId; resultado: Outcome }[];
}

export function measure(items: BankItem[], ctx: AssistantContext): Measurement {
  const detalle = items.map((item) => {
    const r = respond(item.texto, ctx);
    return { texto: item.texto, espera: item.espera, obtuvo: r.intent, resultado: judge(item, r) };
  });
  const porResultado = Object.fromEntries(OUTCOMES.map((o) => [o, detalle.filter((d) => d.resultado === o).length])) as Record<Outcome, number>;
  return { total: items.length, porResultado, primeraVez: items.length ? porResultado.resuelto / items.length : 0, detalle };
}

/** Huella de un banco: SHA-256 (hex) del JSON de sus frases. La misma que calcula scripts/asistente/congelar-banco.mjs. */
export async function fingerprint(items: BankItem[]): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(items));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
