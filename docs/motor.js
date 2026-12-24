// Reglas del juego: notas, fechas, repasos y progreso. Sin pantalla, para poder probarlas.
export const PREGUNTAS = [
  ['q1', 'Síndromes y diferenciales', 20],
  ['q2', 'Plan de estudio', 15],
  ['q3', 'Interpretación de resultados', 10],
  ['q4', 'Diagnósticos definitivos', 10],
  ['q5', 'Destino', 5],
  ['q6', 'Indicaciones', 15],
  ['q7', 'Pregunta final', 10],
];
export const MAX_DESEMPENO = 15;
export const COMPETENCIAS = [
  ['Intuición', 'Síndromes y diferenciales', ['q1']],
  ['Estrategia', 'Plan de estudio', ['q2']],
  ['Análisis', 'Interpretación y diagnóstico', ['q3', 'q4']],
  ['Temple', 'Destino, indicaciones y final', ['q5', 'q6', 'q7']],
  ['Oratoria', 'Desempeño', ['des']],
];
export const AREAS = ['Cardiología', 'Respiratorio', 'Gastroenterología', 'Endocrinología', 'Diabetes y nutrición', 'Neurología', 'Nefrología', 'Hemato-oncología', 'Infecciosas', 'Reumatología', 'Geriatría'];
export const RANGOS = [
  ['Estudiante de quinto', 0, 0],
  ['Precandidatura al internado', 500, 2],
  ['Internado', 1600, 4],
  ['Internado avanzado', 3600, 6],
  ['Comisión', 7000, 9],
];
export const INTERVALOS = [3, 10, 30];
const COSTO_PISTA = 2, PUNTO_EXTRA = 2;

export function iso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function sumaDias(fecha, n) {
  const [a, m, d] = fecha.split('-').map(Number);
  return iso(new Date(a, m - 1, d + n, 12));
}
export function lunes(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  const x = new Date(a, m - 1, d, 12);
  return sumaDias(fecha, -((x.getDay() + 6) % 7));
}
export const nota = (p) => {
  const n = p >= 60 ? 4 + ((p - 60) / 40) * 3 : 1 + (p / 60) * 3;
  return Math.round(n * 10) / 10;
};
export const notaTxt = (n) => n.toFixed(1).replace('.', ',');

/* ev = { cumple: {q1:[0|0.5|1,...]}, desempeno, reprueba:[i], mitad:[i], extra:[i] } */
export function puntuar(caso, ev, pistas = 0) {
  const pts = {};
  for (const [q, , max] of PREGUNTAS) {
    const c = caso.pauta[q], v = ev.cumple?.[q] || [];
    let s = 0;
    c.forEach(([, p], i) => { s += p * Math.max(0, Math.min(1, Number(v[i]) || 0)); });
    pts[q] = Math.min(max, s);
  }
  const mitad = (ev.mitad || []).filter((i) => caso.errores.mitad[i]);
  for (const q of new Set(mitad.map((i) => caso.errores.mitad[i][0]))) pts[q] = pts[q] / 2;
  pts.des = Math.max(0, Math.min(MAX_DESEMPENO, Number(ev.desempeno) || 0));
  for (const k in pts) pts[k] = Math.round(pts[k] * 10) / 10;
  const reprueba = (ev.reprueba || []).filter((i) => caso.errores.reprueba[i]);
  const extra = (ev.extra || []).filter((i) => caso.errores.extra[i]);
  let total = Object.values(pts).reduce((a, b) => a + b, 0) + extra.length * PUNTO_EXTRA - pistas * COSTO_PISTA;
  total = Math.round(Math.max(0, Math.min(100, total)));
  let n = nota(total);
  if (reprueba.length) n = Math.min(n, 3.9);
  return { pts, total, nota: n, reprueba, mitad, extra };
}
export function competencias(pts) {
  const max = Object.fromEntries(PREGUNTAS.map(([q, , m]) => [q, m])); max.des = MAX_DESEMPENO;
  return COMPETENCIAS.map(([n, d, qs]) => {
    const p = qs.reduce((a, q) => a + (pts[q] || 0), 0), m = qs.reduce((a, q) => a + max[q], 0);
    return { n, d, p: Math.round(p), m, r: p / m };
  });
}

