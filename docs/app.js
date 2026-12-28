import * as M from './motor.js';
import * as G from './gemini.js';

/* ---------- utilidades ---------- */
const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const crudo = (s) => ({ crudo: s });
const h = (t, ...v) => crudo(t.reduce((a, s, i) => { const x = v[i - 1] === false && t[i - 1].endsWith('="') ? 'false' : v[i - 1]; return a + (Array.isArray(x) ? x.map(uno).join('') : uno(x)) + s; }));
const uno = (x) => (x === false || x == null ? '' : x.crudo !== undefined ? x.crudo : esc(x));
const ico = (p, s = 24) => crudo(`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${p}</svg>`);
const I = {
  mic: ico('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), lapiz: ico('<path d="M4 20l1-5L16 4l4 4L9 19z"/>', 22),
  luz: ico('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500V15h8v-1.500A6 6 0 0 0 12 3z"/>', 22), mas: ico('<path d="M12 5v14M5 12h14"/>'), x: ico('<path d="M6 6l12 12M18 6L6 18"/>', 20), ok: ico('<path d="M5 13l4 4L19 7"/>', 16),
  main: ico('<path d="M4 21V5h16v16M12 8v6M9 11h6M10 21v-4h4v4"/>'), libreta: ico('<path d="M6 3h13v18H6zM3 7h5M3 12h5M3 17h5M11 8h5M11 12h5"/>'), progreso: ico('<path d="M4 21V13h4v8M10 21V8h4v13M16 21V3h4v18"/>'), ajustes: ico('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  estrella: ico('<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>', 18),
};
const LLAVE = 'turno-de-noche';
let E = cargar(), indice = { casos: [] }, guardias = [], caso = null, vista = 'main', ui = {}, listo = false;
function cargar() {
  try { const g = JSON.parse(localStorage.getItem(LLAVE) || 'null'), v = M.vacio(); return g ? { ...v, ...g, aj: { ...v.aj, ...g.aj } } : v; } catch { return M.vacio(); }
}
function guardar() { try { localStorage.setItem(LLAVE, JSON.stringify(E)); } catch { aviso('No se pudo guardar en el teléfono'); } }
const hoy = () => M.iso();
const P = () => E.partida;
const conDoctor = () => !!E.aj.clave && navigator.onLine !== false && !(P()?.solo);
const mini = (k) => E.aj.retrato || `img/${k}.jpg`;
const Cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
let tAviso;
function aviso(t) { document.querySelector('.aviso')?.remove(); const d = document.createElement('div'); d.className = 'aviso'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); clearTimeout(tAviso); tAviso = setTimeout(() => d.remove(), 3200); }
async function traer(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); }

/* ---------- frases del doctor sin conexión ---------- */
const FR = {
  escucho: { amable: ['Te escucho, con calma.'], exigente: ['Te escucho. Aunque no prometo disfrutarlo.', 'Adelante. Sorpréndeme.'], 'sin filtro': ['Habla. El paciente envejece.', 'Te escucho. Contra mi voluntad.'] },
  sigue: { amable: ['Bien, sigamos.', 'Anotado. Vamos a lo siguiente.'], exigente: ['Anotado. Sigamos antes de que me arrepienta.', 'Mmm. Sigamos.'], 'sin filtro': ['Fascinante. Sigamos, que el paciente no se cura con discursos.', 'Lo anoto. No como cumplido.'] },
  insiste: { amable: ['Vas bien, pero necesito al menos tres. ¿Qué más podría ser?'], exigente: ['Uno solo es una corazonada. ¿Qué más podría matarlo hoy?', 'Pocos. Necesito tres diferenciales, como mínimo.'], 'sin filtro': ['¿Eso es todo? Mi abuela da más diferenciales. Tres, mínimo.'] },
  motivo: { amable: ['Me falta el motivo de algún examen. ¿Lo completas?'], exigente: ['Hay un examen sin motivo. No estamos de compras.'], 'sin filtro': ['Un examen sin motivo es un capricho con código de barras. Complétalo.'] },
  vacio: { amable: ['La hoja está en blanco. Escribe algo antes de firmar.'], exigente: ['La hoja está en blanco. Si no lo escribes, no existe.'], 'sin filtro': ['Bonita hoja. Lástima lo vacía.'] },
  final: { amable: ['Buen trabajo por hoy. Descansa.'], exigente: ['He visto peores. Hoy, incluso.'], 'sin filtro': ['El paciente sobrevivió. A pesar de los dos.'] },
};
const frase = (k) => { const l = FR[k][E.aj.sarcasmo] || FR[k].exigente; return l[(P()?.seg || 0) % l.length]; };

/* ---------- piezas ---------- */
const globo = (t, sube) => h`<div class="globo ${sube ? 'sube' : ''}" aria-live="polite"><span class="quien">${E.aj.doctor}</span>${t}</div>`;
const avatar = (k, t) => h`<div class="av"><img src="${mini(k)}" alt=""><p>${t}</p></div>`;
const TAB = [['main', 'Hospital'], ['libreta', 'Libreta'], ['progreso', 'Progreso'], ['ajustes', 'Ajustes']];
const tabs = () => { const n = M.pendientes(E, hoy()).length; return h`<nav class="tab" aria-label="Secciones">${TAB.map(([k, t]) => h`<button data-a="ir" data-v="${k}" ${crudo(vista === k ? 'aria-current="page"' : '')}>${I[k]}<span>${t}</span>${k === 'libreta' && n ? h`<span class="n" aria-label="${n} repasos">${n}</span>` : ''}</button>`)}</nav>`; };
const LIM = 25 * 60, FIN = LIM + 2 * 60;
const relojTxt = (s) => { const r = Math.max(0, LIM - s); return `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`; };
function cab(i, n, t) {
  return h`<header class="cab"><div class="l1"><button class="ic" data-a="salir" aria-label="Salir del turno">${I.x}</button><span>HUAP · Box 4</span><span id="reloj" role="timer" class="${P().seg >= LIM ? 'tarde' : ''}">${relojTxt(P().seg)}</span></div>
<ol class="pasos">${['Ingreso', 'Sala', 'Pizarra', 'Enfermería'].map((x, k) => h`<li class="${k === i ? 'on' : k < i ? 'ya' : ''}">${x}</li>`)}</ol>${n ? h`<p class="preg"><strong>Pregunta ${n} de ${Q.length}</strong> · ${t}</p>` : ''}</header>`;
}
const banda = (t, k = 'piz') => h`<div class="banda ${k}"><img src="img/${k}.jpg" alt="" width="1170" height="441"><p aria-live="polite"><span class="quien">${E.aj.doctor}</span>${t}</p></div>`;
/* Si la frase no cabe en el dibujo, baja a un globo donde se lee completa. */
const acomoda = () => $app.querySelectorAll('.banda').forEach((b) => { b.classList.remove('largo'); const t = b.querySelector('p'), alto = b.querySelector('img').clientHeight; if (alto && t.offsetHeight > alto * 0.8) b.classList.add('largo'); });
const campo = (id, ph, val, et) => h`<label class="ap" style="gap:6px"><span class="oro" style="font-weight:700;font-size:15px">${et}</span><textarea class="campo" id="${id}" data-c="${id}" placeholder="${ph}" autocapitalize="sentences">${val}</textarea></label>`;
const dictar = () => (E.aj.modo === 'voz' ? 'Toca el micrófono del teclado para dictar' : 'Escribe tu respuesta');
const pistaBtn = (q) => (P().pistasVistas[q] ? '' : P().pistas >= 3 ? '' : h`<button class="sec" data-a="pista" data-q="${q}">${I.luz}Pista (${3 - P().pistas})</button>`);
const pistaVer = (q) => (P().pistasVistas[q] ? h`<p class="nota"><strong>El residente te susurra:</strong> ${caso.pistas[q]}</p>` : '');
const pensando = () => h`<p class="nota" role="status"><span class="puntos">${E.aj.doctor} te mira en silencio</span></p>`;

