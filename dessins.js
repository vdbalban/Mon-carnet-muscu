/* Les dessins de l'écran de séance, en SVG : ils disent quoi charger, sans calcul à faire.
   Chaque fonction renvoie du texte SVG pour un cadre de 390 x 170.
   Les couleurs qui changent en mode sombre passent par des variables CSS (var(--...), voir style.css). */

const DISQUES_COULEURS = {25: '#cf1f2b', 20: '#0b4fd6', 15: '#f2f2ef', 10: '#0a7d45', 5: '#ffffff', 2.5: '#cf1f2b', 1.25: '#4b505a'};
const DISQUES_TAILLES = {25: [40, 158], 20: [38, 154], 15: [34, 140], 10: [29, 124], 5: [23, 98], 2.5: [17, 78], 1.25: [12, 58]};

/* Répartit la charge : combien de disques de chaque côté pour arriver à `kg`,
   avec une barre de `barre` kg et les disques disponibles dans la salle. */
function repartir(kg, barre, dispo) {
  let reste = Math.max(0, (kg - barre) / 2);
  const disques = [];
  for (const d of [...dispo].sort((a, b) => b - a)) {
    while (reste >= d - 1e-9 && disques.length < 12) { disques.push(d); reste -= d; }
  }
  return {disques, reste: Math.round(reste * 100) / 100};
}

const cadre = (contenu, titre) =>
  `<svg class="dessin" viewBox="0 0 390 170" role="img" aria-label="${titre}">${contenu}</svg>`;
const rect = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
/* Une tige de métal : claire en haut, foncée en bas. */
const tige = (x, w, h) => rect(x, 85 - h / 2, w, h, '#8b9099') + rect(x, 85 - h / 2, w, h * .27, '#c4c9d0') + rect(x, 85 + h * .22, w, h * .28, '#666b74');
const virgule = n => String(n).replace('.', ',');

function dessinBarre(disques, titre) {
  let s = tige(-600, 720, 11) + rect(104, 65, 15, 40, '#6b7079', 3) + rect(104, 65, 15, 7, '#a3a8b0', 3) + tige(119, 900, 24), x = 119;
  const total = disques.reduce((t, d) => t + DISQUES_TAILLES[d][0] + 2, 0), k = Math.min(1, 236 / Math.max(1, total));
  for (const d of disques) {
    const [w0, h] = DISQUES_TAILLES[d], w = w0 * k, y = 85 - h / 2, clair = d === 5 || d === 15;
    s += rect(x, y, w, h, DISQUES_COULEURS[d], 5) + `<path d="M${x + 5} ${y}h-1a5 5 0 0 0-4 5v${h - 10}a5 5 0 0 0 4 5h1z" fill="#fff" opacity=".3"/>` +
      `<path d="M${x + w - 7} ${y}h2a5 5 0 0 1 5 5v${h - 10}a5 5 0 0 1-5 5h-2z" opacity=".2"/>`;
    if (d >= 5 && w > 17) s += `<text x="${x + w / 2 - 1}" y="91" text-anchor="middle" font-size="${d > 5 ? 17 : 14}" font-weight="800" fill="${clair ? '#10131a' : '#fff'}">${d}</text>`;
    x += w + 2;
  }
  return cadre(s, titre);
}

function unHaltere(x, kg, titre) {
  const h = Math.min(150, 78 + (kg || 10) * 1.5), hp = h * .76, n = kg == null ? '' : virgule(kg);
  const bout = (bx, w, hh, f) => rect(bx, 85 - hh / 2, w, hh, f, w > 20 ? 7 : 4) + rect(bx, 85 - hh / 2 + 3, 4, hh - 6, 'rgba(255,255,255,.22)') + rect(bx + w - 6, 85 - hh / 2 + 3, 6, hh - 6, 'rgba(0,0,0,.3)', 3);
  const nb = tx => `<text x="${tx}" y="91" text-anchor="middle" font-size="${n.length > 3 ? 14 : 18}" font-weight="800" fill="#fff">${n}</text>`;
  return tige(x + 50, 60, 20) + bout(x, 13, hp, 'var(--noir)') + bout(x + 13, 42, h, '#0b4fd6') + nb(x + 34) + bout(x + 105, 42, h, '#0b4fd6') + nb(x + 126) + bout(x + 147, 13, hp, 'var(--noir)');
}
const dessinHalteres = (kg, titre) => cadre(unHaltere(24, kg) + unHaltere(206, kg), titre);
const dessinHaltere = (kg, titre) => cadre(unHaltere(115, kg), titre);

