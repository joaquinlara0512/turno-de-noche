import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as M from '../docs/motor.js';
import { entera } from '../docs/gemini.js';
const R = new URL('../docs/casos/', import.meta.url);
const lee = (f) => JSON.parse(readFileSync(new URL(f, R)));
const casos = readdirSync(R).filter((f) => !['indice.json', 'guardia.json'].includes(f)).map(lee);
const lleno = (c, v = 1) => Object.fromEntries(M.PREGUNTAS.map(([q]) => [q, c.pauta[q].map(() => v)]));

test('todos los casos cumplen la estructura', () => { for (const c of casos) assert.deepEqual(M.revisarCaso(c), [], c.id); });
test('el índice apunta a casos que existen, sin fechas repetidas', () => {
  const i = lee('indice.json').casos; assert.equal(new Set(i.map((x) => x.fecha)).size, i.length); assert.equal(new Set(i.map((x) => x.id)).size, i.length);
  for (const x of i) { const c = casos.find((k) => k.id === x.id); assert.ok(c, x.id); assert.equal(c.area, x.area); assert.equal(c.tema, x.tema); }
});
test('la exigencia es 60% para el 4,0', () => { assert.equal(M.nota(0), 1); assert.equal(M.nota(60), 4); assert.equal(M.nota(75), 5.1); assert.equal(M.nota(100), 7); });
test('puntaje perfecto, mitad y reprobación', () => {
  const c = casos.find((x) => x.id === 'tep-001');
  assert.equal(M.puntuar(c, { cumple: lleno(c), desempeno: 15 }).total, 100);
  const m = M.puntuar(c, { cumple: lleno(c), desempeno: 15, mitad: [0] }); assert.equal(m.pts.q6, 10); assert.equal(m.total, 90);
  assert.equal(M.puntuar(c, { cumple: lleno(c), desempeno: 15, reprueba: [0] }).nota, 3.9);
  assert.equal(M.puntuar(c, { cumple: lleno(c, 0), desempeno: 0 }).nota, 1);
  assert.equal(M.puntuar(c, { cumple: { q1: [9, 'x', -3] }, desempeno: 99, reprueba: [44], mitad: [8], extra: [7] }).total, 19);
  assert.equal(M.puntuar(c, { cumple: lleno(c), desempeno: 10, extra: [0] }, 2).total, 93);
});
test('un turno guardado cuando se pedía el destino conserva su puntaje', () => {
  const t = M.competencias({ q1: 20, q2: 15, q3: 10, q4: 10, q5: 5, q6: 15, q7: 10, des: 15 }).find((x) => x.n === 'Temple'); assert.deepEqual([t.p, t.m], [30, 30]);
  assert.equal(M.PREGUNTAS.reduce((a, [, , m]) => a + m, 0) + M.MAX_DESEMPENO, 100);
});
test('repasos a los 3, 10 y 30 días; un error reinicia', () => {
  const e = M.vacio(), c = casos.find((x) => x.id === 'tep-001'), ev = { cumple: lleno(c), desempeno: 15 };
  const logros = M.cerrarCaso(e, c, M.puntuar(c, ev), ev, '2026-12-30');
  assert.ok(logros.includes('Primer turno')); assert.equal(e.libreta.tep.vence, '2027-01-02');
  assert.equal(M.pendientes(e, '2027-01-01').length, 0); assert.equal(M.pendientes(e, '2027-01-02').length, 1);
  M.cerrarRepaso(e, 'tep', true, '2027-01-02'); assert.equal(e.libreta.tep.vence, '2027-01-12');
  M.cerrarRepaso(e, 'tep', false, '2027-01-12'); assert.equal(e.libreta.tep.nivel, 0);
  for (const d of ['2027-01-15', '2027-01-25', '2027-02-24']) M.cerrarRepaso(e, 'tep', true, d);
  assert.equal(e.libreta.tep.nivel, 3); assert.equal(M.pendientes(e, '2028-01-01').length, 0); assert.ok(e.logros.revancha);
});
test('repetir un caso no suma experiencia dos veces', () => {
  const e = M.vacio(), c = casos[0], ev = { cumple: lleno(c), desempeno: 15 }, r = M.puntuar(c, ev);
  M.cerrarCaso(e, c, r, ev, '2026-12-24'); const x = e.xp; M.cerrarCaso(e, c, r, ev, '2026-12-25'); assert.equal(e.xp, x);
});
test('semana de lunes a domingo y agenda del día', () => {
  assert.equal(M.lunes('2026-12-27'), '2026-12-21'); assert.equal(M.lunes('2026-12-28'), '2026-12-28');
  const i = { casos: [{ fecha: '2026-12-24', id: 'a' }, { fecha: '2026-12-25', id: 'b' }, { fecha: '2026-12-26', id: 'c' }] }, e = M.vacio();
  const a = M.agenda(i, e, '2026-12-25'); assert.equal(a.hoy.id, 'b'); assert.deepEqual(a.atrasados.map((x) => x.id), ['a']); assert.equal(M.agenda(i, e, '2027-01-05').hoy, undefined);
});
test('las frases del doctor nunca quedan a mitad de palabra', () => {
  assert.equal(entera('Corta.'), 'Corta.');
  assert.equal(entera(`${'Una frase completa. '.repeat(30)}`), 'Una frase completa. '.repeat(21).trim());
  assert.match(entera('palabra '.repeat(80)), /palabra…$/);
});