/* ---------- pantallas fuera del turno ---------- */
const V = {};
V.main = () => {
  const a = M.agenda(indice, E, hoy()), p = P(), r = M.rango(E), s = M.semana(E, hoy()), rep = M.pendientes(E, hoy()).length;
  let dice, boton;
  if (p && ui.cancela) { dice = '¿Cancelas el turno?'; boton = h`<p class="nota">Se borra lo que respondiste. No cuenta para tu nota ni tu progreso, y puedes tomar el turno de nuevo cuando quieras.</p><div class="dos"><button class="sec" data-a="ir" data-v="main">No, volver</button><button class="btn" data-a="cancelar" data-ok="1">Sí, cancelar</button></div>`; }
  else if (p) { dice = 'Dejaste a alguien esperando. Muy tuyo.'; boton = h`<button class="btn" data-a="seguir">Seguir el turno</button><button class="sec" data-a="cancelar">Cancelar turno</button>`; }
  else if (a.hoy && !a.hecho) { dice = a.hoy.gancho; boton = h`<button class="btn" data-a="empezar" data-id="${a.hoy.id}">Tomar el turno · ${LIM / 60} min</button>`; }
  else if (a.hecho) { dice = rep ? 'Turno cerrado. Pero tu libreta tiene algo pendiente.' : 'Turno cerrado. Ándate a dormir, mañana hay otro.'; boton = rep ? h`<button class="btn" data-a="ir" data-v="libreta">Repasar la libreta</button>` : h`<button class="btn" data-a="ver" data-id="${a.hoy.id}">Ver mi evaluación</button>`; }
  else { dice = listo ? 'Hoy no llegó nadie nuevo. Milagro. Aprovecha de ponerte al día.' : 'Dame un segundo.'; boton = a.atrasados.length ? h`<button class="btn" data-a="empezar" data-id="${a.atrasados.at(-1).id}">Atender un caso pendiente</button>` : h`<button class="btn" data-a="guardia">Modo guardia · 5 min</button>`; }
  const otro = !p && a.atrasados.length && a.hoy ? h`<button class="lnk" data-a="empezar" data-id="${a.atrasados.at(-1).id}">Tienes ${a.atrasados.length === 1 ? 'un caso anterior' : `${a.atrasados.length} casos anteriores`} sin jugar</button>` : '';
  return h`<div class="hero"><img src="img/hero.jpg" alt="Entrada de Urgencia del HUAP, ex Posta Central, de noche" width="1170" height="1614"><div class="t"><h1>Turno de noche</h1><p>HUAP, ex Posta Central</p></div></div>
<div class="panel">${avatar('mapr', dice)}${boton}${p ? '' : h`<button class="sec" data-a="guardia">¿Poco tiempo? Modo guardia, 5 min</button>`}${otro}
<div class="empuja" style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div style="display:flex;flex-direction:column;gap:6px;min-width:0"><strong>${r.nombre}</strong><span class="prog" style="width:160px"><i style="width:${Math.round(r.avance * 100)}%"></i></span></div><div style="text-align:right"><div role="img" aria-label="${Math.min(s, 5)} de 5 turnos esta semana" style="display:flex;gap:4px;justify-content:flex-end">${[0, 1, 2, 3, 4].map((i) => h`<span class="pt ${i < s ? 'si' : ''}"></span>`)}</div><span style="font-size:14px">${Math.min(s, 5)} de 5 esta semana</span></div></div></div>${tabs()}`;
};
V.libreta = () => {
  const l = Object.values(E.libreta).sort((a, b) => (a.nivel >= 3) - (b.nivel >= 3) || a.vence.localeCompare(b.vence)), f = E.libreta[ui.tema] || l[0];
  const cuando = (x) => { if (x.nivel >= 3) return 'Dominada'; if (x.vence <= hoy()) return 'Vuelve hoy'; const d = Math.round((new Date(x.vence + 'T12:00') - new Date(hoy() + 'T12:00')) / 864e5); return d === 1 ? 'Vuelve mañana' : `Vuelve en ${d} días`; };
  if (!f) return h`<div class="pag"><h1 style="font-size:34px">Tu libreta</h1><div class="papel"><h2>Todavía en blanco</h2><p style="margin-top:6px">Cada paciente que atiendas deja aquí una página: tres datos para el internado y lo que te falló. Después vuelven como pregunta, a los 3, 10 y 30 días.</p></div></div>${tabs()}`;
  const turnos = Object.entries(E.jugados).filter(([id, j]) => j.tema === f.tema && E.informes?.[id]).sort((a, b) => b[1].fecha.localeCompare(a[1].fecha));
  return h`<div class="pag"><h1 style="font-size:34px">Tu libreta</h1><section class="papel ap" style="gap:8px;padding:16px 18px" aria-live="polite" ${crudo(turnos.length ? `data-a="ver" data-id="${esc(turnos[0][0])}"` : '')}><p style="font-weight:700;font-size:15px;color:var(--letra)">${f.area}</p><h2 style="font-size:26px">${f.titulo}</h2><p class="b" style="font-size:20px;color:var(--letra)">${f.frase}</p><ul class="v">${f.fresco.map((x) => h`<li>${x}</li>`)}</ul>${f.falla ? h`<p style="border-top:2px solid var(--tinta);padding-top:8px;font-size:15px;font-weight:600">Te falló: ${f.falla.toLowerCase()}</p>` : ''}${turnos.map(([id, j]) => h`<button class="turno" data-a="ver" data-id="${id}"><span><b>Ver mi evaluación</b><small>Turno del ${j.fecha.split('-').reverse().join('-')}</small></span><span class="b">${M.notaTxt(j.nota)}</span></button>`)}</section>
${f.nivel < 3 && f.vence <= hoy() ? h`<button class="btn" data-a="repaso" data-t="${f.tema}">Repasar ahora</button>` : ''}
<div class="fichas">${l.map((x) => h`<button class="ficha ${x === f ? 'on' : ''}" data-a="ficha" data-t="${x.tema}" aria-pressed="${x === f}"><span class="b">${x.titulo}</span><span class="${x.nivel < 3 && x.vence <= hoy() ? 'oro' : ''}">${cuando(x)}</span></button>`)}</div></div>${tabs()}`;
};
V.repaso = () => {
  const f = E.libreta[ui.tema], q = f.repasos[f.nivel] || f.repasos[0];
  return h`<div class="escena"><img src="${ui.ver ? 'img/exa.jpg' : 'img/exi.jpg'}" alt="" width="1170" height="878"></div><div class="cuerpo">${globo(q.p, true)}
${ui.ver ? h`<div class="papel"><h2>Lo que esperaba</h2><p style="margin-top:4px">${q.r}</p></div>${ui.r ? h`<p class="nota"><strong>Dijiste:</strong> ${ui.r}</p>` : ''}<div class="empuja dos"><button class="sec" data-a="repasoFin" data-ok="0">No la sabía</button><button class="btn" data-a="repasoFin" data-ok="1">La sabía</button></div>`
    : h`${campo('r', dictar(), ui.r || '', 'Responde antes de mirar')}<div class="empuja ap"><button class="btn" data-a="repasoVer">Ver la respuesta</button><button class="lnk" data-a="ir" data-v="libreta">Ahora no</button></div>`}</div>`;
};
V.progreso = () => {
  const d = M.dominio(E), r = M.rango(E), N = ['sin jugar', 'por repasar', 'bien'], js = Object.values(E.jugados).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const flojos = []; for (const a in d) d[a].forEach((v, i) => { if (v === 1) flojos.push([a, i]); });
  const f = flojos[flojos.length - 1];
  return h`<div class="pag"><div><h1 style="font-size:30px">Enciende la Posta</h1><p>Cada piso es un área, cada ventana una habilidad.</p></div>
<div class="mapa"><div class="f h"><span style="writing-mode:initial;transform:none"></span>${M.COMPETENCIAS.map(([n]) => h`<span>${n}</span>`)}</div>${M.AREAS.map((a) => h`<div class="f"><span>${a}</span>${d[a].map((v, i) => h`<i class="v${v}" role="img" aria-label="${M.COMPETENCIAS[i][0]}: ${N[v]}"></i>`)}</div>`)}<p class="u">URGENCIA</p></div>
<div class="ley"><span><i class="v2"></i>Bien</span><span><i class="v1"></i>Por repasar</span><span><i></i>Sin jugar</span></div>
${f ? h`<div class="papel"><strong>Te conviene repasar</strong><p>${M.COMPETENCIAS[f[1]][0]} en ${f[0].toLowerCase()}: ${M.COMPETENCIAS[f[1]][1].toLowerCase()}.</p></div>` : ''}
<div><div style="display:flex;justify-content:space-between;align-items:baseline"><h2 style="font-size:22px">${r.nombre}</h2><span>Respeto ${E.respeto} de 100</span></div><span class="prog" style="margin:7px 0"><i style="width:${Math.round(r.avance * 100)}%"></i></span><p style="font-size:15px">${r.sig ? `Siguiente rango: ${r.sig.toLowerCase()}. ${[r.faltaXp ? `Te faltan ${r.faltaXp} puntos` : '', r.faltaAreas ? `${r.faltaXp ? '' : 'Te falta '}dominar ${r.faltaAreas} ${r.faltaAreas === 1 ? 'área' : 'áreas'}` : ''].filter(Boolean).join(' y ')}.` : 'Llegaste al rango más alto.'}</p></div>
${js.length ? h`<div class="papel"><h2>Tus turnos</h2><ul class="lista">${js.slice(0, 12).map((j) => { const id = Object.keys(E.jugados).find((k) => E.jugados[k] === j); return h`<li><span><b>${j.titulo}</b><small>${j.fecha.split('-').reverse().join('-')}</small></span><button class="lnk b" style="color:var(--letra);font-size:22px;min-width:52px" data-a="ver" data-id="${id}" aria-label="Ver evaluación, nota ${M.notaTxt(j.nota)}">${M.notaTxt(j.nota)}</button></li>`; })}</ul></div>` : ''}
<div><h2 style="font-size:22px">Logros</h2>${M.LOGROS.map(([id, n, t]) => h`<div class="logro ${E.logros[id] ? 'si' : ''}"><span class="med">${I.estrella}</span><div><b>${n}</b><span>${t}${E.logros[id] ? '. Conseguido' : ''}</span></div></div>`)}</div></div>${tabs()}`;
};
const EJ = { amable: '«Vas bien. ¿Y si miramos el potasio de nuevo?»', exigente: '«Cada examen con su motivo. No estamos de compras.»', 'sin filtro': '«Fascinante. El paciente se muere y tú me hablas de reposo.»' };
V.ajustes = () => h`<div class="pag" style="gap:20px"><h1 style="font-size:34px">Ajustes</h1>
<div style="display:flex;gap:16px;align-items:center"><img src="${mini('mexa')}" alt="Retrato del doctor" style="width:116px;height:116px;object-fit:cover;border-radius:16px;box-shadow:0 0 0 3px var(--oro);flex:none"><div class="ap" style="flex:1;min-width:0;gap:10px"><label><span class="et">Nombre del doctor</span><input class="campo" id="doctor" maxlength="22" value="${E.aj.doctor}" data-g="doctor" autocomplete="off"></label><label class="sec" style="cursor:pointer">Cambiar retrato<input type="file" accept="image/*" id="retrato" style="position:absolute;opacity:0;width:1px;height:1px"></label>${E.aj.retrato ? h`<button class="lnk" data-a="sinRetrato">Volver al original</button>` : ''}</div></div>
<fieldset><legend class="et">Sarcasmo</legend><div class="tres">${['amable', 'exigente', 'sin filtro'].map((s) => h`<button class="sec" data-a="aj" data-k="sarcasmo" data-v="${s}" aria-pressed="${E.aj.sarcasmo === s}">${Cap(s)}</button>`)}</div><p class="papel" style="margin-top:13px">${EJ[E.aj.sarcasmo]}</p></fieldset>
<fieldset><legend class="et">Prefiero responder</legend><div class="dos">${[['voz', 'Hablando'], ['texto', 'Escribiendo']].map(([k, t]) => h`<button class="sec" data-a="aj" data-k="modo" data-v="${k}" aria-pressed="${E.aj.modo === k}">${t}</button>`)}</div></fieldset>
<div class="ap" style="gap:9px"><label><span class="et">Clave de Gemini</span><input class="campo" id="clave" type="password" value="${E.aj.clave}" placeholder="Pégala aquí" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="dos"><button class="sec" data-a="clave">${ui.probando ? 'Probando' : 'Guardar y probar'}</button><a class="sec" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Crear una clave</a></div><p style="font-size:15px">${ui.claveMsg || (E.aj.clave ? 'Hay una clave guardada solo en este iPhone. El doctor te responde en vivo.' : 'Se guarda solo en este iPhone. Sin clave igual puedes jugar: comparas tu respuesta con la pauta y te corriges tú.')}</p><p style="font-size:15px">Nunca escribas datos de pacientes reales: en el plan gratuito, Google puede usar lo que envías.</p></div>
<div class="ap" style="gap:9px"><span class="et" style="margin:0">Respaldo</span><p style="font-size:15px">Tu progreso vive solo en este iPhone. Copia el código de vez en cuando y guárdalo en Notas. No incluye tu clave.</p><div class="dos"><button class="sec" data-a="copiar">Copiar respaldo</button><button class="sec" data-a="verRestaurar">Restaurar</button></div>${ui.restaurar ? h`<textarea class="campo" id="codigo" placeholder="Pega aquí tu código" style="min-height:90px">${ui.codigo || ''}</textarea><button class="btn" data-a="restaurar">Restaurar este código</button>` : ''}</div>
<p style="font-size:14px;color:var(--claro)">Juego de estudio con pacientes ficticios, sin relación con el hospital. No reemplaza las guías clínicas ni a tus docentes.</p></div>${tabs()}`;