/* Le bloc de poids d'une machine : la goupille est sur la plaque à choisir. */
function dessinMachine(kg, pas, titre) {
  const N = 7, H = 19, s = [rect(192, -2, 6, 174, '#666b74', 3)];
  const avant = kg == null ? 3 : Math.min(4, Math.max(0, Math.ceil(kg / pas) - 1));
  for (let i = 0; i < N; i++) {
    const y = 9 + i * (H + 3), v = kg == null ? null : Math.round((kg + (i - avant) * pas) * 100) / 100, pris = kg != null && i <= avant;
    s.push(rect(97, y, 196, H, pris ? 'var(--plaque)' : 'var(--plaque-vide)', 4));
    if (v != null) s.push(`<text x="195" y="${y + 14.5}" text-anchor="middle" font-size="14" font-weight="700" fill="${pris ? 'var(--plaque-texte)' : 'var(--plaque-vide-texte)'}">${virgule(v)}</text>`);
    if (kg != null && i === avant) s.push(rect(283, y + 6, 44, 8, '#8b9099') + rect(283, y + 6, 44, 2.5, '#c4c9d0') + `<circle cx="338" cy="${y + 10}" r="15" fill="#cf1f2b"/><circle cx="334" cy="${y + 6}" r="6" fill="#fff" opacity=".35"/>`);
  }
  return cadre(s.join(''), titre);
}

const dessinKettlebell = (kg, titre) => cadre(
  '<path d="M163 82C150 40 165 22 195 22s45 18 32 60" fill="none" stroke="#6b7079" stroke-width="15" stroke-linecap="round"/>' +
  '<circle cx="195" cy="106" r="53" fill="#0b4fd6"/><path d="M161 82a42 42 0 0 0-5 44" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".4"/>' + rect(166, 150, 58, 10, 'var(--noir)', 3) +
  `<text x="195" y="117" text-anchor="middle" font-size="30" font-weight="800" fill="#fff">${kg == null ? '' : virgule(kg)}</text>`, titre);

const dessinElastique = titre => cadre(
  '<path d="M70 85C110 20 280 20 320 85C280 150 110 150 70 85Z" fill="none" stroke="#0b4fd6" stroke-width="17"/><path d="M80 78C120 24 270 24 310 78" fill="none" stroke="#fff" stroke-width="4" opacity=".4"/>' +
  rect(46, 58, 20, 54, 'var(--noir)', 9) + rect(324, 58, 20, 54, 'var(--noir)', 9), titre);

/* Les bonshommes : chaque pose est une liste de points. Le corps se dessine en traits épais.
   t = tête, d = dos (épaules puis bassin), b = bras devant, b2 = bras derrière,
   j = jambe devant, j2 = jambe derrière, sol = hauteur du sol (rien : pas de sol), plus = dessin en plus. */
