// BLASI PLAY — lógica de partida (sin DOM). Selección aleatoria sin reemplazo, mezcla de opciones
// Fisher-Yates, puntuación y resultado. En producción el servidor repite esta lógica y es el que manda.
import { REFRANES } from './refranes.js';
import { CAMPAIGN } from './campaign.js';

export const ROUND = 5;

/** Fisher-Yates sobre una copia. rand() devuelve [0, 1). */
export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sameSet = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

/**
 * Crea una partida: 5 refranes distintos y sus opciones mezcladas por separado.
 * `previous` (ids de la partida anterior) evita repetir exactamente la misma selección.
 */
export function createRound({ bank = REFRANES, previous = [], rand = Math.random, size = ROUND } = {}) {
  let picked;
  for (let tries = 0; tries < 8; tries++) {
    picked = shuffle(bank, rand).slice(0, size);
    if (!previous.length || !sameSet(picked.map((r) => r.id), previous)) break;
  }
  return {
    id: `${Date.now().toString(36)}-${Math.floor(rand() * 1e9).toString(36)}`,
    questions: picked.map((r) => {
      const options = shuffle(r.options.map((text, i) => ({ key: `${r.id}-${i}`, text, correct: i === r.correctIndex })), rand);
      return { id: r.id, prompt: r.prompt, options, answer: r.options[r.correctIndex] };
    }),
    answers: [], // { id, key, correct }
  };
}

/** Registra la respuesta de la pregunta actual. Devuelve null si ya se había respondido (doble toque). */
export function answer(round, key) {
  const q = round.questions[round.answers.length];
  if (!q) return null;
  const opt = q.options.find((o) => o.key === key);
  if (!opt) return null;
  const rec = { id: q.id, key, correct: opt.correct };
  round.answers.push(rec);
  return rec;
}

export const hits = (round) => round.answers.filter((a) => a.correct).length;
export const score = (round, c = CAMPAIGN) => hits(round) * c.pointsPerHit;
export const isDone = (round) => round.answers.length >= round.questions.length;

/** Titular del resultado según aciertos. */
export function resultKey(n) {
  if (n >= 5) return 'resultPerfect';
  if (n >= 3) return 'resultGood';
  return 'resultLow';
}