/* ---------- modo guardia ---------- */
V.guardia = () => {
  const g = guardias.find((x) => x.id === ui.g), R = ui.res;
  if (!g) return h`<div class="pag"><p>No hay casos de guardia disponibles.</p></div>${tabs()}`;
  return h`<div class="escena"><img src="${R ? 'img/apr.jpg' : 'img/urg.jpg'}" alt="" width="1170" height="${R ? 878 : 936}"></div><div class="cuerpo">${globo(R ? frase('final') : g.pregunta, true)}
${R ? h`<div class="papel ap" style="gap:8px"><h2>${R.p} de 100 puntos</h2>${R.com ? h`<p>${R.com}</p>` : ''}<p><strong>Respuesta modelo:</strong> ${g.modelo}</p></div><div class="azul"><h2 style="font-size:20px">Fresco para el internado</h2><p>${g.fresco}</p></div><p style="font-size:14px">Fuente: ${enlace(g.fuente)}</p><button class="btn empuja" data-a="ir" data-v="main">Cerrar guardia</button>`
    : h`<div class="papel"><p>${g.caso}</p></div>${ui.auto ? h`<p class="nota"><strong>Dijiste:</strong> ${ui.r}</p><div class="papel"><h2>Marca lo que sí dijiste</h2>${g.pauta.map((c, i) => h`<button class="crit" data-a="gcrit" data-i="${i}" aria-pressed="${!!ui.ok[i]}"><span class="m">${I.ok}</span><span>${c}</span></button>`)}</div><button class="btn empuja" data-a="gauto">Ver resultado</button>`
      : h`${campo('r', dictar(), ui.r || '', 'Una decisión, rápido')}${ui.espera ? pensando() : ''}<div class="empuja ap"><button class="btn" data-a="genviar" ${crudo(ui.espera ? 'disabled' : '')}>Decidir</button><button class="lnk" data-a="ir" data-v="main">Salir</button></div>`}`}</div>`;
};
const enlace = (f) => (f.u ? h`<a href="${f.u}" target="_blank" rel="noopener">${f.t}</a>` : f.t);

