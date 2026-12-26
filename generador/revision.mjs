// Revisión automática de un caso escrito por IA, antes de que llegue al teléfono.
import { PREGUNTAS, revisarCaso } from '../docs/motor.js';
const num = (s) => Number(String(s).replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
const plano = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* Reparte los puntos para que cada pregunta sume lo que debe, sin cambiar el orden de importancia. */
export function ajustarPuntos(c) {
  for (const [q, , max] of PREGUNTAS) {
    const l = c.pauta?.[q];
    if (!Array.isArray(l) || !l.length || l.length > max || l.some((x) => !Array.isArray(x) || !(Number(x[1]) > 0))) continue;
    const s = l.reduce((a, x) => a + Number(x[1]), 0), ideal = l.map((x) => (Number(x[1]) * max) / s), p = ideal.map((x) => Math.max(1, Math.floor(x)));
    for (let falta = max - p.reduce((a, b) => a + b, 0); falta !== 0; falta += falta > 0 ? -1 : 1) {
      const d = ideal.map((x, i) => (falta > 0 || p[i] > 1 ? (x - p[i]) * Math.sign(falta) : -Infinity));
      p[d.indexOf(Math.max(...d))] += Math.sign(falta);
    }
    c.pauta[q] = l.map((x, i) => [String(x[0]), p[i]]);
  }
  return c;
}
/* El destino (q5 y unidad) ya no se pregunta: se quita si la IA lo escribe igual. */
export function sinDestino({ unidad, ...c }) {
  for (const k of ['pauta', 'modelo', 'pistas']) if (c[k]) { c[k] = { ...c[k] }; delete c[k].q5; }
  return c;
}
/* Henderson-Hasselbalch: los gases inventados deben calzar entre sí. */
export function gasesCalzan(texto) {
  const t = String(texto).replace(/₂/g, '2').replace(/₃/g, '3'), de = (r) => { const m = t.match(r); return m && num(m[1]); };
  const ph = de(/pH\s*[:=]?\s*(\d[.,]\d+)/i), co2 = de(/pa?CO2\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i), hco3 = de(/HCO3-?\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i);
  if (!ph || !co2 || !hco3) return true;
  const esp = 0.0307 * co2 * 10 ** (ph - 6.1);
  return Math.abs(esp - hco3) <= Math.max(2, esp * 0.12);
}
export function problemas(c, previos = []) {
  const p = revisarCaso(c);
  if (p.length) return p;
  for (const [k, v] of c.resultados) if (/gas/i.test(k) && !gasesCalzan(v)) p.push(`gases incoherentes: ${v} (pH, pCO₂ y HCO₃ no calzan con Henderson-Hasselbalch)`);
  for (const [n, l] of [['vitales', c.vitales], ['resultados', c.resultados]]) if (l.some((x) => !Array.isArray(x) || x.length < 3 || ![0, 1].includes(x[2]) || !String(x[0]).trim() || !String(x[1]).trim())) p.push(`${n}: cada fila es [nombre, valor, 1 si está alterado o 0]`);
  for (const [q] of PREGUNTAS) if (c.pauta[q].length > 6) p.push(`pauta ${q}: máximo 6 criterios`);
  if (PREGUNTAS.some(([q]) => c.pauta[q].some(([t]) => /\b(reposo|r[ée]gimen)\b/i.test(t)))) p.push('reposo y régimen no dan puntos: quítalos de la pauta');
  if (c.pauta.q6.some(([t, n]) => /^monitori/i.test(t) && n > 2)) p.push('pauta q6: la monitorización vale 2 puntos como máximo');
  if (!c.pauta.q2.some(([t]) => /justifica/i.test(t))) p.push('pauta q2: falta «Justifica para qué pide cada examen»');
  if (/\b(UTI|UCI|UPC)\b|sala básica/.test(JSON.stringify([PREGUNTAS.map(([q]) => c.pauta[q]), c.errores]))) p.push('la pauta y los errores no deben pedir a qué unidad va el paciente');
  if (c.resultados.length > 11) p.push('resultados: máximo 11 filas');
  const claves = plano(c.titulo).split(/[^a-z]+/).filter((w) => w.length > 6);
  for (const k of ['gancho', 'consulta']) { const w = claves.find((x) => plano(c[k]).includes(x)); if (w) p.push(`${k} revela el diagnóstico («${w}»)`); }
  if (c.gancho.length > 130) p.push('gancho: máximo 130 letras');
  if (c.evento.valor.length > 20) p.push('evento.valor: máximo 20 letras; el resto va en etiqueta');
  if (c.evento.titulo.length > 42) p.push('evento.titulo: máximo 42 letras');
  if (!c.evento.cuando) p.push('falta evento.cuando');
  if (previos.some((x) => plano(x.nombre || '') === plano(c.paciente.nombre))) p.push(`el nombre ${c.paciente.nombre} ya se usó hace poco; cámbialo`);
  const texto = JSON.stringify(c);
  if (/https?:|www\./i.test(texto.replace(/"fuentes":.*?\]/, ''))) p.push('no incluyas enlaces');
  if (/—|\bvos\b/.test(texto)) p.push('no uses rayas largas ni voseo');
  return p;
}
export function problemasGuardia(g) {
  const t = (x) => typeof x === 'string' && x.trim(), p = [];
  for (const k of ['caso', 'pregunta', 'modelo', 'fresco']) if (!t(g?.[k])) p.push(`falta ${k}`);
  if (!Array.isArray(g?.pauta) || g.pauta.length < 3 || g.pauta.length > 5 || !g.pauta.every(t)) p.push('pauta: 3 a 5 criterios de texto');
  if (t(g?.fresco) && g.fresco.length > 90) p.push('fresco: máximo 90 letras');
  if (t(g?.caso) && g.caso.length > 330) p.push('caso: máximo 330 letras');
  if (!t(g?.fuente?.t)) p.push('falta fuente.t');
  return p;
}
