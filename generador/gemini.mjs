// Llama a Gemini probando modelos en orden. Solo modelos completos: los livianos no escriben casos clínicos.
const MODELOS = [process.env.GEMINI_MODEL, 'gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3-flash-preview'].filter(Boolean);
const sinCupo = new Set(), dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const hayClave = () => !!process.env.GEMINI_API_KEY;
export async function pedirJSON(sistema, texto) {
  for (const m of MODELOS) {
    for (let i = 0; i < 3 && !sinCupo.has(m); i++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST', signal: AbortSignal.timeout(240000), headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: JSON.stringify({ system_instruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: [{ text: texto }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 32000 } }),
        });
        if (!r.ok) throw Object.assign(new Error((await r.text()).slice(0, 4000)), { estado: r.status });
        const s = ((await r.json()).candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
        const j = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
        await dormir(8000);
        return j;
      } catch (e) {
        console.log(`  ${m}, intento ${i + 1}: ${e.estado || ''} ${e.message.replace(/\s+/g, ' ').slice(0, 220)}`);
        if ([400, 401, 403, 404].includes(e.estado) || (e.estado === 429 && /per ?day/i.test(e.message))) sinCupo.add(m);
        else await dormir(e.estado === 429 ? 60000 : 15000);
      }
    }
  }
  return null;
}
