import { describe, expect, it } from 'vitest';
import { respond } from './engine';
import { assistantTestContext as ctx } from './fixtures';
import { fingerprint, judge, measure, type Bank, type BankItem } from './measure';

// Bancos congelados (medición y uso real). Ver src/assistant/bancos/LEEME.md.
const banks = import.meta.glob('./bancos/*.json', { eager: true, import: 'default' }) as Record<string, Bank>;

describe('medición: cómo se juzga cada respuesta', () => {
  const j = (texto: string, espera: BankItem['espera']) => judge({ texto, espera }, respond(texto, ctx()));

  it('acierto, pedido negado y no entendido', () => {
    expect(j('¿Qué toca hoy?', 'que-toca')).toBe('resuelto');
    expect(j('no anotes la caminata', 'nada')).toBe('resuelto');
    expect(j('asdf qwerty', 'que-toca')).toBe('no-entendio');
  });

  it('proponer una acción equivocada es un error con daño', () => {
    // Si esperaba «nada» y propone anotar, o si esperaba otra cosa y propone cambiar la rutina.
    expect(j('anotá pádel 90 minutos', 'nada')).toBe('error-con-dano');
    expect(j('hoy quiero hacer la rutina B', 'que-toca')).toBe('error-con-dano');
  });

  it('el empate pregunta: cuenta si la opción correcta está entre los botones', () => {
    expect(j('pendientes constancia', 'constancia')).toBe('pregunta-con-opcion');
    expect(j('pendientes constancia', 'que-toca')).toBe('pregunta-sin-opcion');
  });

  it('la huella cambia si se toca una frase', async () => {
    const a = await fingerprint([{ texto: 'hola', espera: 'ayuda' }]);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await fingerprint([{ texto: 'hola!', espera: 'ayuda' }])).not.toBe(a);
  });

  it('resume por resultado y calcula lo resuelto a la primera', () => {
    const m = measure(
      [
        { texto: '¿Qué toca hoy?', espera: 'que-toca' },
        { texto: 'no anotes la caminata', espera: 'nada' },
        { texto: 'asdf qwerty', espera: 'ayuda' },
      ],
      ctx(),
    );
    expect(m.porResultado).toMatchObject({ resuelto: 2, 'no-entendio': 1, 'error-con-dano': 0, 'sin-salida': 0 });
    expect(m.primeraVez).toBeCloseTo(2 / 3, 5);
  });
});

describe('medición con bancos congelados', () => {
  const list = Object.entries(banks);
  if (!list.length) it.todo('banco de medición: faltan las frases escritas por el usuario sin ver el asistente');
  for (const [file, bank] of list) {
    it(`${bank.nombre}: congelado y sin errores con daño ni respuestas sin salida`, async () => {
      expect(await fingerprint(bank.items), `${file}: el banco cambió después de congelarlo`).toBe(bank.huella);
      const m = measure(bank.items, ctx());
      const pct = Math.round(m.primeraVez * 100);
      console.log(`${bank.nombre} (${bank.quien}, congelado ${bank.congelado}): ${m.porResultado.resuelto} de ${m.total} a la primera (${pct} %; meta 95 %).`, m.porResultado);
      const bad = m.detalle.filter((d) => d.resultado === 'error-con-dano' || d.resultado === 'sin-salida').map((d) => `«${d.texto}» → ${d.obtuvo} (${d.resultado})`);
      expect(bad, bad.join('\n')).toEqual([]);
    });
  }
});
