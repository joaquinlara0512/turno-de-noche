import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AREAS, PREGUNTAS, revisarCaso } from '../docs/motor.js';
import { TEMAS, proximoTema } from '../generador/temas.mjs';
import { ajustarPuntos, gasesCalzan, problemas, problemasGuardia, sinDestino } from '../generador/revision.mjs';
import { crear, hoyChile } from '../generador/generar.mjs';
const R = new URL('../docs/casos/', import.meta.url), lee = (f) => JSON.parse(readFileSync(new URL(f, R)));
const casos = readdirSync(R).filter((f) => !['indice.json', 'guardia.json'].includes(f)).map(lee);

test('los temas usan las mismas áreas del juego y no se repiten', () => {
  assert.deepEqual(Object.keys(TEMAS).sort(), [...AREAS].sort());
  const k = Object.values(TEMAS).flatMap((t) => t.temas.map((x) => x[0])); assert.equal(new Set(k).size, k.length);
  for (const c of casos) assert.ok(TEMAS[c.area].temas.some(([t]) => t === c.tema), c.id);
});
test('en un año se respetan los pesos del EUNACOM y nunca se repite área dos días seguidos', () => {
  const l = []; for (let i = 0; i < 365; i++) l.push(proximoTema(l));
  for (let i = 1; i < l.length; i++) assert.notEqual(l[i].area, l[i - 1].area);
  for (const a of AREAS) assert.ok(Math.abs(l.filter((x) => x.area === a).length - (365 * TEMAS[a].peso) / 67) < 3, a);
});
test('los casos y guardias existentes pasan la revisión del generador', () => {
  for (const c of casos) assert.deepEqual(problemas(c), [], c.id);
  for (const g of lee('guardia.json')) assert.deepEqual(problemasGuardia(g), [], g.id);
});
test('detecta gases imposibles y nombres repetidos', () => {
  assert.ok(gasesCalzan('pH 7,29 · pCO₂ 64 · pO₂ 49 · HCO₃ 30')); assert.ok(!gasesCalzan('pH 7,10 · pCO₂ 40 · HCO₃ 28')); assert.ok(gasesCalzan('normales'));
  assert.match(problemas(casos[0], [{ nombre: casos[0].paciente.nombre }]).join(), /ya se usó/);
});
test('ajusta los puntos de la pauta sin perder criterios', () => {
  const c = structuredClone(casos[0]); for (const [q] of PREGUNTAS) c.pauta[q] = c.pauta[q].map(([t], i) => [t, i ? 3 : 7]);
  assert.deepEqual(revisarCaso(ajustarPuntos(c)), []);
});
test('solo acepta lo que pasa la última revisión', async () => {
  const pedir = async () => ({ v: 1 }), id = (x) => x, bien = () => [];
  assert.deepEqual(await crear('', id, bien, pedir, async () => ({ problemas: [{ grave: false, que: 'x' }] })), { v: 1 });
  assert.equal(await crear('', id, bien, pedir, async () => ({ problemas: [{ grave: true, que: 'dosis' }] })), null);
  assert.equal(await crear('', id, bien, pedir, async () => null), null);
  assert.equal(await crear('', id, () => ['mal'], pedir, async () => ({ problemas: [] })), null);
  assert.equal(await crear('', id, () => { throw new Error('forma'); }, pedir, async () => ({ problemas: [] })), null);
  let n = 0; assert.ok(await crear('', id, bien, pedir, async () => ({ problemas: n++ ? [] : [{ grave: true, que: 'dosis' }] }))); assert.equal(n, 2);
});
test('la fecha es la de Chile', () => { assert.equal(hoyChile(new Date('2026-12-25T02:00:00Z')), '2026-12-24'); });
test('la pauta solo pide lo del examen oral', () => {
  const con = (f) => { const c = structuredClone(casos[0]); f(c); return problemas(c).join(); };
  assert.match(con((c) => { c.pauta.q6[0][0] = 'Reposo absoluto'; }), /no dan puntos/);
  assert.match(con((c) => { c.pauta.q6 = [['Monitorización continua', 6], ['Omeprazol 80 mg EV', 14]]; }), /2 puntos/);
  assert.match(con((c) => { c.errores.mitad[0][1] = 'Dejarlo fuera de la UCI.'; }), /unidad/);
});
test('un caso sin destino es válido, y se quita si la IA lo escribe', () => {
  const c = sinDestino({ ...structuredClone(casos[0]), unidad: ['UTI'] });
  for (const k of ['pauta', 'modelo', 'pistas']) assert.equal(c[k].q5, undefined);
  assert.equal(c.unidad, undefined); assert.deepEqual(problemas(c), []);
});