/* ---------- turno ---------- */
const T = [];
T[0] = () => { const c = caso; return h`${cab(0)}<div class="escena" style="border-bottom:4px solid var(--azul)"><img src="img/${c.imagen || 'box'}.jpg" alt="Box 4 de noche, con el cerro San Cristóbal en la ventana" width="1170" height="541"></div><div class="cuerpo"><h1 style="font-size:25px">${c.paciente.nombre}, ${c.paciente.edad} años, ${c.paciente.peso} kg</h1>
<div class="dato"><h2>Consulta</h2><p>${c.consulta}</p></div><div class="dato"><h2>Antecedentes</h2><p>${c.antecedentes}</p></div><dl class="vit">${c.vitales.map(([k, v, m]) => h`<div class="${m ? 'mal' : ''}"><dt>${k}</dt><dd>${v}</dd></div>`)}</dl><div class="dato"><h2>Examen físico</h2><p>${c.examen}</p></div><div class="empuja ap"><button class="btn" data-a="etapa" data-n="1">Pasar a la sala</button><button class="lnk" data-a="cancelar">Cancelar turno</button></div></div>`; };
const fichaBreve = () => h`<details class="papel"><summary>Ver la ficha</summary><p style="margin-top:6px"><strong>${caso.paciente.nombre}, ${caso.paciente.edad} años.</strong> ${caso.consulta} ${caso.antecedentes}</p><p style="margin-top:6px">${caso.vitales.map(([k, v]) => `${k} ${v}`).join(' · ')}</p><p style="margin-top:6px">${caso.examen}</p></details>`;
/* Pregunta abierta: primero lee, después responde, y el doctor reacciona. */
function abierta(q, enunciado, sig, extra = {}) {
  const f = ui.f || 'pregunta', d = ui.dice;
  const cta = E.aj.modo === 'voz' ? h`${I.mic}Responder hablando` : h`${I.lapiz}Responder`;
  if (f === 'pregunta') return { t: enunciado, c: h`${pistaVer(q)}${extra.antes || ''}<div class="empuja ap"><button class="btn" style="min-height:66px" data-a="responder">${cta}</button>${pistaBtn(q)}</div>` };
  if (f === 'responde') return { t: d || frase('escucho'), c: h`${pistaVer(q)}${q === 'q3' ? h`<p class="nota"><strong>Te preguntó:</strong> ${d || enunciado}</p>` : ''}${campo('r', dictar(), ui.r || '', ui.et || 'Tu respuesta')}${ui.espera ? pensando() : ''}<div class="empuja ap"><button class="btn" data-a="enviar" data-q="${q}" ${crudo(ui.espera ? 'disabled' : '')}>Enviar respuesta</button>${ui.espera ? '' : pistaBtn(q)}</div>${extra.antes || ''}` };
  if (f === 'cuenta') return { t: '¿Cuántas enfermedades distintas nombraste como diferenciales?', c: h`<p class="nota"><strong>Dijiste:</strong> ${P().r[q]}</p><div class="empuja tres">${[1, 2, 3].map((n) => h`<button class="sec" data-a="cuenta" data-n="${n}">${n === 3 ? '3 o más' : n}</button>`)}</div>` };
  if (f === 'insiste') return { t: d, c: h`<p class="nota"><strong>Llevas:</strong> ${P().r[q]}</p><div class="empuja ap"><button class="btn" style="min-height:66px" data-a="responder">${E.aj.modo === 'voz' ? I.mic : I.lapiz}${ui.dif ? 'Agregar diferenciales' : 'Responder'}</button>${ui.dif ? h`<button class="lnk" data-a="basta">No se me ocurren más</button>` : pistaBtn(q)}</div>` };
  return { t: d, c: h`${ui.lista?.length ? h`<ol class="papel lista" aria-label="Tus diferenciales">${ui.lista.map((x, i) => h`<li><span><b>${i + 1}. ${x.n}</b>${x.por ? h`<small>${x.por}</small>` : ''}</span></li>`)}</ol>` : h`<p class="nota"><strong>Dijiste:</strong> ${P().r[q]}</p>`}<button class="btn empuja" data-a="etapa" data-n="${sig[0]}">${sig[1]}</button>` };
}
T[1] = () => {
  const a = abierta('q1', '¿Qué síndromes ves? Dame tres diferenciales o más, con lo que va a favor y en contra.', [2, 'Ir a la pizarra'], { antes: fichaBreve() });
  const cara = { pregunta: 'exi', responde: 'esc', cuenta: 'esc', insiste: 'exi', reaccion: 'apr' }[ui.f || 'pregunta'];
  return h`${cab(1, 1, 'Síndromes y diferenciales')}<div class="escena"><img src="img/${cara}.jpg" alt="" width="1170" height="878"><span class="resp">Respeto ${E.respeto}</span></div><div class="cuerpo">${globo(a.t, true)}<div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-weight:600">Diferenciales</span><span class="b oro" style="font-size:18px">${Math.min(P().ndif || 0, 9)} de 3 o más</span></div>${a.c}</div>`;
};
T[2] = () => h`${cab(2, 2, 'Plan de estudio')}${banda(ui.dice || 'Cada examen con su motivo. No estamos de compras.')}<div class="cuerpo">${pistaVer('q2')}<section class="papel"><h1 style="font-size:22px">Pido, y por qué</h1>${P().ex.length ? h`<ul class="lista">${P().ex.map(([t, m], i) => h`<li><span><b>${t}</b>${m ? h`<small>${m}</small>` : h`<small class="falta">Falta el motivo</small>`}</span><button class="ic" data-a="exBorra" data-i="${i}" aria-label="Borrar ${t}">${I.x}</button></li>`)}</ul>` : h`<p style="margin-top:4px">Agrega los exámenes que necesitas. Puedes juntar varios con el mismo motivo.</p>`}</section>
<form data-f="ex" class="ap" style="gap:8px"><textarea class="campo linea" id="ext" data-c="ext" rows="1" placeholder="Examen" aria-label="Examen" enterkeyhint="next">${ui.ext || ''}</textarea><div class="fila"><textarea class="campo linea" id="exm" data-c="exm" rows="1" placeholder="¿Por qué lo pides?" aria-label="Motivo" enterkeyhint="done">${ui.exm || ''}</textarea><button class="mas" aria-label="Agregar examen">${I.mas}</button></div></form>
<label class="ap" style="gap:6px"><span class="b" style="font-size:20px">Mientras llegan, ¿qué haces?</span><textarea class="campo" data-p="mientras" placeholder="Tu manejo inicial, sin esperar resultados" style="min-height:84px">${P().mientras}</textarea></label>
<div class="empuja ap"><button class="btn" data-a="pedir">Pedir exámenes</button>${pistaBtn('q2')}</div>${fichaBreve()}</div>`;
const tabla = () => h`<section class="papel"><h1 style="font-size:23px">Resultados</h1><dl class="res">${caso.resultados.map(([k, v, m]) => h`<div><dt>${k}</dt><dd class="${m ? 'mal' : ''}">${v}</dd></div>`)}</dl></section>`;
T[3] = () => { const a = abierta('q3', 'Ahí está todo. Ahora dime qué significa.', [4, 'Cerrar el diagnóstico']); return h`${cab(2, 3, 'Interpreta los resultados')}${banda(a.t)}<div class="cuerpo">${tabla()}${a.c}</div>`; };
T[4] = () => { const a = abierta('q4', 'Rara vez es una sola cosa. Dímelas en orden.', [5, 'Escribir las indicaciones']); return h`${cab(2, 4, 'Diagnósticos definitivos')}${banda(a.t)}<div class="cuerpo">${a.c}<details class="papel" open><summary>Ver resultados</summary><dl class="res">${caso.resultados.map(([k, v, m]) => h`<div><dt>${k}</dt><dd class="${m ? 'mal' : ''}">${v}</dd></div>`)}</dl></details></div>`; };
/* Los turnos empezados antes guardaban las indicaciones por casilleros. */
const indicado = (p) => p.indica ?? Object.entries(p.ind || {}).filter(([, v]) => v?.trim()).map(([k, v]) => `${k}: ${v}`).join('\n');
T[5] = () => h`${cab(3, 5, 'Indicaciones')}${banda(ui.dice || 'Tu turno. Si no lo escribes, no existe.', 'enf')}<div class="cuerpo">${pistaVer('q6')}
<section class="papel"><h1 style="font-size:22px"><label for="indica">INDICACIONES</label></h1><textarea class="hoja" id="indica" data-p="indica" autocapitalize="sentences">${indicado(P())}</textarea></section>
<div class="empuja ap"><button class="btn" data-a="firmar">Firmar indicaciones</button>${pistaBtn('q6')}</div><details class="papel"><summary>Ver ficha y resultados</summary><p style="margin:6px 0">${caso.antecedentes}</p><dl class="res">${caso.resultados.map(([k, v, m]) => h`<div><dt>${k}</dt><dd class="${m ? 'mal' : ''}">${v}</dd></div>`)}</dl></details></div>`;
T[6] = () => { const v = caso.evento, a = abierta('q7', v.pregunta, [7, 'Terminar el turno']); return h`<div class="cuerpo rojo" style="padding-top:calc(var(--arriba) + 22px)"><p style="font-weight:700;font-size:18px">Pregunta ${Q.length} de ${Q.length} · ${v.cuando}</p><h1 style="font-size:38px;line-height:1.05">${v.titulo}</h1><div style="background:var(--tinta);border-radius:14px;padding:12px 16px"><p style="font-weight:600">${v.etiqueta}</p><p class="b oro" style="font-size:${v.valor.length > 12 ? 30 : 54}px;line-height:1.1">${v.valor}</p></div>${(ui.f || 'pregunta') === 'responde' ? h`<div style="height:20px"></div>` : h`<img src="img/urg.jpg" alt="" width="1170" height="936" style="width:100%;height:auto;aspect-ratio:350/250;object-fit:cover;object-position:50% 25%;border-radius:16px;box-shadow:0 0 0 3px var(--tinta)">`}${globo(a.t, (ui.f || 'pregunta') !== 'responde')}${a.c}</div>`; };
/* cierre */
const Q = M.PREGUNTAS;
function textoResp(q) {
  const p = P() || ui.guardada, r = p.r;
  if (q === 'q2') return [p.ex.map(([t, m]) => `${t}${m ? ` (${m})` : ''}`).join('; '), p.mientras && `Mientras tanto: ${p.mientras}`].filter(Boolean).join('. ');
  if (q === 'q6') return indicado(p).trim();
  return r[q] || '';
}
T[7] = () => {
  if (ui.espera || (!ui.error && !P().auto)) return h`<div class="escena"><img src="img/esc.jpg" alt="" width="1170" height="878"></div><div class="cuerpo">${globo(h`<span class="puntos">Déjame revisar esto</span>`, true)}<p>Comparo tus respuestas con la pauta del caso. Puede tomar hasta un minuto.</p></div>`;
  if (ui.error) return h`<div class="escena"><img src="img/exa.jpg" alt="" width="1170" height="878"></div><div class="cuerpo">${globo(ui.error, true)}<p>Tus respuestas están guardadas.</p><div class="empuja ap"><button class="btn" data-a="corregir">Intentar de nuevo</button><button class="sec" data-a="solo">Corregirme con la pauta</button></div></div>`;
  const k = ui.k || 0;
  if (k < Q.length) {
    const [q, n] = Q[k];
    return h`<header class="cab"><div class="l1"><span>Corrige con la pauta</span><span class="oro">${k + 1} de ${Q.length + 1}</span></div></header><div class="cuerpo"><h1 style="font-size:25px">${n}</h1><p class="nota"><strong>Dijiste:</strong> ${textoResp(q) || 'Nada. Quedó en blanco.'}</p><div class="papel"><h2>Marca lo que sí dijiste</h2>${caso.pauta[q].map(([c, p], i) => h`<button class="crit" data-a="crit" data-q="${q}" data-i="${i}" aria-pressed="${!!P().auto.cumple[q]?.[i]}"><span class="m">${I.ok}</span><span>${c} <small>(${String(p).replace('.', ',')})</small></span></button>`)}</div><details class="papel"><summary>Respuesta modelo</summary><p style="margin-top:4px">${caso.modelo[q]}</p></details><div class="empuja dos">${k ? h`<button class="sec" data-a="autoVe" data-k="${k - 1}">Atrás</button>` : h`<span></span>`}<button class="btn" data-a="autoVe" data-k="${k + 1}">Seguir</button></div></div>`;
  }
  const er = caso.errores, L = (t, l, tipo, f) => h`<div class="papel"><h2>${t}</h2>${l.map((x, i) => h`<button class="crit" data-a="err" data-t="${tipo}" data-i="${i}" aria-pressed="${P().auto[tipo].includes(i)}"><span class="m">${I.ok}</span><span>${f(x)}</span></button>`)}</div>`;
  return h`<header class="cab"><div class="l1"><span>Corrige con la pauta</span><span class="oro">${Q.length + 1} de ${Q.length + 1}</span></div></header><div class="cuerpo">${L('¿Cometiste alguno de estos errores?', [...er.reprueba.map((x) => ['reprueba', x]), ...er.mitad.map((x) => ['mitad', x[1]])], 'errs', (x) => h`${x[1]} <small>(${x[0] === 'reprueba' ? 'reprueba' : 'mitad de la pregunta'})</small>`)}${L('¿Lograste algún punto extra?', er.extra, 'extra', (x) => x)}<fieldset><legend class="et">¿Cómo sonó tu examen?</legend><div class="tres">${[[5, 'Con dudas'], [10, 'Ordenado'], [15, 'Seguro']].map(([v, t]) => h`<button class="sec" data-a="des" data-v="${v}" aria-pressed="${P().auto.desempeno === v}">${t}</button>`)}</div></fieldset><div class="empuja dos"><button class="sec" data-a="autoVe" data-k="6">Atrás</button><button class="btn" data-a="autoFin">Ver mi nota</button></div></div>`;
};
V.devolucion = () => {
  /* Cada evaluación se muestra con la pauta con que se corrigió, aunque el caso haya cambiado después. */
  const c = caso, g = ui.guardada, pauta = g.pauta || c.antes || Object.fromEntries(Q.map(([q]) => [q, c.pauta[q].map((x) => x[0])])), errores = g.errores || c.errores, r = g.r2, ev = g.ev, comp = M.competencias(r.pts);
  return h`<div class="pag"><div style="display:flex;align-items:center;gap:16px"><div class="grande">${M.notaTxt(r.nota)}</div><div><h1 style="font-size:25px">${r.nota >= 4 ? 'Aprobaste el turno' : 'Turno reprobado'}</h1><p>${r.total} de 100 puntos. ${r.reprueba.length ? 'Hubo un error que reprueba.' : r.nota >= 4 ? 'Sin errores que reprueban.' : 'Este tema vuelve en 3 días.'}</p></div></div>
<div class="ap" style="gap:7px">${comp.map((x) => h`<div class="barra"><span>${x.d}</span><i class="${x.r < 0.6 ? 'bajo' : ''}"><i style="width:${Math.round(x.r * 100)}%"></i></i><span>${x.p}/${x.m}</span></div>`)}</div>
${g.logros?.length ? h`<p class="nota"><strong>Logro nuevo:</strong> ${g.logros.join(', ')}</p>` : ''}
${ev.bien ? h`<p class="nota"><strong>Bien:</strong> ${ev.bien}</p>` : ''}
${r.reprueba.length || r.mitad.length ? h`<div class="papel" style="box-shadow:0 0 0 3px var(--rojo)"><h2 style="color:var(--rojo)">Errores que pesan</h2><ul class="v">${r.reprueba.map((i) => h`<li>${errores.reprueba[i]} <strong>Reprueba.</strong></li>`)}${r.mitad.map((i) => h`<li>${errores.mitad[i][1]} <strong>Quita la mitad de la pregunta.</strong></li>`)}</ul></div>` : ''}
${ev.corregir?.length ? h`<section class="papel ap" style="gap:8px"><h2>Lo que hay que corregir</h2>${ev.corregir.map((x) => h`<p><strong>${x.t}.</strong> ${x.x}</p>`)}</section>` : ''}
<section class="azul ap" style="gap:6px"><h2 style="font-size:21px">Fresco para el internado</h2><ul class="v">${c.fresco.map((x) => h`<li>${x}</li>`)}</ul><p class="oro" style="font-size:15px;font-weight:700">${ui.desde ? 'Está en tu libreta.' : 'Quedó en tu libreta. Vuelve en 3 días.'}</p></section>
${avatar(r.nota >= 4 ? 'mapr' : 'mexa', `«${frase('final')}»`)}
<details class="papel"><summary>Ver la respuesta modelo</summary>${Q.map(([q, n]) => h`<h3>${n}</h3>${textoResp(q) ? h`<p style="font-size:15px"><strong>Dijiste:</strong> ${textoResp(q)}</p>` : ''}<p>${c.modelo[q]}</p><ul class="v" style="font-size:15px">${pauta[q].map((t, i) => { const v = ev.cumple[q]?.[i] || 0; return h`<li>${v >= 1 ? 'Logrado' : v > 0 ? 'A medias' : h`<span class="falta">Faltó</span>`}: ${t}</li>`; })}</ul>`)}<h3>Diferenciales</h3><ul class="v">${c.diferenciales.map((d) => h`<li><strong>${d.n}.</strong> A favor: ${d.pro} En contra: ${d.contra}</li>`)}</ul></details>
<p style="font-size:14px">${c.origen === 'ia' ? 'Caso escrito y revisado por inteligencia artificial: contrasta lo importante. Referencias: ' : 'Fuentes: '}${c.fuentes.map((f, i) => h`${i ? ', ' : ''}${enlace(f)}`)}.</p>
<div class="empuja dos">${ui.desde ? h`<button class="sec" data-a="ir" data-v="main">Hospital</button><button class="btn" data-a="ficha" data-t="${ui.desde}">A la libreta</button>` : h`<button class="sec" data-a="ir" data-v="libreta">Ver libreta</button><button class="btn" data-a="ir" data-v="main">Cerrar turno</button>`}</div></div>`;
};

