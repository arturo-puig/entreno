// Congela un banco de frases del asistente: le pone la fecha y la huella (SHA-256 de sus frases).
// Después de congelado, si alguien toca una frase, la prueba de medición falla.
// Uso: node scripts/asistente/congelar-banco.mjs src/assistant/bancos/medicion.json
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Uso: node scripts/asistente/congelar-banco.mjs <banco.json>');
  process.exit(1);
}
const bank = JSON.parse(readFileSync(file, 'utf8'));
if (!Array.isArray(bank.items) || !bank.items.length) throw new Error('El banco no tiene frases («items»).');
const missing = bank.items.filter((i) => typeof i.texto !== 'string' || !i.espera);
if (missing.length) throw new Error(`Faltan «texto» o «espera» en ${missing.length} frases: completalas antes de congelar.`);
const huella = createHash('sha256').update(JSON.stringify(bank.items)).digest('hex');
if (bank.huella && bank.huella !== huella) {
  throw new Error('Este banco ya estaba congelado y sus frases cambiaron: no se vuelve a congelar. Hacé un banco nuevo.');
}
const out = { ...bank, congelado: bank.congelado ?? new Date().toISOString().slice(0, 10), huella };
writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
console.log(`${file}: ${bank.items.length} frases congeladas (${huella.slice(0, 12)}…).`);
