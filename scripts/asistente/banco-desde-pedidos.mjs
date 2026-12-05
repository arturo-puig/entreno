// Arma el borrador de un banco de «uso real» a partir de los pedidos exportados desde la app
// (Ajustes → Asistente → «Exportar pedidos para medir el asistente»).
// Solo toma lo que escribiste vos (no los botones, que son frases de la app), sin repetidos.
// El borrador sale con «espera» vacío: una persona completa qué tenía que entender en cada frase y
// recién ahí se congela (congelar-banco.mjs), antes de mirar cómo le fue al asistente.
// Uso: node scripts/asistente/banco-desde-pedidos.mjs entreno-pedidos-2026-12-05.json src/assistant/bancos/uso-real-2026-12.json
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('Uso: node scripts/asistente/banco-desde-pedidos.mjs <pedidos.json> <banco.json>');
  process.exit(1);
}
const data = JSON.parse(readFileSync(input, 'utf8'));
if (data.app !== 'entreno' || data.kind !== 'pedidos-asistente' || !Array.isArray(data.items)) throw new Error('El archivo no es una exportación de pedidos de Entreno.');
const seen = new Set();
const items = [];
for (const p of data.items) {
  // Pedidos de antes de registrar el canal: los tocados con un botón traen «frase → etiqueta».
  const typed = p.channel ? p.channel === 'escrito' : !String(p.text).includes(' → ');
  if (!typed) continue;
  const texto = String(p.text).trim();
  const key = texto.toLowerCase();
  if (!texto || seen.has(key)) continue;
  seen.add(key);
  items.push({ texto, espera: null, eligio: p.intent, opinion: p.feedback ?? null });
}
const until = data.exportedAt.slice(0, 10);
writeFileSync(
  output,
  `${JSON.stringify({ nombre: `Uso real hasta ${until}`, quien: 'el usuario (frases reales escritas en la app)', congelado: null, huella: null, items }, null, 2)}\n`,
);
console.log(`${output}: ${items.length} frases escritas (de ${data.items.length} pedidos). Completá «espera» en cada una y congelalo.`);