/* ---------- dibujar ---------- */
let anterior = '';
function pintar() {
  const clave = P() && vista === 'turno' ? `t${P().etapa}${ui.f || ''}${ui.k || ''}` : vista + (ui.ver ? 1 : '') + (ui.res ? 1 : '');
  const f = document.activeElement, foco = f && f.id && $app.contains(f) ? [f.id, f.selectionStart] : null, y = scrollY;
  $app.innerHTML = uno(vista === 'turno' ? T[P().etapa]() : V[vista]());
  $app.querySelectorAll('textarea').forEach(crece); acomoda();
  if (clave !== anterior) { scrollTo(0, 0); $app.querySelector('.cuerpo,.pag,.panel')?.classList.add('entra'); } else { scrollTo(0, y); if (foco) { const x = document.getElementById(foco[0]); x?.focus(); try { x?.setSelectionRange(foco[1], foco[1]); } catch { /* campo sin selección */ } } }
  anterior = clave;
}
const crece = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; };
addEventListener('resize', acomoda); document.fonts?.ready.then(acomoda);
const ir = (v, u = {}) => { vista = v; ui = u; pintar(); };

/* ---------- reloj: solo corre con la app a la vista y durante las preguntas ---------- */
setInterval(() => {
  const p = P();
  if (!p || vista !== 'turno' || p.etapa > 6 || document.hidden || ui.espera) return;
  p.seg++;
  const r = document.getElementById('reloj');
  if (r) { r.textContent = relojTxt(p.seg); r.classList.toggle('tarde', p.seg >= LIM); }
  if (p.seg === LIM) aviso('Se acabó el tiempo. Tienes 2 minutos para cerrar.');
  if (p.seg % 5 === 0) guardar();
  if (p.seg >= FIN) { if (ui.r && ['responde'].includes(ui.f)) sumar({ 1: 'q1', 3: 'q3', 4: 'q4', 6: 'q7' }[p.etapa], ui.r); aviso('Turno cerrado con lo que hay.'); etapa(7); }
}, 1000);

