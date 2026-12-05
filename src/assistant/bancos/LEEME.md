# Bancos de frases para medir el asistente

Idea tomada de Controlito: el asistente se mejora con evidencia, no por impresión. Hay tres bancos y no se mezclan:

| Banco | Quién lo escribe | Para qué | Regla |
| --- | --- | --- | --- |
| Desarrollo (`../bank.test.ts`) | Quien programa | Programar y no empeorar | Se puede mirar y ajustar |
| Medición (`medicion.json`) | El usuario, sin ver el asistente | Medir de verdad | Congelado con huella; nunca se programa mirando sus fallas |
| Uso real (`uso-real-AAAA-MM.json`) | El usuario, en la app | Ver qué pasa en el día a día | Se congela antes de programar |

## Qué es «funcionar bien» (en este orden)

1. Cero errores con daño: proponer una acción equivocada, o una que pediste NO hacer.
2. Cero respuestas sin salida: siempre hay botones, sugerencias o Sí / No.
3. Como mucho una pregunta, y con la opción correcta entre los botones.
4. Meta: 95 % resuelto a la primera.

`../medicion.test.ts` corre cada banco de esta carpeta: falla si la huella no coincide (alguien tocó una frase) o si hay
errores con daño o respuestas sin salida; el porcentaje resuelto a la primera se informa, no se exige.

## Formato

```json
{
  "nombre": "Medición 1",
  "quien": "el usuario, sin ver el asistente",
  "congelado": "2026-12-05",
  "huella": "…",
  "items": [
    { "texto": "qué me toca hoy", "espera": "que-toca" },
    { "texto": "no anotes la caminata", "espera": "nada" }
  ]
}
```

`espera` es la intención que tenía que entender (ver `IntentId` en `../intents.ts`) o `"nada"` si el pedido niega una
acción. Las frases se escriben como salen, con errores y abreviaturas.

## Pasos

1. Banco de medición: el usuario escribe 40–50 pedidos como los haría en el gimnasio, sin mirar el asistente.
2. Uso real: en la app, Ajustes → Asistente → «Exportar pedidos para medir el asistente»; después
   `node scripts/asistente/banco-desde-pedidos.mjs <pedidos.json> src/assistant/bancos/uso-real-AAAA-MM.json`.
3. Una persona completa `espera` en cada frase (las dudosas se le preguntan al usuario).
4. `node scripts/asistente/congelar-banco.mjs <banco.json>` y recién entonces `npm test`.
5. Cada falla se arregla con una regla nueva y su frase va al banco de desarrollo (nunca se edita el banco congelado).
