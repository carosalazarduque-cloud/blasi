// BLASI PLAY — configuración de la campaña "15 DAYS OF CHAOS" (parámetros administrables).
// El juego es permanente; lo único temporal son el pop-up y las recompensas.
//
// CÓMO SE USA
//   status 'demo'     → juego + pop-up + recompensas SIMULADAS (códigos DEMO sin valor comercial).
//   status 'active'   → campaña real entre startDate y startDate + 15 días. Requiere backend (commerce.js);
//                       sin backend configurado no se promete ni se entrega ningún descuento.
//   status 'inactive' → sin pop-up ni recompensas. El juego sigue disponible como entretenimiento.
//   rewardsEnabled    → interruptor de emergencia: false apaga los descuentos al instante sin quitar el juego.
//
// ⏳ Pendiente de aprobación de Carolina: fecha de inicio, presupuesto, margen mínimo, SKUs elegibles y
// máximo de recompensas. No inventar valores: mientras sean null, la campaña real no puede activarse.
// Los costos internos (margen, costo de mercancía) NUNCA van en este archivo público: viven en el backend.
export const CAMPAIGN = Object.freeze({
  id: 'chaos-15-v1',          // cambiar el id reinicia la frecuencia del pop-up (nueva campaña)
  status: 'demo',             // 'demo' | 'active' | 'inactive'
  rewardsEnabled: true,
  startDate: null,            // ⏳ 'AAAA-MM-DD' (inicio a las 00:00 hora de Bogotá)
  durationDays: 15,           // fin exclusivo: startDate + 15 días
  timeZone: 'America/Bogota', // UTC−5 todo el año (sin horario de verano)
  utcOffset: '-05:00',
  tiers: Object.freeze({ 0: 0, 1: 0, 2: 0, 3: 2, 4: 3, 5: 5 }), // aciertos → % de descuento
  pointsPerHit: 20,
  couponHours: 48,            // validez del cupón (o hasta el fin de campaña, lo que ocurra primero)
  maxBudgetCOP: null,         // ⏳ lo controla el backend
  maxRewards: null,           // ⏳ lo controla el backend
  eligibleProductIds: null,   // ⏳ null en demo = productos con stock del catálogo de desarrollo
});

const DAY = 864e5;

/** Ventana de la campaña en milisegundos, o null si no hay fecha aprobada. */
export function campaignWindow(c = CAMPAIGN) {
  if (!c.startDate) return null;
  const start = Date.parse(`${c.startDate}T00:00:00${c.utcOffset}`);
  if (Number.isNaN(start)) return null;
  return { start, end: start + c.durationDays * DAY };
}

/**
 * Estado actual de la campaña.
 * phase: 'live' (campaña corriendo) · 'pre' (aún no empieza) · 'ended' (terminó) · 'off' (inactiva o sin fecha)
 * simulated: true en modo demo (nada tiene valor comercial).
 * preview: en demo, ?campana=terminada|inactiva permite revisar los otros estados sin tocar el código.
 */
export function campaignState(now = Date.now(), c = CAMPAIGN, preview = previewParam()) {
  if (c.status === 'demo') {
    const phase = preview === 'terminada' ? 'ended' : preview === 'inactiva' ? 'off' : 'live';
    return { phase, simulated: true, popup: phase === 'live', rewards: phase === 'live' && c.rewardsEnabled };
  }
  if (c.status !== 'active') return { phase: 'off', simulated: false, popup: false, rewards: false };
  const w = campaignWindow(c);
  if (!w) return { phase: 'off', simulated: false, popup: false, rewards: false };
  const phase = now < w.start ? 'pre' : now >= w.end ? 'ended' : 'live';
  return { phase, simulated: false, popup: phase === 'live', rewards: phase === 'live' && c.rewardsEnabled, ...w };
}

function previewParam() {
  try { return new URLSearchParams(location.search).get('campana'); } catch { return null; }
}

/** % de descuento para n aciertos (0 si la campaña no da recompensas). */
export const discountFor = (hits, state = campaignState(), c = CAMPAIGN) => (state.rewards ? c.tiers[hits] || 0 : 0);
