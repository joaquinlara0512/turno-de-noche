# Turno de noche

Juego de rol para practicar el examen oral de Medicina Interna. Cada día llega un paciente ficticio nuevo a la Posta y un doctor muy poco paciente te interroga.

**Los pacientes son inventados. El juego es material de estudio, no tiene relación con el hospital y no reemplaza las guías clínicas ni a tus docentes.**

## Ponerlo en marcha

1. **Hacer público el repositorio.** Settings, General, al final: Change repository visibility, Make public.
2. **Activar la página.** Settings, Pages, Source: **GitHub Actions**.
3. **Guardar la clave que escribe los casos.** Crea una gratis en [Google AI Studio](https://aistudio.google.com/apikey). Luego Settings, Secrets and variables, Actions, New repository secret. Nombre: `GEMINI_API_KEY`.
4. **Primera publicación.** Actions, Turno diario, Run workflow.
5. **En el iPhone.** Abre la página en Safari, Compartir, Agregar a pantalla de inicio. Ábrela desde el ícono y pega tu clave en Ajustes. Esa clave queda solo en el teléfono.

Sin claves el juego también funciona: usa los casos que ya existen y te corriges con la pauta.

## Cómo funciona

- `docs/`: el juego. Es una página que se instala en el iPhone y sirve sin conexión.
- `docs/casos/`: un archivo por caso, `indice.json` con la fecha de cada uno y `guardia.json` con los casos cortos.
- `generador/`: mantiene 14 días de casos en reserva. Elige el tema según el peso del EUNACOM (`temas.mjs`), pide el caso a Gemini, valida la estructura y las cuentas, y lo hace revisar aparte. Si la última revisión encuentra un error grave, lo descarta.
- `pruebas/`: `npm test` revisa reglas, casos y generador. `node pruebas/partida.mjs` juega partidas completas en Chrome.

Los casos escritos por inteligencia artificial lo dicen al final de la evaluación: hay que contrastar lo importante.

Letras: Baloo 2 y Barlow, con licencia SIL Open Font License 1.1.