/* ---------- acciones ---------- */
async function abrir(id) { if (caso?.id !== id) caso = await traer(`casos/${id}.json`); return caso; }
function sumar(q, t) { const p = P(); if (!t?.trim() || !q) return; p.r[q] = p.r[q] ? `${p.r[q]} // ${t.trim()}` : t.trim(); }
function etapa(n) { P().etapa = n; P().ui = null; ui = {}; guardar(); vista = 'turno'; pintar(); if (n === 7) corregir(); }
async function corregir() {
  if (!conDoctor()) { P().solo = true; P().auto ||= { cumple: {}, errs: [], extra: [], desempeno: 10 }; ui = { k: 0 }; guardar(); return pintar(); }
  const p = P(); ui = { espera: true }; pintar();
  const resp = Object.fromEntries(Q.map(([q, n]) => [q, { pregunta: n, respuesta: textoResp(q) || '(sin respuesta)' }]));
  try { const ev = await G.evaluar(caso, resp, E.aj); if (P() === p) cerrar(ev); } catch (e) {
    if (P() !== p) return;
    ui = { error: e.clave ? 'Tu clave de Gemini no funciona. Revísala en Ajustes, o corrígete con la pauta.' : 'No logré conectarme para corregirte. Intentemos de nuevo.' }; if (vista === 'turno') pintar();
  }
}
function cerrar(ev) {
  const p = P(), r2 = M.puntuar(caso, ev, p.pistas), logros = M.cerrarCaso(E, caso, r2, ev, hoy());
  const g = { r: p.r, ex: p.ex, mientras: p.mientras, indica: indicado(p), pauta: Object.fromEntries(Q.map(([q]) => [q, caso.pauta[q].map((x) => x[0])])), errores: { reprueba: caso.errores.reprueba, mitad: caso.errores.mitad }, ev, r2, logros };
  E.informes = { ...(E.informes || {}), [caso.id]: g };
  const ids = Object.keys(E.informes); if (ids.length > 300) delete E.informes[ids[0]];
  E.partida = null; guardar(); ir('devolucion', { guardada: g });
}
const A = {
  ir: (d) => ir(d.v),
  ficha: (d) => { if (vista !== 'libreta') return ir('libreta', { tema: d.t }); ui.tema = d.t; pintar(); scrollTo({ top: 0, behavior: 'smooth' }); },
  async empezar(d) {
    try { await abrir(d.id); } catch { return aviso('No pude abrir el caso. Revisa tu conexión.'); }
    E.partida = { id: d.id, etapa: 0, seg: 0, r: {}, ex: [], mientras: '', indica: '', pistas: 0, pistasVistas: {}, ndif: 0, previo: [] }; etapa(0);
  },
  async seguir() { try { await abrir(P().id); } catch { return aviso('No pude abrir el caso. Revisa tu conexión.'); } ir('turno', { ...(P().ui || {}) }); if (P().etapa === 7) (P().auto ? ((ui = { k: 0 }), pintar()) : corregir()); },
  async ver(d) { const g = E.informes?.[d.id]; if (!g) return aviso('Esa evaluación ya no está guardada.'); try { await abrir(d.id); } catch { return aviso('No pude abrir el caso. Revisa tu conexión.'); } const desde = vista === 'libreta' ? caso.tema : ''; ir('devolucion', { guardada: { ...g, logros: [] }, desde }); },
  salir() { P().ui = { f: ui.f, r: ui.r, dice: ui.dice, lista: ui.lista, dif: ui.dif }; guardar(); ir('main'); },
  etapa: (d) => etapa(Number(d.n)),
  /* Cancelar deja el caso como si nunca se hubiera abierto. Solo pide confirmar si ya pasó del ingreso. */
  cancelar(d) {
    if (!P()) return ir('main');
    if (P().etapa > 0 && !d.ok) return ir('main', { cancela: true });
    E.partida = null; guardar(); ir('main'); aviso('Turno cancelado. Puedes tomarlo de nuevo.');
  },
  pista(d) { P().pistas++; P().pistasVistas[d.q] = 1; guardar(); pintar(); },
  responder() { ui.f = 'responde'; ui.r = ''; pintar(); document.getElementById('r')?.focus(); },
  async enviar(d) {
    const q = d.q, t = (ui.r || '').trim(), p = P();
    if (t.length < 3) return aviso('Responde algo, aunque sea una duda.');
    const enun = { q1: 'Síndromes y al menos tres diferenciales, con lo que va a favor y en contra', q3: 'Interpreta los resultados', q4: 'Diagnósticos definitivos, en orden', q7: `${caso.evento.titulo}. ${caso.evento.etiqueta}: ${caso.evento.valor}. ${caso.evento.pregunta}` }[q];
    const etapaAntes = p.etapa, puede = !(p.rep ||= {})[q];
    let x = null;
    if (conDoctor()) {
      ui.espera = true; document.activeElement?.blur(); pintar();
      try { x = await G.reaccion(caso, q, enun, p.r[q] ? `${p.r[q]} // ${t}` : t, p.previo.filter((y) => y.q === q), puede, E.aj); } catch (e) { if (e.clave && P()) { p.solo = true; aviso('Tu clave no funciona. Seguimos sin el doctor en vivo.'); } }
      if (P() !== p || p.etapa !== etapaAntes) return;
      ui.espera = false;
    }
    sumar(q, t); if (x) p.previo.push({ q, respuesta: t, dijiste: x.dice });
    const fuera = vista !== 'turno';
    if (q === 'q1') {
      if (!x) ui = { f: 'cuenta' };
      else { p.ndif = Math.max(p.ndif, x.diferenciales); ui = { lista: x.lista }; if (p.ndif < 3 && (p.ins = (p.ins || 0) + 1) <= 2) ui = { f: 'insiste', dif: true, dice: x.repregunta || /tres|más|otro/i.test(x.dice) ? x.dice : frase('insiste') }; else if (p.ndif >= 3 && x.repregunta) { p.rep[q] = 1; ui = { f: 'insiste', dice: x.dice }; } else ui = { f: 'reaccion', dice: x.dice, lista: x.lista }; }
    } else if (x?.repregunta) { p.rep[q] = 1; ui = { f: 'insiste', dice: x.dice }; } else ui = { f: 'reaccion', dice: x?.dice || frase('sigue') };
    p.ui = ui; guardar(); if (!fuera) pintar();
  },
  cuenta(d) { const p = P(), n = Number(d.n); p.ndif = Math.max(p.ndif, n); ui = n < 3 && (p.ins = (p.ins || 0) + 1) <= 2 ? { f: 'insiste', dif: true, dice: frase('insiste') } : { f: 'reaccion', dice: frase('sigue') }; guardar(); pintar(); },
  basta() { ui = { f: 'reaccion', dice: frase('sigue') }; pintar(); },
  exBorra(d) { P().ex.splice(Number(d.i), 1); guardar(); pintar(); },
  pedir() {
    const p = P(); agregarEx(true);
    if (!p.ex.length) return aviso('Pide al menos un examen.');
    if (p.ex.some((x) => !x[1]) && !p.avisoEx) { p.avisoEx = 1; ui.dice = frase('motivo'); pintar(); return scrollTo({ top: 0, behavior: 'smooth' }); }
    etapa(3);
  },
  firmar() {
    const p = P();
    if (!indicado(p).trim() && !p.avisoInd) { p.avisoInd = 1; ui.dice = frase('vacio'); pintar(); return scrollTo({ top: 0, behavior: 'smooth' }); }
    etapa(6);
  },
  corregir: () => corregir(),
  solo() { P().solo = true; corregir(); },
  crit(d) { const c = (P().auto.cumple[d.q] ||= []); c[d.i] = c[d.i] ? 0 : 1; guardar(); pintar(); },
  autoVe(d) { ui.k = Number(d.k); pintar(); },
  err(d) { const l = P().auto[d.t], i = Number(d.i), k = l.indexOf(i); k < 0 ? l.push(i) : l.splice(k, 1); guardar(); pintar(); },
  des(d) { P().auto.desempeno = Number(d.v); guardar(); pintar(); },
  autoFin() {
    const a = P().auto, nr = caso.errores.reprueba.length, falt = [];
    for (const [q, n] of Q) caso.pauta[q].forEach(([t, p], i) => { if (!a.cumple[q]?.[i]) falt.push([p, n, t]); });
    falt.sort((x, y) => y[0] - x[0]);
    cerrar({ cumple: a.cumple, desempeno: a.desempeno, reprueba: a.errs.filter((i) => i < nr), mitad: a.errs.filter((i) => i >= nr).map((i) => i - nr), extra: a.extra, bien: '', corregir: falt.slice(0, 3).map(([, n, t]) => ({ t: n, x: `Faltó: ${t}` })) });
  },
  repaso: (d) => ir('repaso', { tema: d.t }),
  repasoVer() { ui.ver = true; pintar(); },
  repasoFin(d) { const l = M.cerrarRepaso(E, ui.tema, d.ok === '1', hoy()); guardar(); if (l.length) aviso(`Logro nuevo: ${l.join(', ')}`); ir('libreta', { tema: ui.tema }); },
  guardia() { const l = guardias.filter((g) => !E.guardias[g.id]), g = l[0] || [...guardias].sort((a, b) => E.guardias[a.id].fecha.localeCompare(E.guardias[b.id].fecha))[0]; ir('guardia', { g: g?.id, ok: [] }); },
  async genviar() {
    const g = guardias.find((x) => x.id === ui.g), t = (ui.r || '').trim(); if (t.length < 3) return aviso('Decide algo.');
    if (E.aj.clave && navigator.onLine !== false) { const mia = ui; ui.espera = true; pintar(); try { const x = await G.evaluarGuardia(g, t, E.aj); if (ui !== mia) return; return finGuardia(g, x.cumple, x.comentario); } catch { if (ui !== mia) return; aviso('No pude conectarme. Corrígete con la pauta.'); } ui.espera = false; }
    ui.auto = true; pintar();
  },
  gcrit(d) { ui.ok[d.i] = !ui.ok[d.i]; pintar(); },
  gauto() { const g = guardias.find((x) => x.id === ui.g); finGuardia(g, g.pauta.map((_, i) => (ui.ok[i] ? 1 : 0)), ''); },
  aj(d) { E.aj[d.k] = d.v; guardar(); pintar(); },
  sinRetrato() { E.aj.retrato = ''; guardar(); pintar(); },
  async clave() {
    const k = document.getElementById('clave').value.trim(); E.aj.clave = k; guardar();
    if (!k) { ui.claveMsg = 'Clave borrada de este iPhone.'; return pintar(); }
    ui.probando = true; ui.claveMsg = 'Probando la conexión con Google.'; pintar();
    try { await G.probar(k); ui.claveMsg = 'Funciona. El doctor ya puede interrogarte en vivo.'; } catch (e) { ui.claveMsg = e.clave ? 'Google no reconoce esa clave. Cópiala de nuevo, completa.' : 'La guardé, pero no pude probarla ahora. Revisa tu conexión o intenta en unos minutos.'; }
    ui.probando = false; if (vista === 'ajustes') pintar();
  },
  async copiar() {
    const c = { ...E, aj: { ...E.aj, clave: '', retrato: '' }, partida: null }, t = 'TURNO1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(c))));
    try { await navigator.clipboard.writeText(t); aviso('Respaldo copiado. Pégalo en Notas.'); } catch { ui.restaurar = true; ui.codigo = t; pintar(); aviso('Copia el código desde el cuadro.'); }
  },
  verRestaurar() { ui.restaurar = !ui.restaurar; ui.codigo = ''; pintar(); },
  restaurar() {
    try {
      const t = document.getElementById('codigo').value.trim(); if (!t.startsWith('TURNO1.')) throw 0;
      const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(7)), (c) => c.charCodeAt(0)))); if (d.v !== 1 || typeof d.xp !== 'number') throw 0;
      const v = M.vacio(); E = { ...v, ...d, aj: { ...v.aj, ...d.aj, clave: E.aj.clave, retrato: E.aj.retrato } }; guardar(); ui = {}; pintar(); aviso('Progreso restaurado.');
    } catch { aviso('Ese código no es válido. Cópialo completo.'); }
  },
};
function finGuardia(g, cumple, com) { const p = Math.round((cumple.reduce((a, b) => a + Math.max(0, Math.min(1, Number(b) || 0)), 0) / g.pauta.length) * 100); const l = M.cerrarGuardia(E, g, p, hoy()); guardar(); ui.res = { p, com }; ui.espera = false; pintar(); if (l.length) aviso(`Logro nuevo: ${l.join(', ')}`); }
function agregarEx(callado) {
  const t = (ui.ext || '').trim(), m = (ui.exm || '').trim();
  if (!t) { if (!callado) aviso('Escribe el examen.'); return; }
  P().ex.push([t, m]); ui.ext = ui.exm = ''; guardar();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset); });