export const vacio = () => ({ v: 1, xp: 0, respeto: 40, jugados: {}, dias: {}, libreta: {}, guardias: {}, racimo: 0, logros: {}, partida: null,
  aj: { doctor: 'Dr. Casas', retrato: '', sarcasmo: 'exigente', modo: 'voz', clave: '' } });

export function dominio(e) {
  const m = Object.fromEntries(AREAS.map((a) => [a, [0, 0, 0, 0, 0]]));
  const por = {};
  for (const j of Object.values(e.jugados).sort((a, b) => a.fecha.localeCompare(b.fecha))) (por[j.area] ||= []).push(j);
  for (const a in por) {
    if (!m[a]) continue;
    const ult = por[a].slice(-3).map((j) => competencias(j.pts));
    m[a] = [0, 1, 2, 3, 4].map((i) => (ult.reduce((s, c) => s + c[i].r, 0) / ult.length >= 0.7 ? 2 : 1));
  }
  return m;
}
export function rango(e) {
  const ok = Object.values(dominio(e)).filter((f) => f.filter((x) => x === 2).length >= 3).length;
  let i = 0;
  RANGOS.forEach((r, k) => { if (e.xp >= r[1] && ok >= r[2]) i = Math.max(i, k); });
  i = Math.max(i, e.rango || 0);
  const s = RANGOS[i + 1];
  return { i, nombre: RANGOS[i][0], sig: s?.[0], avance: s ? Math.min(1, e.xp / s[1]) : 1, faltaXp: s ? Math.max(0, s[1] - e.xp) : 0, faltaAreas: s ? Math.max(0, s[2] - ok) : 0 };
}
export function semana(e, hoy) {
  const l = lunes(hoy); let n = 0;
  for (let i = 0; i < 7; i++) if (e.dias[sumaDias(l, i)]) n++;
  return n;
}
export const pendientes = (e, hoy) => Object.values(e.libreta).filter((f) => f.nivel < 3 && f.vence <= hoy);

export function cerrarCaso(e, caso, r, ev, hoy) {
  const antes = e.jugados[caso.id];
  e.jugados[caso.id] = { fecha: hoy, area: caso.area, tema: caso.tema, titulo: caso.titulo, pts: r.pts, total: r.total, nota: r.nota, criticos: r.reprueba.length };
  if (!antes) { e.xp += r.total + 20; e.respeto = Math.max(0, Math.min(100, e.respeto + (r.nota >= 6 ? 6 : r.nota >= 5 ? 4 : r.nota >= 4 ? 2 : -2))); }
  e.dias[hoy] = 1;
  const f = e.libreta[caso.tema];
  e.libreta[caso.tema] = { tema: caso.tema, titulo: caso.titulo, area: caso.area, frase: caso.frase, fresco: caso.fresco, repasos: caso.repasos, falla: (ev.corregir?.[0]?.t || f?.falla || ''), nivel: 0, vence: sumaDias(hoy, INTERVALOS[0]) };
  e.rango = rango(e).i;
  return premiar(e, hoy);
}
export function cerrarRepaso(e, tema, sabia, hoy) {
  const f = e.libreta[tema];
  if (sabia) { f.nivel += 1; e.xp += 10; if (f.nivel < 3) f.vence = sumaDias(hoy, INTERVALOS[f.nivel]); if (f.antesFallo) e.revancha = (e.revancha || 0) + 1; f.antesFallo = false; }
  else { f.nivel = 0; f.vence = sumaDias(hoy, INTERVALOS[0]); f.antesFallo = true; }
  e.rango = rango(e).i;
  return premiar(e, hoy);
}
export function cerrarGuardia(e, g, puntos, hoy) {
  e.guardias[g.id] = { fecha: hoy, puntos }; e.dias[hoy] = 1; e.xp += Math.round(puntos / 4) + 5;
  e.rango = rango(e).i;
  return premiar(e, hoy);
}
const J = (e) => Object.values(e.jugados);
export const LOGROS = [
  ['primero', 'Primer turno', 'Termina tu primer caso', (e) => J(e).length >= 1],
  ['urgente', 'Primero lo urgente', '10 casos sin errores que reprueban', (e) => J(e).filter((j) => !j.criticos).length >= 10],
  ['siete', 'Casi un abrazo', 'Saca un 6,5 o más', (e) => J(e).some((j) => j.nota >= 6.5)],
  ['semana', 'Semana completa', 'Cumple 5 días en una semana', (e, h) => semana(e, h) >= 5],
  ['revancha', 'Revancha', 'Acierta un repaso que antes fallaste', (e) => (e.revancha || 0) >= 1],
  ['dominada', 'Bien fresco', 'Domina 5 temas de tu libreta', (e) => Object.values(e.libreta).filter((f) => f.nivel >= 3).length >= 5],
  ['pisos', 'Toda la Posta', 'Atiende al menos un caso de cada área', (e) => new Set(J(e).map((j) => j.area)).size >= 11],
  ['respeto', 'Te guarda el café', 'Llega a 80 de respeto', (e) => e.respeto >= 80],
];
function premiar(e, hoy) {
  const nuevos = LOGROS.filter(([id, , , f]) => !e.logros[id] && f(e, hoy));
  nuevos.forEach(([id]) => { e.logros[id] = hoy; });
  return nuevos.map(([, n]) => n);
}

