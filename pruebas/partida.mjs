// Juega partidas completas en Chrome, en tamaño iPhone. Uso: node pruebas/partida.mjs [carpeta de capturas]
// Necesita playwright (NODE_PATH u otra instalación) y Google Chrome. Gemini se simula: nunca sale a internet.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DESDE || import.meta.url)('playwright');
const RAIZ = fileURLToPath(new URL('../docs/', import.meta.url)), OUT = process.argv[2] || '/tmp/capturas';
await mkdir(OUT, { recursive: true });
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x').pathname;
  try { const b = await readFile(join(RAIZ, u.endsWith('/') ? u + 'index.html' : u)); r.writeHead(200, { 'content-type': TIPO[extname(u)] || 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
await new Promise((ok) => srv.once('listening', ok));
const URL0 = `http://localhost:${srv.address().port}/`;
const nav = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const fallas = [];
let captura = 0;
const paginas = [];
async function abrir(nombre, { gemini, ancho = 390, alto = 844, dia = '2026-12-24', hora = '22:00:00' } = {}) {
  const ctx = await nav.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'America/Santiago', locale: 'es-CL' });
  const pedidos = [];
  await ctx.route('https://generativelanguage.googleapis.com/**', async (ruta) => {
    const m = ruta.request().method();
    if (m === 'OPTIONS') return ruta.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    const c = JSON.parse(ruta.request().postData()); pedidos.push({ url: ruta.request().url(), ...c });
    const r = gemini ? await gemini(c, ruta.request().url(), pedidos.length) : { estado: 500 };
    await ruta.fulfill({ status: r.estado || 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: r.estado ? r.cuerpo || '{}' : JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(r) }] } }] }) });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(7000); paginas.push([nombre, p]);
  await p.clock.setFixedTime(new Date(`${dia}T${hora}-03:00`));
  p.on('pageerror', (e) => fallas.push(`${nombre}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/status of (4|5)\d\d/.test(m.text())) fallas.push(`${nombre}: ${m.text()} ${m.location().url}`); });
  await p.goto(URL0); await p.waitForSelector('.panel .btn');
  const x = {
    p, ctx, pedidos,
    foto: async (n) => {
      const a = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('button,input,textarea,p,h1,h2,span')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).map((e) => e.outerHTML.slice(0, 80))]);
      if (a[0] > a[1]) fallas.push(`${nombre}/${n}: se desborda a lo ancho ${a[0]} > ${a[1]} ${a[2].slice(0, 2)}`);
      const est = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth && getComputedStyle(i).objectFit === 'fill' && Math.abs(i.clientWidth / i.clientHeight - i.naturalWidth / i.naturalHeight) > 0.03).map((i) => i.src));
      const tapado = await p.evaluate(() => { const t = document.querySelector('.banda p'); if (!t) return ''; const a = t.getBoundingClientRect(), b = t.closest('.banda').getBoundingClientRect(), i = t.parentElement.querySelector('img').getBoundingClientRect(); const fuera = a.top < b.top || a.bottom > b.bottom + 1 || a.right > innerWidth || (!t.parentElement.classList.contains('largo') && a.bottom > i.bottom); return fuera ? t.textContent : ''; });
      if (tapado) fallas.push(`${nombre}/${n}: frase cortada en la pizarra: ${tapado.slice(0, 60)}`);
      const corto = await p.evaluate(() => [...document.querySelectorAll('textarea')].filter((t) => t.scrollHeight > t.clientHeight + 2).map((t) => t.id || t.dataset.p));
      if (corto.length) fallas.push(`${nombre}/${n}: texto escrito que no se ve entero: ${corto}`);
      if (est.length) fallas.push(`${nombre}/${n}: imagen deformada ${est}`);
      await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${nombre}-${String(++captura).padStart(2, '0')}-${n}.jpg`, type: 'jpeg', quality: 80, fullPage: true });
    },
    toca: (t) => p.getByRole('button', { name: t }).first().click(),
    ve: (t) => p.getByText(t).first().waitFor({ timeout: 5000 }),
    est: () => p.evaluate(() => JSON.parse(localStorage.getItem('turno-de-noche') || '{}')),
    responde: async (t) => { await x.toca(/Responder|Agregar diferenciales/); await p.fill('#r', t); await x.toca('Enviar respuesta'); },
  };
  return x;
}
async function pizarraYEnfermeria(j, foto) {
  for (const [a, b] of [['AngioTC de tórax', 'confirmar TEP'], ['Troponina y proBNP', '']]) { await j.p.fill('#ext', a); await j.p.fill('#exm', b); await j.p.click('.mas'); }
  await j.p.fill('[data-p=mientras]', 'Oxígeno y anticoagular ya');
  if (foto) await j.foto('pizarra');
  await j.toca('Pedir exámenes'); await j.ve(/sin motivo|falta el motivo/i); await j.toca('Pedir exámenes'); await j.ve('Resultados');
}
async function indica(j, foto) {
  await j.p.fill('#indica', 'Reposo absoluto, régimen liviano\nMonitor continuo, presión cada hora y estado de conciencia\nOxígeno con meta 90% o más\nEnoxaparina 80 mg SC cada 12 horas');
  if (foto) await j.foto('enfermeria');
  await j.toca('Firmar indicaciones');
}