const POSES = {
  planche: {t: [72, 66], d: [[116, 80], [222, 100]], b: [[120, 88], [110, 134], [58, 139]], j: [[222, 100], [336, 130]], sol: 148},
  cote: {t: [88, 48], d: [[116, 72], [208, 104]], b: [[116, 82], [112, 134], [80, 140]], b2: [[120, 68], [126, 36], [128, 4]], j: [[208, 104], [334, 134]], sol: 148},
  pompes: {t: [74, 52], d: [[116, 68], [222, 96]], b: [[120, 76], [118, 108], [112, 139]], b2: [[116, 76], [104, 108], [94, 139]], j: [[222, 96], [336, 132]], sol: 148},
  squat: {t: [212, 26], d: [[200, 58], [158, 96]], b: [[204, 64], [264, 66]], j: [[158, 96], [220, 98], [198, 141]], sol: 148},
  fente: {t: [196, 22], d: [[194, 52], [192, 92]], b: [[194, 58], [174, 78], [190, 92]], j: [[192, 92], [244, 96], [244, 141]], j2: [[192, 92], [166, 134], [118, 140]], sol: 148},
  traction: {t: [195, 40], d: [[195, 66], [195, 104]], b: [[182, 66], [152, 46], [160, 12]], b2: [[208, 66], [238, 46], [230, 12]], j: [[189, 104], [184, 138], [196, 164]], j2: [[201, 104], [204, 136], [216, 158]], plus: '<path d="M-600 10H990" stroke="#8b9099" stroke-width="11"/><path d="M-600 7H990" stroke="#c4c9d0" stroke-width="3"/>', face: 1},
  dips: {t: [195, 22], d: [[195, 50], [195, 92]], b: [[180, 52], [154, 72], [158, 96]], b2: [[210, 52], [236, 72], [232, 96]], j: [[189, 92], [184, 126], [160, 142]], j2: [[201, 92], [206, 128], [186, 148]], plus: rect(40, 96, 132, 11, '#8b9099', 5) + rect(218, 96, 132, 11, '#8b9099', 5) + rect(40, 96, 132, 3, '#c4c9d0', 2) + rect(218, 96, 132, 3, '#c4c9d0', 2), face: 1},
  crunch: {t: [118, 86], d: [[146, 104], [206, 132]], b: [[146, 98], [152, 72], [124, 74]], j: [[206, 132], [252, 90], [282, 141]], sol: 148},
  jambes: {t: [74, 130], d: [[108, 132], [186, 132]], b: [[114, 136], [168, 141]], j: [[186, 132], [270, 62]], sol: 148},
  pont: {t: [84, 132], d: [[116, 130], [190, 96]], b: [[122, 136], [178, 141]], j: [[190, 96], [252, 92], [250, 141]], sol: 148},
  superman: {t: [118, 98], d: [[144, 116], [208, 130]], b: [[142, 112], [58, 88]], j: [[208, 130], [312, 108]], sol: 148},
  saut: {t: [195, 24], d: [[195, 52], [195, 92]], b: [[180, 54], [138, 18]], b2: [[210, 54], [252, 18]], j: [[188, 92], [154, 141]], j2: [[202, 92], [236, 141]], sol: 148, face: 1},
  course: {t: [214, 22], d: [[202, 50], [188, 92]], b: [[204, 58], [226, 82], [252, 66]], b2: [[200, 58], [172, 74], [158, 100]], j: [[188, 92], [232, 98], [220, 141]], j2: [[188, 92], [174, 126], [126, 130]], sol: 148},
  debout: {t: [195, 22], d: [[195, 50], [195, 94]], b: [[178, 52], [164, 82], [170, 108]], b2: [[212, 52], [226, 82], [220, 108]], j: [[188, 94], [184, 141]], j2: [[202, 94], [206, 141]], sol: 148, face: 1}
};
const POSE_DU_MOUVEMENT = {'pousse': 'pompes', 'pousse-incline': 'pompes', 'pousse-haut': 'pompes', 'pousse-serre': 'dips', 'tire-haut': 'traction', 'tire-vers-soi': 'traction', 'squat': 'squat', 'chaise': 'squat',
  'fente': 'fente', 'extension-jambe': 'squat', 'gainage': 'planche', 'crunch': 'crunch', 'rotation': 'crunch', 'jambes': 'jambes', 'pont': 'pont', 'leg-curl': 'pont', 'lombaires': 'superman',
  'saut': 'saut', 'cardio': 'course', 'complet': 'saut', 'kickback-fessier': 'planche', 'prise': 'traction'};

