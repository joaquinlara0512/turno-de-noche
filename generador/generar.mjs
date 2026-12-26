// Mantiene una reserva de casos futuros. Cada uno se escribe, se valida, se revisa por separado y recién ahí se guarda.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sumaDias } from '../docs/motor.js';
import { proximoTema } from './temas.mjs';
import { ajustarPuntos, problemas, problemasGuardia, sinDestino } from './revision.mjs';
import { hayClave, pedirJSON } from './gemini.mjs';
const RESERVA = 14, POR_CORRIDA = 4, GUARDIAS = 60;
const CARPETA = process.env.CASOS_DIR || fileURLToPath(new URL('../docs/casos/', import.meta.url));
const lee = (f) => JSON.parse(readFileSync(`${CARPETA}/${f}`, 'utf8')), escribe = (f, x) => writeFileSync(`${CARPETA}/${f}`, JSON.stringify(x, null, 1) + '\n');
export const hoyChile = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(d);

const AUTOR = `Escribes casos clínicos ficticios para un examen oral de Medicina Interna en Chile, dirigido a estudiantes que entran al internado. Eres un internista docente, preciso y actualizado.
Reglas clínicas: sigue guías vigentes (chilenas del Minsal cuando existan, y las internacionales de referencia). Dosis, metas y tiempos exactos. Si una conducta depende de un dato, entrega ese dato. Todos los números deben ser coherentes entre sí: gases, anión gap, función renal, signos vitales y evolución. Si no estás seguro de una cifra, no la incluyas.
Reglas de texto: español de Chile, tuteo, frases cortas y completas. Sin rayas largas, sin enlaces. Coma decimal. Di shock, no choque; desgarro, no esputo. Antecedentes no debe nombrar la enfermedad que se busca. El paciente es inventado; no copies casos publicados. No uses opciones múltiples.
Responde solo JSON.`;
const FORMATO = `Mismas claves que el ejemplo, con estas exigencias:
- titulo: el diagnóstico. gancho: lo que dice el doctor para presentar al paciente, irónico y breve, máximo 130 letras, SIN revelar el diagnóstico. Tampoco lo reveles en consulta, antecedentes ni examen.
- vitales: exactamente PA, FC, FR, SatO₂, T° y HGT, como [nombre, valor, 1 si está alterado o 0].
- resultados: 7 a 10 filas [nombre corto, valor breve, 1 o 0], incluido el examen que confirma. Si hay gases: pH, pCO₂, pO₂ y HCO₃ coherentes.
- diferenciales: 4 o 5, el diagnóstico correcto primero, cada uno con lo que va a favor (pro) y en contra (contra).
- pauta: 3 a 6 criterios cortos y comprobables por pregunta, [texto, puntos]. Suman: q1 20, q2 15, q3 10, q4 10, q6 20, q7 10 (no existe q5). Contiene SOLO lo que se evalúa en el examen oral de internado, pregunta por pregunta:
  q1 diagnósticos sindromáticos y diferenciales: síndromes; primera sospecha; "Al menos otros dos diferenciales, como..."; "Fundamenta con la historia y el examen físico".
  q2 plan de estudio: 2 o 3 criterios con los exámenes agrupados; "Justifica para qué pide cada examen"; "Manejo inicial: ..." con 1 o 2 medidas mientras llegan.
  q3 qué concluye de los resultados: solo las alteraciones importantes.
  q4 diagnósticos definitivos: la lista de diagnósticos, sin explicaciones ni conducta.
  q6 indicaciones: fármacos con dosis; oxígeno con meta solo si está hipoxémico; procedimiento o interconsulta; fármacos que suspende; control de exámenes si es clave. Reposo y régimen NO dan puntos y no aparecen en la pauta. "Monitorización continua" va solo si el paciente está grave o inestable, como último criterio y con 2 puntos.
  q7 lo que pregunta el evento: qué pasó y la conducta.
  No pongas criterios de educación, prevención, plan de alta, mnemotecnias, nombres de estudios ni detalles de especialista. No pidas en ninguna parte a qué unidad va el paciente, tampoco en errores. Todo criterio debe poder responderse con la ficha y estar en la respuesta modelo.
- modelo: respuesta ideal de cada pregunta, breve. pistas: una por pregunta, sin dar la respuesta. La pauta, el modelo y las pistas usan las claves q1, q2, q3, q4, q6 y q7.
- evento: una complicación o decisión posterior plausible. cuando (cuánto tiempo después), titulo (qué le pasa al paciente, máximo 6 palabras), etiqueta (qué se midió), valor (máximo 20 letras) y pregunta.
- errores.reprueba: 1 error que inequívocamente pone en riesgo la vida; lo discutible va en mitad. errores.mitad: 1 o 2 [pregunta, texto]. errores.extra: 3 puntos extra de los que premia ese examen: score, GES, mecanismo, indicaciones o contraindicaciones, casos especiales.
- frase: una regla memorable. fresco: exactamente 3 datos útiles para el internado, máximo 85 letras cada uno. repasos: 3 preguntas orales {p, r} sobre el tema.
- fuentes: 2 guías reales y vigentes, solo {t: nombre y año}.`;
const REVISOR = `Eres un internista senior que revisa casos de examen antes de publicarlos. Buscas errores que perjudiquen a quien estudia. Sé estricto con lo clínico y no reclames por estilo. Responde solo JSON.`;
const revisar = (x) => pedirJSON(REVISOR, `Revisa este material para el internado en Chile. Verifica una por una: dosis, vía y frecuencia ajustadas al peso y la función renal; metas y tiempos; contraindicaciones; coherencia entre historia, examen, resultados y diagnóstico; cálculos (gases, anión gap, scores, dosis totales); que todo criterio de la pauta esté en la respuesta modelo; que la pauta tenga solo lo que se evalúa en un examen oral de internado (síndromes y diferenciales fundamentados, exámenes justificados, interpretación, diagnósticos, indicaciones, conducta ante el evento), sin educación, alta ni detalles de especialista; que lo marcado como error que reprueba de verdad lo sea; y que las guías citadas existan; fármacos que no se pueden juntar o que exigen una pausa entre ellos; velocidad segura de corrección del sodio.\n\n${JSON.stringify(x)}\n\nResponde {"problemas": [{"grave": true o false, "que": "qué está mal y cómo debe quedar"}]}. Lista vacía si está correcto. "grave" es todo error que enseñaría una conducta equivocada o una cifra falsa.`);

