// BLASI PLAY — banco de refranes aprobado (21). Fuente: BLASI_PLAY_Actualizado.md §5.
// ⚠️ No cambiar las frases sin autorización de Carolina. La opción correcta es correctIndex (hoy siempre 0);
// el juego mezcla las opciones y conserva la identidad de la correcta.
// Producción: este archivo es contenido de entretenimiento, NO la fuente autoritativa para validar premios
// (eso lo hace el backend; ver lib/play/commerce.js).
const BANK = [
  {
    "id": "R001",
    "prompt": "Antes muerta que sencilla...",
    "options": [
      "Con gloss y rubor en la mejilla.",
      "Con tranquilidad y sin prisa.",
      "Con paciencia y una sonrisa."
    ],
    "correctIndex": 0
  },
  {
    "id": "R002",
    "prompt": "Al mal tiempo...",
    "options": [
      "Buen corrector, que las ojeras no tienen glamour.",
      "Un café y una siesta.",
      "Buena cara y poca fiesta."
    ],
    "correctIndex": 0
  },
  {
    "id": "R003",
    "prompt": "Camarón que se duerme...",
    "options": [
      "Se pierde el chisme más caliente.",
      "Se despierta más radiante.",
      "Se pone mucho más elegante."
    ],
    "correctIndex": 0
  },
  {
    "id": "R004",
    "prompt": "Más vale llegar tardecita...",
    "options": [
      "Que sin pestañina y desarregladita.",
      "Que perderse una fiestica.",
      "Que quedarse dormidita."
    ],
    "correctIndex": 0
  },
  {
    "id": "R005",
    "prompt": "La que ríe de último...",
    "options": [
      "Ríe mejor, con el labial intacto y mucho glamour.",
      "Se convierte en protagonista.",
      "Se ríe frente al espejo."
    ],
    "correctIndex": 0
  },
  {
    "id": "R006",
    "prompt": "Ojos que no ven...",
    "options": [
      "Pestañina resistente.",
      "Amigas que no mienten.",
      "Labiales sorprendentes."
    ],
    "correctIndex": 0
  },
  {
    "id": "R007",
    "prompt": "No todo lo que brilla es oro...",
    "options": [
      "Pero mi iluminador es un tesoro.",
      "Y por eso no lo adoro.",
      "Pero siempre lo decoro."
    ],
    "correctIndex": 0
  },
  {
    "id": "R008",
    "prompt": "En boca cerrada no entra el chisme...",
    "options": [
      "Pero un buen gloss jamás se resiste.",
      "Aunque mi amiga siempre insiste.",
      "Y nadie sabe lo que hiciste."
    ],
    "correctIndex": 0
  },
  {
    "id": "R009",
    "prompt": "Dime qué labial prefieres...",
    "options": [
      "Y te diré qué tan dramática eres.",
      "Y te diré cuánto lo quieres.",
      "Y te regalaré lo que mereces."
    ],
    "correctIndex": 0
  },
  {
    "id": "R010",
    "prompt": "La que persevera triunfa...",
    "options": [
      "Y con buen maquillaje deslumbra.",
      "Y nunca se asusta.",
      "Y siempre se disculpa."
    ],
    "correctIndex": 0
  },
  {
    "id": "R011",
    "prompt": "A falta de amor...",
    "options": [
      "Un buen rubor.",
      "Un poco de calor.",
      "Un nuevo color."
    ],
    "correctIndex": 0
  },
  {
    "id": "R012",
    "prompt": "De tal madre, tal hija...",
    "options": [
      "Coqueta, dramática y divina.",
      "Puntual y disciplinada.",
      "Tranquila y organizada."
    ],
    "correctIndex": 0
  },
  {
    "id": "R013",
    "prompt": "Sin dinero en la cartera...",
    "options": [
      "Pero divina donde quiera.",
      "Esperando la primavera.",
      "Pero llena la nevera."
    ],
    "correctIndex": 0
  },
  {
    "id": "R014",
    "prompt": "Mucho gloss, poca paciencia...",
    "options": [
      "Y un exceso de presencia.",
      "Y demasiada prudencia.",
      "Y un poquito de inocencia."
    ],
    "correctIndex": 0
  },
  {
    "id": "R015",
    "prompt": "Si la vida se complica...",
    "options": [
      "Un poquito de rubor se aplica.",
      "Una amiga te lo explica.",
      "Una fiesta se planifica."
    ],
    "correctIndex": 0
  },
  {
    "id": "R016",
    "prompt": "La vida es pasajera...",
    "options": [
      "Pero divina hasta que me muera.",
      "Y yo siempre soy sincera.",
      "Así que nadie me espera."
    ],
    "correctIndex": 0
  },
  {
    "id": "R017",
    "prompt": "Si el drama es inevitable...",
    "options": [
      "Que el maquillaje esté impecable.",
      "Que el chisme sea notable.",
      "Que la fiesta sea agradable."
    ],
    "correctIndex": 0
  },
  {
    "id": "R018",
    "prompt": "El chisme se comenta y el gloss se retoca...",
    "options": [
      "Porque calladita no me veo tan hermosa.",
      "Porque la vida es maravillosa.",
      "Porque mi amiga está nerviosa."
    ],
    "correctIndex": 0
  },
  {
    "id": "R019",
    "prompt": "Si de protagonista se trata...",
    "options": [
      "Mi iluminador me delata.",
      "Mi amiga siempre me rescata.",
      "Mi cartera se desbarata."
    ],
    "correctIndex": 0
  },
  {
    "id": "R020",
    "prompt": "Poca estabilidad emocional...",
    "options": [
      "Pero un delineado espectacular.",
      "Pero una agenda fenomenal.",
      "Pero un descanso ideal."
    ],
    "correctIndex": 0
  },
  {
    "id": "R021",
    "prompt": "No sé qué será de mi vida...",
    "options": [
      "Pero por lo menos me veo divina.",
      "Pero siempre estoy dormida.",
      "Pero nunca estoy aburrida."
    ],
    "correctIndex": 0
  }
];
export const REFRANES = Object.freeze(BANK.map((r) => Object.freeze({ ...r, options: Object.freeze([...r.options]) })));
