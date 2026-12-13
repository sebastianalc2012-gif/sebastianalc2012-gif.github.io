// Cuerpo de frente y espalda con los rangos, e insignias propias.
const BASE = 'M50 28 L44 30 Q34 33 27 37 Q21 40 20 50 L17 70 L13 90 L10 106 L9 116 Q10 122 14 119 L17 108 L22 92 L27 72 L31 60 L34 82 L35 96 Q31 106 31 116 L32 140 L36 158 L34 170 Q33 185 37 200 L36 210 Q34 216 42 216 L45 210 L45 198 Q49 182 46 170 L46 158 L49 130 L50 114 Z';
const HOMBRO = 'M33 35 Q24 36 22 45 L21 54 Q28 52 32 45 L37 37 Z';
const BRAZO = 'M22 56 Q27 52 31 54 L27 72 Q23 75 20 72 Z M19 76 Q23 74 26 76 L18 103 L13 102 Z';
const MITADES = {
  frente: {
    hombros: HOMBRO, brazos: BRAZO, pecho: 'M49 37 L38 37 Q33 42 32 50 Q38 58 49 55 Z',
    abdomen: 'M49 59 L40 61 L40 69 L49 69 Z M49 71 L40 71 L41 79 L49 79 Z M49 81 L41 81 L43 91 L49 95 Z M37 59 L34 57 L36 90 L41 98 L39 84 Z',
    piernas: 'M38 104 Q32 114 33 128 L36 152 Q40 158 44 154 L48 126 L47 112 Z', pantorrillas: 'M36 168 Q33 180 37 196 L41 198 Q45 182 43 168 Z'
  },
  espalda: {
    hombros: HOMBRO, brazos: BRAZO, espalda: 'M49 31 L40 36 L37 43 L49 64 Z M35 47 L48 69 L47 85 L39 89 Q34 70 35 47 Z',
    gluteos: 'M49 96 Q40 92 34 100 Q32 112 40 117 Q47 118 49 112 Z', isquios: 'M35 120 L47 121 L45 154 Q40 158 36 153 Z',
    pantorrillas: 'M35 164 Q32 176 37 188 L41 192 Q46 180 45 164 Q40 160 35 164 Z'
  }
};
const ESPEJO = 'transform="matrix(-1 0 0 1 100 0)"';
const par = (d, attrs) => `<path d="${d}" ${attrs}/><path d="${d}" ${attrs} ${ESPEJO}/>`;

function svgRangos(r) {
  const lado = (nombre) => `<figure><svg viewBox="0 0 100 220" class="atleta" role="img" aria-label="Rangos musculares, vista de ${nombre}">
    <circle cx="50" cy="15" r="11" class="contorno"/>${par(BASE, 'class="contorno"')}
    ${Object.entries(MITADES[nombre]).map(([m, d]) => par(d, `class="musculo" style="fill:${r[m] >= 0 ? RANGOS[r[m]].color : 'var(--piel)'}"`)).join('')}
  </svg><figcaption>${nombre}</figcaption></figure>`;
  return `<div class="mapa">${lado('frente')}${lado('espalda')}</div>`;
}

const FORMAS = ['20,6 34,31 6,31', '8,9 32,9 32,22 20,34 8,22', '20,4 34,20 20,36 6,20', '20,5 35,16 29,33 11,33 5,16', '20,4 33,12 33,28 20,36 7,28 7,12',
  '13,5 27,5 35,13 35,27 27,35 13,35 5,27 5,13', '10,9 30,9 37,17 20,36 3,17', '20,3 25,14 37,15 28,23 31,35 20,29 9,35 12,23 3,15 15,14', '20,4 31,9 36,20 31,31 20,36 9,31 4,20 9,9'];
function insignia(i, clase = '') {
  const c = RANGOS[i].color;
  const alas = i >= 3 ? `<path fill="${c}" opacity=".55" d="M8 18 Q-8 8 -12 6 Q-10 22 0 26 Q4 28 10 27 Z M32 18 Q48 8 52 6 Q50 22 40 26 Q36 28 30 27 Z"/>` : '';
  const corona = i >= 7 ? '<path fill="#f4c542" d="M12 6 L11 -4 L16 1 L20 -6 L24 1 L29 -4 L28 6 Z"/>' : '';
  return `<svg viewBox="-14 -8 68 48" class="insignia ${clase}" aria-hidden="true">${alas}<polygon points="${FORMAS[i]}" fill="${c}" stroke="#fff8" stroke-width="1.5"/>${corona}<path fill="#fff" d="M20 13 L22 19 L28 20 L22 22 L20 28 L18 22 L12 20 L18 19 Z"/></svg>`;
}

// Avatar con aura según la transformación.
function svgAvatar(v) {
  const color = v ? TRANSFORMACIONES[v - 1].color : 'var(--suave)';
  return `<svg viewBox="-20 -10 140 240" class="avatar" role="img" aria-label="Avatar ${v ? 'V' + v : 'inicial'}">
    ${Array.from({ length: v }, (_, i) => `<ellipse class="aura" cx="50" cy="115" rx="${45 + i * 7}" ry="${108 + i * 4}" style="stroke:${color};animation-delay:${i * .4}s"/>`).join('')}
    <circle cx="50" cy="15" r="11" style="fill:${color}"/>${par(BASE, `style="fill:${color}"`)}</svg>`;
}