/* Escribe, corrige lo que falle y exige que la última revisión quede sin errores graves. */
export async function crear(pedido, arregla, valida, pedir = pedirJSON, revisa = revisar) {
  let x = await pedir(AUTOR, pedido);
  for (let i = 0; i < 4 && x; i++) {
    let p;
    try { x = arregla(x); p = valida(x); } catch (e) { p = [`el JSON no sigue el formato: ${e.message}`]; }
    if (!p.length) {
      const r = await revisa(x);
      if (!r || !Array.isArray(r.problemas)) return null;
      if (!r.problemas.some((y) => y?.grave)) return x;
      p = r.problemas.map((y) => String(y?.que || '')).filter(Boolean);
    }
    console.log(`  Por corregir: ${p.join(' | ').slice(0, 500)}`);
    if (i < 3) x = await pedir(AUTOR, `Corrige este material y devuelve el JSON completo, con las mismas claves.\n\nPROBLEMAS:\n- ${p.join('\n- ')}\n\nMATERIAL:\n${JSON.stringify(x)}\n\n${pedido}`);
  }
  return null;
}
async function nuevoCaso(t, previos) {
  const ejemplo = sinDestino(lee('hda-001.json')), mismos = previos.filter((c) => c.tema === t.tema);
  delete ejemplo.origen; delete ejemplo.imagen; delete ejemplo.id; delete ejemplo.antes; ejemplo.fuentes = ejemplo.fuentes.map(({ t }) => ({ t }));
  const pedido = `Escribe un caso nuevo de ${t.area}: ${t.nombre}. Debe ejercitar: ${t.foco}.
${mismos.length ? `Ya existen estos casos del mismo tema; cambia edad, contexto, gatillante y evento: ${JSON.stringify(mismos.map((c) => [c.gancho, c.evento]))}.` : ''}
Nombres ya usados, elige otro: ${previos.slice(-25).map((c) => c.nombre).join(', ')}.

${FORMATO}

EJEMPLO de otro tema, solo para el formato y el nivel de detalle:
${JSON.stringify(ejemplo)}`;
  let n = previos.filter((c) => c.tema === t.tema).length + 1, id;
  do id = `${t.tema}-${String(n++).padStart(3, '0')}`; while (existsSync(`${CARPETA}/${id}.json`));
  const fijar = (c) => ajustarPuntos({ ...sinDestino(c), id, area: t.area, tema: t.tema, imagen: 'box', origen: 'ia', fuentes: (Array.isArray(c.fuentes) ? c.fuentes : []).filter((f) => f?.t).map((f) => ({ t: String(f.t) })) });
  return crear(pedido, fijar, (c) => problemas(c, previos.slice(-25)));
}
async function main() {
  const hoy = hoyChile(), indice = lee('indice.json'), guardias = lee('guardia.json');
  const previos = indice.casos.map((x) => { const c = lee(`${x.id}.json`); return { ...x, nombre: c.paciente.nombre, evento: c.evento.titulo }; });
  const futuros = () => indice.casos.filter((c) => c.fecha > hoy).length;
  console.log(`Hoy ${hoy}. Casos en reserva: ${futuros()}.`);
  if (!hayClave()) { console.log('Sin GEMINI_API_KEY: se publica el juego con los casos que ya existen.'); return; }
  const fuera = new Set();
  for (let hechos = 0, intentos = 0; futuros() < RESERVA && hechos < POR_CORRIDA && intentos < POR_CORRIDA + 2; intentos++) {
    const t = proximoTema(previos, fuera);
    if (!t) break;
    console.log(`Escribiendo ${t.area}: ${t.nombre}`);
    const c = await nuevoCaso(t, previos);
    if (!c) { console.log('  Descartado: no pasó la revisión.'); fuera.add(t.tema); continue; }
    const ultima = indice.casos.at(-1)?.fecha, desde = ultima >= hoy ? sumaDias(ultima, 1) : indice.casos.some((x) => x.fecha === hoy) ? sumaDias(hoy, 1) : hoy;
    const fila = { fecha: desde, id: c.id, area: c.area, tema: c.tema, gancho: c.gancho };
    escribe(`${c.id}.json`, c); indice.casos.push(fila); escribe('indice.json', indice); previos.push({ ...fila, nombre: c.paciente.nombre, evento: c.evento.titulo });
    console.log(`  Listo para el ${desde}: ${c.titulo}`); hechos++;
  }
  if (guardias.length < GUARDIAS && futuros() >= RESERVA / 2) {
    const g = await crear(`Escribe una pregunta rápida de urgencia para el internado, de cinco minutos: un paciente, una decisión crítica. Situaciones ya usadas, elige otra: ${guardias.map((x) => x.caso.slice(0, 90)).join(' | ')}.
Claves: caso (máximo 330 letras, con los datos necesarios y sin nombrar el diagnóstico), pregunta (la hace el doctor, breve), pauta (3 a 5 criterios de texto, con dosis), modelo (respuesta ideal breve), fresco (máximo 85 letras), fuente ({t: guía real y vigente, nombre y año}).
EJEMPLO de formato: ${JSON.stringify({ ...guardias[1], id: undefined, fuente: { t: guardias[1].fuente.t } })}`, (x) => ({ ...x, id: `g-${hoy}`, fuente: { t: String(x.fuente?.t || '') } }), problemasGuardia);
    if (g && !guardias.some((x) => x.id === g.id)) { guardias.push(g); escribe('guardia.json', guardias); console.log('Nuevo caso de guardia listo.'); }
  }
  console.log(`Reserva final: ${futuros()}.`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