document.addEventListener('submit', (e) => { e.preventDefault(); agregarEx(); pintar(); document.getElementById('ext')?.focus(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing || !['ext', 'exm'].includes(e.target.id)) return;
  e.preventDefault(); if (e.target.id === 'ext') document.getElementById('exm').focus(); else e.target.form.requestSubmit();
});
document.addEventListener('input', (e) => {
  const t = e.target, d = t.dataset;
  if (d.c) ui[d.c] = t.value;
  if (d.p && P()) P()[d.p] = t.value;
  if (t.tagName === 'TEXTAREA') crece(t);
  if (d.g) { E.aj[d.g] = t.value.trim() || 'Dr. Casas'; guardar(); }
});
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'retrato' || !e.target.files[0]) return guardar();
  try {
    const b = await createImageBitmap(e.target.files[0]), l = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 320;
    c.getContext('2d').drawImage(b, (b.width - l) / 2, (b.height - l) / 3, l, l, 0, 0, 320, 320); E.aj.retrato = c.toDataURL('image/jpeg', 0.85); guardar(); pintar();
  } catch { aviso('No pude leer esa imagen.'); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (P() && vista === 'turno') P().ui = { f: ui.f, r: ui.r, dice: ui.dice, lista: ui.lista, dif: ui.dif }; guardar(); } else cargarCasos(); });

/* ---------- arranque ---------- */
async function cargarCasos() {
  try { const [i, g] = await Promise.all([traer('casos/indice.json'), traer('casos/guardia.json')]); indice = i; guardias = g; listo = true; const a = M.agenda(i, E, hoy()); if (a.hoy) traer(`casos/${a.hoy.id}.json`).then((c) => fetch(`img/${c.imagen || 'box'}.jpg`)).catch(() => {}); } catch { listo = true; }
  if (vista === 'main') pintar();
}
pintar(); cargarCasos();
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