/* Qué caso toca: el de hoy, y los anteriores que quedaron sin jugar. */
export function agenda(indice, e, hoy) {
  const abiertos = indice.casos.filter((c) => c.fecha <= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const deHoy = abiertos.find((c) => c.fecha === hoy);
  return { hoy: deHoy, hecho: !!(deHoy && e.jugados[deHoy.id]), atrasados: abiertos.filter((c) => c.fecha < hoy && !e.jugados[c.id]) };
}

/* Revisión de estructura de un caso: devuelve la lista de problemas. */
export function revisarCaso(c) {
  const p = [], t = (x) => typeof x === 'string' && x.trim().length > 0;
  for (const k of ['id', 'area', 'tema', 'titulo', 'gancho', 'consulta', 'antecedentes', 'examen', 'frase', 'estado']) if (!t(c[k])) p.push(`falta ${k}`);
  if (!AREAS.includes(c.area)) p.push(`área desconocida: ${c.area}`);
  if (!c.paciente || !t(c.paciente.nombre) || !(c.paciente.edad > 14) || !(c.paciente.peso > 30)) p.push('paciente incompleto');
  if (!Array.isArray(c.vitales) || c.vitales.length !== 6) p.push('vitales: deben ser 6');
  if (!Array.isArray(c.resultados) || c.resultados.length < 4) p.push('resultados: mínimo 4');
  if (!Array.isArray(c.diferenciales) || c.diferenciales.length < 3 || c.diferenciales.some((d) => !t(d.n) || !t(d.pro) || !t(d.contra))) p.push('diferenciales: mínimo 3 con pro y contra');
  for (const [q, , max] of PREGUNTAS) {
    const l = c.pauta?.[q];
    if (!Array.isArray(l) || !l.length || l.some((x) => !Array.isArray(x) || !t(x[0]) || !(x[1] > 0))) { p.push(`pauta ${q} incompleta`); continue; }
    const s = l.reduce((a, x) => a + x[1], 0);
    if (Math.abs(s - max) > 0.01) p.push(`pauta ${q} suma ${s}, debe sumar ${max}`);
    if (!t(c.modelo?.[q])) p.push(`falta respuesta modelo ${q}`);
    if (!t(c.pistas?.[q])) p.push(`falta pista ${q}`);
  }
  if (!c.evento || !t(c.evento.titulo) || !t(c.evento.etiqueta) || !t(c.evento.valor) || !t(c.evento.pregunta)) p.push('evento incompleto');
  if (!['Sala', 'UTI', 'UCI'].includes(c.unidad?.[0])) p.push('unidad inválida');
  for (const k of ['reprueba', 'mitad', 'extra']) if (!Array.isArray(c.errores?.[k]) || !c.errores[k].length) p.push(`errores.${k} vacío`);
  if ((c.errores?.mitad || []).some((m) => !Array.isArray(m) || !/^q[1-7]$/.test(m[0]) || !t(m[1]))) p.push('errores.mitad: formato [pregunta, texto]');
  if (!Array.isArray(c.fresco) || c.fresco.length !== 3 || c.fresco.some((x) => !t(x) || x.length > 90)) p.push('fresco: 3 frases de hasta 90 letras');
  if (!Array.isArray(c.repasos) || c.repasos.length !== 3 || c.repasos.some((x) => !t(x.p) || !t(x.r))) p.push('repasos: deben ser 3');
  if (!Array.isArray(c.fuentes) || !c.fuentes.length) p.push('faltan fuentes');
  return p;
}