function dessinBonhomme(nom, titre) {
  const p = POSES[nom] || POSES.debout, pts = l => 'M' + l.map(q => q.join(' ')).join('L');
  const trait = (l, c, w) => `<path d="${pts(l)}" stroke="${c}" stroke-width="${w}"/>`;
  const PEAU = '#7d3a20', OMBRE = '#5d2a17';
  const jambe = (l, fonce) => {
    const [a, b] = l.slice(-2), n = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    const debout = u[1] > .75, pied = debout ? [[b[0] - 1, b[1] - 1], [b[0] + (p.face ? 3 : 14), b[1] - 1]] : [[b[0] - u[0] * 3, b[1] - u[1] * 3], [b[0] + u[0] * 5 - u[1] * 3, b[1] + u[1] * 5 + 3]];
    return trait(l, fonce ? 'var(--noir-2)' : 'var(--noir)', 23) + trait(pied, '#fff', 14);
  };
  const [e, h] = p.d, c = .8, m = [e[0] + (h[0] - e[0]) * c, e[1] + (h[1] - e[1]) * c];
  const cou = [[e[0] + (p.t[0] - e[0]) * .15, e[1] + (p.t[1] - e[1]) * .15], p.t];
  return cadre('<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    (p.sol ? rect(-600, p.sol, 1600, 15, '#083a9e') + rect(-600, p.sol, 1600, 10, '#0b4fd6') : '') + (p.plus || '') +
    (p.b2 ? trait(p.b2, p.face ? PEAU : OMBRE, 16) : '') + (p.j2 ? jambe(p.j2, !p.face) : '') + jambe(p.j) +
    trait(cou, PEAU, 17) + trait([m, h], 'var(--noir)', 32) + trait([e, m], '#fff', 35) +
    trait(p.b, PEAU, 17) + trait([p.b[0], [p.b[0][0] + (p.b[1][0] - p.b[0][0]) * .32, p.b[0][1] + (p.b[1][1] - p.b[0][1]) * .32]], '#fff', 22) +
    (p.face ? trait([p.b2[0], [p.b2[0][0] + (p.b2[1][0] - p.b2[0][0]) * .32, p.b2[0][1] + (p.b2[1][1] - p.b2[0][1]) * .32]], '#fff', 22) : '') +
    `<circle cx="${p.t[0]}" cy="${p.t[1]}" r="19" fill="${PEAU}"/><path d="M${p.t[0] - 19} ${p.t[1] - 3}a19 19 0 0 1 38 0q-8 -1 -12 -7q-9 7 -26 7z" fill="#10131a"/></g>`, titre);
}

/* Les petites icônes des listes d'exos. */
const MINI = {
  B: '<path d="M3 24h42" stroke="#6b7079" stroke-width="4"/><rect x="8" y="10" width="6" height="28" rx="2" fill="#0b4fd6"/><rect x="34" y="10" width="6" height="28" rx="2" fill="#0b4fd6"/>',
  D: '<path d="M10 24h28" stroke="#6b7079" stroke-width="5"/><rect x="8" y="12" width="9" height="24" rx="3" fill="#0b4fd6"/><rect x="31" y="12" width="9" height="24" rx="3" fill="#0b4fd6"/><rect x="4" y="17" width="4" height="14" rx="1.5" fill="var(--noir)"/><rect x="40" y="17" width="4" height="14" rx="1.5" fill="var(--noir)"/>',
  M: '<rect x="8" y="7" width="24" height="7" rx="2" fill="var(--noir)"/><rect x="8" y="16" width="24" height="7" rx="2" fill="var(--noir)"/><rect x="8" y="25" width="24" height="7" rx="2" fill="var(--noir)"/><rect x="8" y="34" width="24" height="7" rx="2" fill="#9aa0aa"/><path d="M31 28.5h7" stroke="#6b7079" stroke-width="3.5"/><circle cx="40" cy="28.5" r="4.5" fill="#cf1f2b"/>',
  L: '<path d="M12 4v40M36 4v40" stroke="#9aa0aa" stroke-width="4"/><path d="M2 24h44" stroke="#6b7079" stroke-width="4"/><rect x="3" y="11" width="6" height="26" rx="2" fill="#0b4fd6"/><rect x="39" y="11" width="6" height="26" rx="2" fill="#0b4fd6"/>',
  K: '<path d="M17 20C14 8 18 5 24 5s10 3 7 15" fill="none" stroke="#6b7079" stroke-width="5"/><circle cx="24" cy="29" r="14" fill="#0b4fd6"/>',
  E: '<path d="M7 24C14 8 34 8 41 24C34 40 14 40 7 24Z" fill="none" stroke="#0b4fd6" stroke-width="6"/>',
  C: '<path d="M24 19v11" stroke="#0b4fd6" stroke-width="12" stroke-linecap="round"/><path d="M17 18l-6 11M31 18l6 11" stroke="#7d3a20" stroke-width="4.5" stroke-linecap="round"/><path d="M21 33l-3 10M27 33l3 10" stroke="var(--noir)" stroke-width="6" stroke-linecap="round"/><circle cx="24" cy="8" r="5.5" fill="#7d3a20"/>'
};
MINI.H = MINI.D; MINI.P = MINI.M; MINI.X = MINI.C;
const mini = m => `<svg class="mini" viewBox="0 0 48 48" aria-hidden="true">${MINI[m] || MINI.C}</svg>`;