const partes = [];
/* 1. Sin clave: partida completa, con pausa y recarga a mitad */
partes.push(async () => {
  const j = await abrir('solo');
  await j.foto('inicio'); await j.toca(/Tomar el turno/); await j.ve('Tomás, 61 años, 80 kg'); await j.foto('ingreso');
  await j.toca('Pasar a la sala'); await j.foto('sala'); await j.toca(/Pista/); await j.ve('El residente te susurra:');
  await j.responde('TEP por la pierna hinchada'); await j.ve(/Cuántas enfermedades/); await j.foto('cuenta'); await j.toca('1'); await j.ve(/diferenciales|matarlo/);
  await j.foto('insiste'); await j.responde('Neumotórax, infarto y neumonía'); await j.toca('3 o más'); await j.ve('3 de 3 o más'); await j.toca('Ir a la pizarra');
  await pizarraYEnfermeria(j, true); await j.foto('resultados');
  await j.toca(/^Responder/); await j.p.fill('#r', 'Ventrículo derecho sufriendo'); await j.toca('Salir del turno'); await j.ve(/Dejaste a alguien/);
  await j.p.reload(); await j.p.waitForSelector('.panel .btn'); await j.toca('Seguir el turno');
  assert.equal(await j.p.inputValue('#r'), 'Ventrículo derecho sufriendo'); await j.toca('Enviar respuesta'); await j.toca('Cerrar el diagnóstico');
  await j.foto('diagnostico'); await j.responde('TEP intermedio alto'); await j.toca('Escribir las indicaciones');
  await indica(j, true); await j.ve('78/50'); await j.foto('evento'); await j.responde('Shock obstructivo, alteplasa 100 mg'); await j.toca('Terminar el turno');
  for (let i = 0; i < 6; i++) { if (i === 0) await j.foto('pauta'); for (let b; (b = await j.p.$('.crit[aria-pressed=false]'));) await b.evaluate((x) => x.click()); await j.toca('Seguir'); }
  await j.foto('errores'); await j.toca('Seguro'); await j.toca('Ver mi nota'); await j.ve('Aprobaste el turno'); await j.foto('nota');
  const e = await j.est(); assert.equal(e.partida, null); assert.equal(e.jugados['tep-001'].total, 98); assert.equal(e.jugados['tep-001'].nota, 6.9); assert.equal(e.libreta.tep.vence, '2026-12-27');
  await j.toca('Ver libreta'); await j.foto('libreta');
  await j.toca(/Ver mi evaluación/); await j.ve('Aprobaste el turno'); await j.foto('desde-libreta'); await j.toca('A la libreta'); await j.ve('Tu libreta');
  await j.p.locator('.papel li').first().click(); await j.ve('Aprobaste el turno'); await j.toca('A la libreta'); await j.toca('Progreso'); await j.foto('progreso'); await j.toca('Ajustes'); await j.foto('ajustes'); await j.toca('Hospital'); await j.foto('cerrado');
  await j.toca(/Modo guardia/); await j.foto('guardia'); await j.p.fill('#r', 'Glucosa'); await j.toca('Decidir'); await j.p.locator('.crit').first().click(); await j.toca('Ver resultado'); await j.ve('33 de 100 puntos'); await j.foto('guardia-fin'); await j.toca('Cerrar guardia');
  /* repaso tres días después, y respaldo */
  await j.p.clock.setFixedTime(new Date('2026-12-27T21:00:00-03:00')); await j.p.reload(); await j.p.waitForSelector('.panel .btn'); await j.ve(/2 casos anteriores/);
  await j.toca(/Libreta/); await j.toca('Repasar ahora'); await j.p.fill('#r', 'Anticoagular'); await j.toca('Ver la respuesta'); await j.foto('repaso'); await j.toca(/^La sabía/); assert.equal((await j.est()).libreta.tep.vence, '2027-01-06');
  await j.toca('Ajustes'); await j.p.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.__c = t; }; }); await j.toca('Copiar respaldo'); await j.ve(/Respaldo copiado/); const cod = await j.p.evaluate(() => window.__c); const antes = await j.est();
  await j.p.evaluate(() => localStorage.clear()); await j.p.reload(); await j.toca('Ajustes'); await j.toca('Restaurar'); await j.p.fill('#codigo', 'basura'); await j.toca('Restaurar este código'); await j.ve(/no es válido/); await j.p.fill('#codigo', cod); await j.toca('Restaurar este código'); await j.ve(/Progreso restaurado/); assert.equal((await j.est()).xp, antes.xp); await j.toca('Libreta'); await j.toca(/Ver mi evaluación/); await j.ve('98 de 100 puntos', { exact: false });
  await j.ctx.close();
});
/* 2. Con doctor en vivo (simulado) */
partes.push(async () => {
  let n = 0;
  const gem = (c) => {
    const s = c.system_instruction.parts[0].text, t = c.contents[0].parts[0].text;
    if (t.includes('{"ok":true}')) return { ok: true };
    if (s.startsWith('Corriges un examen')) { const d = JSON.parse(t.split('\n\nResponde')[0]); return { cumple: Object.fromEntries(Object.entries(d.pauta).map(([k, v]) => [k, v.criterios.map((_, i) => (i === 1 ? 0.5 : 1))])), desempeno: 11, reprueba: [], mitad: [0], extra: [1], bien: 'Anticoagulaste sin esperar la imagen.', corregir: [{ t: 'Trombolisis de entrada', x: 'Con presión normal se anticoagula y se vigila. La reperfusión queda para el deterioro.' }] }; }
    n++;
    if (n === 1) return { diferenciales: 1, lista: [{ n: 'TEP', por: 'pierna hinchada' }], repregunta: true, dice: 'Uno. Qué generosidad. ¿Qué más podría ser?' };
    if (n === 2) return { diferenciales: 3, lista: [{ n: 'TEP', por: 'pierna hinchada' }, { n: 'Neumotórax', por: '' }, { n: '<b>Infarto</b>', por: 'dolor' }], repregunta: true, dice: '¿Por qué dejas el neumotórax más abajo?' };
    return { diferenciales: 3, lista: [{ n: 'TEP', por: 'pierna hinchada' }, { n: 'Neumotórax', por: 'murmullo conservado' }, { n: 'Infarto', por: 'dolor y edad' }], repregunta: n === 4, dice: n === 4 ? '¿Y qué ventrículo es ese?' : 'Anotado. No te emociones.' };
  };
  const j = await abrir('vivo', { gemini: gem });
  await j.toca('Ajustes'); await j.p.fill('#clave', 'CLAVE-FALSA'); await j.toca('Guardar y probar'); await j.ve(/Funciona\./); await j.p.fill('#doctor', 'Dr. House'); await j.toca('Sin filtro'); await j.toca('Hospital');
  await j.toca(/Tomar el turno/); await j.toca('Pasar a la sala'); await j.responde('Puede ser un TEP'); await j.ve(/Qué generosidad/); await j.responde('Neumotórax e infarto'); await j.ve(/más abajo/); await j.responde('Porque el murmullo está conservado'); await j.ve('No te emociones', { exact: false }); await j.foto('diferenciales'); await j.toca('Ir a la pizarra');
  await pizarraYEnfermeria(j); await j.responde('Sobrecarga'); await j.ve(/ventrículo es ese/); await j.responde('El derecho'); await j.toca('Cerrar el diagnóstico'); await j.responde('TEP'); await j.toca('Escribir las indicaciones'); await indica(j); await j.responde('Trombolizar'); await j.toca('Terminar el turno');
  await j.ve('Lo que hay que corregir'); await j.foto('nota'); const e = await j.est(); assert.equal(e.aj.doctor, 'Dr. House'); assert.ok(e.jugados['tep-001'].total > 60); assert.ok(j.pedidos.every((x) => !x.url.includes('CLAVE')), 'la clave no va en la dirección'); assert.ok(!JSON.stringify(j.pedidos).includes('CLAVE-FALSA'));
  await j.ctx.close();
});
/* 3. Google falla: 429 al interrogar, 500 al corregir, y clave mala */
partes.push(async () => {
  const j = await abrir('fallas', { gemini: () => ({ estado: 429 }) });
  await j.p.evaluate(() => { const e = JSON.parse(localStorage.getItem('turno-de-noche') || 'null'); localStorage.setItem('turno-de-noche', JSON.stringify({ ...(e || {}), aj: { clave: 'X' } })); Storage.prototype.setItem = () => {}; }); await j.p.reload();
  await j.toca(/Tomar el turno/); await j.toca('Pasar a la sala'); await j.responde('TEP, infarto, neumonía'); await j.ve(/Cuántas enfermedades/); await j.toca('3 o más'); await j.toca('Ir a la pizarra'); await pizarraYEnfermeria(j);
  await j.responde('Nada'); await j.toca('Cerrar el diagnóstico'); await j.responde('Nada'); await j.toca('Escribir las indicaciones'); await j.toca('Firmar indicaciones'); await j.ve(/hoja está en blanco|Lástima lo vacía/); await indica(j); await j.responde('Nada'); await j.toca('Terminar el turno'); await j.ve(/No logré conectarme/); await j.foto('sin-red'); await j.toca('Corregirme con la pauta'); await j.ve('Corrige con la pauta'); await j.ctx.close();
});
partes.push(async () => {
  const j = await abrir('claveMala', { gemini: () => ({ estado: 400, cuerpo: '{"error":{"message":"API key not valid."}}' }) });
  await j.toca('Ajustes'); await j.p.fill('#clave', 'mala'); await j.toca('Guardar y probar'); await j.ve(/no reconoce esa clave/); await j.ctx.close();
});
/* 4. Sin conexión después de la primera visita; pantalla chica; día sin caso */
partes.push(async () => {
  const j = await abrir('offline'); await j.p.evaluate(() => navigator.serviceWorker.ready); await j.p.reload(); await j.p.waitForSelector('.panel .btn'); await j.p.waitForTimeout(800); await j.ctx.setOffline(true); await j.p.reload(); await j.toca(/Tomar el turno/); await j.ve('Tomás, 61 años, 80 kg'); await j.foto('ingreso'); await j.ctx.close();
});
for (const dia of ['2026-12-25', '2026-12-31', '2027-01-01']) partes.push(async () => {
  const j = await abrir(`chico-${dia}`, { ancho: 375, alto: 667, dia }); await j.foto('inicio'); await j.toca(/Tomar el turno/); await j.foto('ingreso'); await j.toca('Pasar a la sala'); await j.foto('sala'); await j.p.evaluate(() => { const e = JSON.parse(localStorage.getItem('turno-de-noche')); e.partida.etapa = 5; localStorage.setItem('turno-de-noche', JSON.stringify(e)); Storage.prototype.setItem = () => {}; }); await j.p.reload(); await j.toca('Seguir el turno'); await j.foto('enfermeria');
  await j.toca('Salir'); await j.toca('Progreso'); await j.foto('progreso'); await j.ctx.close();
});
/* El reloj parte en 25:00, avisa al llegar a cero y cierra el turno a los 27 minutos */
partes.push(async () => {
  const j = await abrir('reloj'); await j.ve(/Tomar el turno · 25 min/); await j.toca(/Tomar el turno/); assert.match(await j.p.textContent('#reloj'), /^(25:00|24:5\d)$/);
  const salta = async (seg) => { await j.p.evaluate((x) => { const e = JSON.parse(localStorage.getItem('turno-de-noche')); e.partida.seg = x; localStorage.setItem('turno-de-noche', JSON.stringify(e)); Storage.prototype.setItem = () => {}; }, seg); await j.p.reload(); await j.toca('Seguir el turno'); };
  await salta(1498); await j.ve(/Se acabó el tiempo. Tienes 2 minutos/); await salta(1618); await j.ve('Corrige con la pauta'); await j.ctx.close();
});
/* 5. El doctor habla largo: todo se debe leer, en tres tamaños de iPhone */
for (const [ancho, alto] of [[375, 667], [393, 852], [440, 956]]) partes.push(async () => {
  const LARGA = 'Hablas de sobrecarga del ventrículo derecho como quien describe el clima. Explícame qué hallazgo del electrocardiograma, cuál de la imagen y cuál del laboratorio lo sostienen, y por qué eso cambia el riesgo de este paciente esta noche, si su presión sigue normal ahora.';
  let n = 0;
  const j = await abrir(`largo-${ancho}`, { ancho, alto, gemini: () => (++n, { diferenciales: 3, lista: [{ n: 'TEP', por: 'pierna' }], repregunta: n === 2, dice: LARGA }) });
  await j.p.evaluate(() => { localStorage.setItem('turno-de-noche', JSON.stringify({ aj: { clave: 'X' } })); Storage.prototype.setItem = () => {}; }); await j.p.reload();
  await j.toca(/Tomar el turno/); await j.toca('Pasar a la sala'); await j.responde('TEP, infarto, neumonía'); await j.ve(/como quien describe/); await j.toca('Ir a la pizarra');
  await j.p.fill('#ext', 'AngioTC de tórax con protocolo de tromboembolismo pulmonar'); await j.p.fill('#exm', 'Para confirmar el tromboembolismo, ver su extensión y medir la relación entre ventrículo derecho e izquierdo'); await j.foto('escribe'); await j.p.press('#exm', 'Enter');
  await j.p.fill('[data-p=mientras]', 'Oxígeno, monitor, dos vías venosas y enoxaparina 80 mg subcutánea ahora mismo, sin esperar la imagen porque la sospecha clínica es alta y no veo contraindicaciones para anticoagular, además de avisar a la UTI y preparar noradrenalina por si se descompensa.'); await j.foto('pizarra'); await j.toca('Pedir exámenes');
  await j.responde('Ventrículo derecho'); await j.ve(/como quien describe/); await j.foto('repregunta'); await j.toca(/^Responder/); await j.foto('respondiendo'); await j.p.fill('#r', 'T negativas'); await j.toca('Enviar respuesta'); await j.toca('Cerrar el diagnóstico'); await j.foto('corta');
  await j.responde('TEP'); await j.ve(/sigue normal ahora\./); await j.foto('cierre'); await j.ctx.close();
});
/* Turno abierto sin querer: se cancela y el progreso queda intacto, también si el doctor estaba corrigiendo */
partes.push(async () => {
  const { pauta } = JSON.parse(await readFile(join(RAIZ, 'casos/tep-001.json'))), cumple = Object.fromEntries(Object.entries(pauta).map(([q, l]) => [q, l.map(() => 1)]));
  let suelta; const espera = new Promise((ok) => { suelta = ok; });
  const j = await abrir('cancelar', { gemini: async () => { await espera; return { cumple, desempeno: 15, reprueba: [], mitad: [], extra: [], bien: 'Bien.', corregir: [] }; } }), sin = ({ partida, ...e }) => e;
  await j.toca(/Tomar el turno/); await j.ve('Pasar a la sala'); const antes = sin(await j.est()); await j.foto('ingreso');
  await j.toca('Cancelar turno'); await j.ve(/Turno cancelado/); await j.ve(/Tomar el turno/); assert.equal((await j.est()).partida, null); assert.deepEqual(sin(await j.est()), antes);
  await j.toca(/Tomar el turno/); await j.toca('Pasar a la sala'); await j.toca('Responder'); await j.p.fill('#r', 'TEP'); await j.toca('Salir del turno'); await j.foto('en-pausa');
  await j.toca('Cancelar turno'); await j.ve(/Se borra lo que respondiste/); await j.foto('confirma'); await j.toca('No, volver'); assert.equal((await j.est()).partida.ui.r, 'TEP');
  await j.toca('Cancelar turno'); await j.toca('Sí, cancelar'); await j.ve(/Tomar el turno/); assert.deepEqual(sin(await j.est()), antes); assert.equal((await j.est()).partida, null);
  await j.p.reload(); await j.ve(/Tomar el turno/);
  /* cancela mientras se corrige, y empieza otro: la corrección atrasada no debe cerrar el turno nuevo */
  await j.p.evaluate(() => { const e = JSON.parse(localStorage.getItem('turno-de-noche')); e.aj = { ...(e.aj || {}), clave: 'X' }; e.partida = { id: 'tep-001', etapa: 6, seg: 9, r: { q1: 'TEP' }, ex: [], mientras: '', indica: 'O2', pistas: 0, pistasVistas: {}, ndif: 3, previo: [], ui: { f: 'reaccion', dice: 'Ya.' } }; localStorage.setItem('turno-de-noche', JSON.stringify(e)); Storage.prototype.setItem = () => {}; }); await j.p.reload();
  await j.toca('Seguir el turno'); await j.toca('Terminar el turno'); await j.ve(/Déjame revisar/); await j.p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'cancelar'; b.dataset.ok = '1'; document.getElementById('app').append(b); b.click(); });
  await j.toca(/Tomar el turno/); suelta(); await j.p.waitForTimeout(600); await j.ve('Pasar a la sala'); await j.ctx.close();
});
partes.push(async () => { const j = await abrir('sincaso', { dia: '2027-03-01' }); await j.ve(/no llegó nadie nuevo/); await j.ctx.close(); });
const cola = [...partes.entries()];
await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = cola.shift());) try { await x[1](); } catch (e) { fallas.push(`parte ${x[0] + 1}: ${e.stack.slice(0, 500)}`); for (const [n, p] of paginas) if (!p.isClosed()) await p.screenshot({ path: `${OUT}/falla-${n}.png` }).catch(() => {}); } }));
await nav.close(); srv.close();
console.log(fallas.length ? `FALLAS:\n${fallas.join('\n')}` : 'Todo bien.'); process.exit(fallas.length ? 1 : 0);
