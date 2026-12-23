/* Les données du carnet : ce qui est enregistré, comment on le lit, et les calculs faits dessus.
   Rien ici ne touche à l'écran : l'affichage est dans app.js.

   Tout reste dans le téléphone (localStorage), une entrée par séance :
     carnet:seances/<id>  le programme          carnet:encours/<id>  la séance commencée
     carnet:logs/<id>     l'historique          carnet-<nom>         un réglage de l'appli */

const RANGE = 'carnet:';
let seances = {}, encours = {}, logs = {};

/* ---------- Petits outils */
const JOURS = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const echapper = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const arrondi = n => Math.round(n * 100) / 100;
const fr = n => n == null ? '' : String(n).replace('.', ',');
/* « 72,5 » tapé au clavier devient 72.5 ; tout ce qui n'est pas un nombre positif devient null. */
const nombre = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) && v >= 0 ? Math.min(arrondi(v), 2000) : null; };
/* Sans accents ni majuscules, pour comparer deux noms d'exos. */
const simplifier = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const duree = s => s < 60 ? s + '\u00a0s' : Math.floor(s / 60) + '\u00a0min' + (s % 60 ? '\u00a0' + s % 60 : '');
const chrono = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const pluriel = (n, mot, mots) => n + '\u00a0' + (n > 1 ? mots || mot + 's' : mot);
const date = (t, o = {weekday: 'long', day: 'numeric', month: 'long'}) => new Date(t).toLocaleDateString('fr-FR', o);
const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);
const memeJour = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

/* ---------- Lire et écrire */
function reglage(nom, valeur) {
  try {
    if (valeur === undefined) return localStorage.getItem('carnet-' + nom);
    valeur === null ? localStorage.removeItem('carnet-' + nom) : localStorage.setItem('carnet-' + nom, valeur);
  } catch (x) { return null; }
}
/* Renvoie false si le téléphone n'a plus de place. */
function ecrire(chemin, valeur) {
  try {
    valeur == null ? localStorage.removeItem(RANGE + chemin) : localStorage.setItem(RANGE + chemin, JSON.stringify(valeur));
    return true;
  } catch (x) { document.dispatchEvent(new Event('plein')); return false; }
}
function charger() {
  const tout = {seances: {}, encours: {}, logs: {}};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const cle = localStorage.key(i);
      if (!cle.startsWith(RANGE)) continue;
      const [sorte, id] = cle.slice(RANGE.length).split('/');
      if (!tout[sorte] || !id) continue;
      try { tout[sorte][id] = JSON.parse(localStorage.getItem(cle)); if (sorte !== 'encours') tout[sorte][id].id = id; } catch (x) { delete tout[sorte][id]; }
    }
  } catch (x) {}
  ({seances, encours, logs} = tout);
  /* Avant la version 4, « machine prise » cochait une case. On la transforme en vrai remplacement du jour. */
  for (const sid in encours) for (const eid in encours[sid].alt || {}) {
    const e = seances[sid]?.ex.find(x => x.id === eid);
    if (encours[sid].alt[eid] && e?.alt) { (encours[sid].rem ??= {})[eid] ??= remplacant(e, e.alt); }
    delete encours[sid].alt[eid];
  }
}

/* Une photo de tout le carnet, pour pouvoir annuler une suppression. */
function photo() {
  const p = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('carnet')) p[k] = localStorage.getItem(k); }
  return p;
}
function remettre(p) {
  Object.keys(photo()).forEach(k => localStorage.removeItem(k));
  for (const k in p) localStorage.setItem(k, p[k]);
  charger();
}

const listeSeances = () => Object.values(seances).sort((a, b) => (a.j - b.j) || (a.o || 0) - (b.o || 0));
const listeLogs = () => Object.values(logs).sort((a, b) => b.t - a.t);
const enSecondes = e => e?.u === 's';

/* ---------- La base d'exos (exos.js) */
const MATERIEL = {B: 'Barre', D: 'Haltères, un par main', H: 'Un seul haltère', M: 'Machine à goupille', L: 'Machine à disques', P: 'Poulie', K: 'Kettlebell', E: 'Élastique', C: 'Poids du corps', X: 'Accessoire'};
const MATERIEL_COURT = {B: 'barre', D: 'haltères', H: 'haltère', M: 'machine', L: 'machine à disques', P: 'poulie', K: 'kettlebell', E: 'élastique', C: 'sans matériel', X: 'accessoire'};
/* Réglages proposés selon le type : p = polyarticulaire, i = isolation, t = tenue en secondes, c = cardio. */
const TYPES = {p: {s: 3, lo: 8, hi: 12, repos: 120}, i: {s: 3, lo: 10, hi: 15, repos: 75}, t: {s: 3, lo: 30, hi: 45, repos: 45, u: 's'}, c: {s: 1, lo: 600, hi: 1200, repos: 60, u: 's'}};
const PAS = {B: 2.5, D: 2, H: 2, K: 4, M: 5, L: 10, P: 2.5, E: 2.5, C: 2.5, X: 2.5};
const PETITS_MOTS = new Set(['a', 'la', 'le', 'les', 'de', 'du', 'des', 'au', 'aux', 'avec', 'sur', 'en', 'un', 'une', 'et', 'l', 'd', 'ou', 'entre', 'meme', 'exo']);
const motsDe = nom => simplifier(nom).split(' ').filter(m => m && !PETITS_MOTS.has(m)).map(m => m.length > 4 ? m.replace(/(es|s|e)$/, '') : m);
const PAR_NOM = new Map(EXOS.map(x => [simplifier(x.nom), x]));
EXOS.forEach(x => { x.mots = motsDe(x.nom); });
/* Quand le nom dit le matériel, il a raison sur le reste. */
const INDICES = [[/\bhalteres\b/, 'D'], [/\bhaltere\b/, 'H'], [/kettlebell/, 'K'], [/elasti/, 'E'], [/smith|\bguide\b|disques/, 'L'], [/machine|pupitre|panatta/, 'M'], [/poulie|corde\b/, 'P'], [/\bbarre\b/, 'B']];
const COURTS = {'presse': 'Presse à cuisses', 'fly arriere': 'Oiseau machine (reverse pec deck)', 'tirage poulie basse': 'Tirage horizontal (poulie basse)', 'triceps poulie': 'Extension triceps à la corde', 'machine triceps': 'Extension triceps machine'};
const cacheInfos = new Map();

/* Pour n'importe quel nom d'exo, même inventé : matériel (m), mouvement (mv), groupe, type (t).
   Nom exact, sinon le plus ressemblant de la base, sinon les indices du nom. */
function deviner(nom) {
  const n = simplifier(nom);
  if (cacheInfos.has(n)) return cacheInfos.get(n);
  let r = PAR_NOM.get(n) || PAR_NOM.get(simplifier(COURTS[n]));
  if (!r) {
    const mots = motsDe(nom), indice = INDICES.find(([re]) => re.test(n))?.[1];
    let mieux = null, score = 0;
    for (const x of EXOS) {
      const commun = mots.filter(m => x.mots.includes(m)).length;
      if (!commun) continue;
      const sc = 2 * commun / (mots.length + x.mots.length) + (x.mots[0] === mots[0] ? .2 : 0) + (indice === x.m ? .1 : 0);
      if (sc > score) { score = sc; mieux = x; }
    }
    r = score >= .62 ? {...mieux, m: indice && !(indice === 'M' && mieux.m === 'L') ? indice : mieux.m, proche: true} : {m: indice, mv: '', groupe: '', t: 'i'};
  }
  cacheInfos.set(n, r);
  return r;
}
/* Les infos d'un exo du programme : ce que la personne a choisi passe avant ce qu'on devine. */
function infos(e) {
  const b = deviner(e.nom);
  let m = e.m || b.m || (e.duo ? 'D' : e.kg != null ? 'M' : 'C');
  if (!e.m) { if (e.duo && m !== 'K') m = 'D'; else if (m === 'D' && !e.duo) m = 'H'; }
  return {m, mv: b.mv, groupe: e.g || b.groupe, t: b.t};
}
const sansMateriel = m => m === 'C' || m === 'E';

/* Autocomplétion : d'abord les exos déjà dans tes séances, puis la base. */
function mesExos() {
  const r = new Map();
  for (const s of listeSeances()) for (const e of s.ex) { const k = simplifier(e.nom); if (k && !r.has(k)) r.set(k, {nom: e.nom, e, seance: s.titre}); }
  return r;
}
function chercher(texte, garder = () => true) {
  const q = simplifier(texte), mots = q.split(' '), miens = mesExos(), res = [];
  const note = nom => { const n = simplifier(nom); return !mots.every(w => n.includes(w)) ? -1 : n.startsWith(q) ? 0 : n.split(' ').some(w => w.startsWith(mots[0])) ? 1 : 2; };
  for (const x of miens.values()) { const sc = note(x.nom), i = infos(x.e); if (sc >= 0 && garder(i)) res.push({nom: x.nom, sc: sc - .5, i, sous: 'Dans ta séance ' + x.seance}); }
  for (const x of EXOS) { const sc = note(x.nom); if (sc >= 0 && !miens.has(simplifier(x.nom)) && garder(x)) res.push({nom: x.nom, sc, i: x, sous: x.groupe + ', ' + MATERIEL_COURT[x.m]}); }
  return q ? res.sort((a, b) => a.sc - b.sc || a.nom.length - b.nom.length) : res;
}

/* ---------- La séance du jour */
const debuter = sid => encours[sid] ??= {debut: Date.now(), fin: Date.now(), reps: {}};
/* L'exo tel qu'il est fait aujourd'hui : l'exo prévu, ou son remplaçant du jour. */
function duJour(sid, e) {
  const d = encours[sid], r = d?.rem?.[e.id], s = d?.ns?.[e.id] ?? e.s;
  return r ? {...e, ...r, id: e.id, s, alt: '', g: r.g, rem: true, prevu: e.nom} : {...e, s};
}
const repsDe = (sid, e) => Array.from({length: duJour(sid, e).s}, (_, i) => encours[sid]?.reps?.[e.id]?.[i] ?? null);
const nbFaites = (sid, e) => repsDe(sid, e).filter(v => v != null).length;
function avancement(sid) {
  let faites = 0, total = 0;
  for (const e of seances[sid].ex) { faites += nbFaites(sid, e); total += duJour(sid, e).s; }
  for (const f of encours[sid]?.fait || []) { faites += f.reps.length; total += f.reps.length; }
  return {faites, total};
}
/* Le prochain exo pas fini, en repartant du début si besoin. */
function exoSuivant(sid, id) {
  const l = seances[sid].ex, i = l.findIndex(e => e.id === id);
  return [...l.slice(i + 1), ...l.slice(0, Math.max(0, i))].find(e => nbFaites(sid, e) < duJour(sid, e).s) || null;
}
/* Un appui sur une série déjà faite enlève 1 rep, 5 s, ou 1 min pour le cardio. */
const pasRep = e => enSecondes(e) ? (e.hi >= 300 ? 60 : 5) : 1;
const plancher = e => enSecondes(e) ? Math.max(pasRep(e), e.lo - 6 * pasRep(e)) : Math.max(1, e.lo - 4);
const auMax = (e, reps) => reps.length > 0 && reps.every(v => v != null && v >= e.hi);

/* La dernière fois que cet exo a été fait, dans n'importe quelle séance. */
function derniereFois(e, avant = Infinity) {
  const n = simplifier(e.nom);
  for (const l of listeLogs()) if (l.t < avant) for (const x of l.ex)
    if (simplifier(x.nom) === n || (!e.rem && !x.alt && x.id === e.id && !x.rem)) return {...x, t: l.t};
  return null;
}

/* Prépare un remplaçant : ses réglages viennent de ton programme si tu l'as déjà, sinon de la base ;
   sa charge vient de la dernière fois. */
function remplacant(e, nom) {
  const mien = mesExos().get(simplifier(nom))?.e, b = deviner(nom), t = TYPES[b.t] || TYPES.i;
  const r = mien ? {nom: mien.nom, m: mien.m || infos(mien).m, pas: mien.pas, u: mien.u, lo: mien.lo, hi: mien.hi, barre: mien.barre, kg: mien.kg}
    : {nom, m: b.m || 'M', pas: PAS[b.m] || 2.5, u: t.u, lo: t.u === e.u ? e.lo : t.lo, hi: t.u === e.u ? e.hi : t.hi, kg: null};
  const der = derniereFois({nom, rem: true});
  r.kg = der?.kg ?? r.kg ?? (e.alt === nom ? e.altKg : null) ?? null;
  r.duo = r.m === 'D';
  if (r.barre == null) delete r.barre;
  if (r.u == null) delete r.u;
  return r;
}
/* Met en place (ou retire, si nom est null) le remplaçant du jour. Les séries déjà faites restent comptées à part. */
function remplacer(sid, e, nom) {
  const d = debuter(sid), avant = duJour(sid, e), faites = repsDe(sid, e).filter(v => v != null);
  if (faites.length) {
    (d.fait ??= []).push({...ligneLog(avant), reps: faites});
    (d.ns ??= {})[e.id] = Math.max(1, avant.s - faites.length);
    d.reps[e.id] = [];
  }
  d.rem ??= {};
  nom ? d.rem[e.id] = remplacant(e, nom) : delete d.rem[e.id];
  ecrire('encours/' + sid, d);
}
/* Machine prise : des exos du même mouvement, avec un autre matériel. Ceux déjà faits passent devant. */
function proposer(sid, e) {
  const a = duJour(sid, e), i = infos(a), dedans = new Set(seances[sid].ex.map(x => simplifier(duJour(sid, x).nom))), vus = new Set([simplifier(a.nom)]), res = [];
  const ajouter = (nom, m, bonus) => {
    const k = simplifier(nom);
    if (!k || vus.has(k)) return;
    vus.add(k);
    const der = derniereFois({nom, rem: true}), maison = sansMateriel(m);
    res.push({nom, m, der, note: bonus + (der ? 10 : 0) + (m !== i.m ? 3 : 0) + (maison === sansMateriel(i.m) ? 4 : 0) - (dedans.has(k) ? 12 : 0) - (m === 'X' ? 2 : 0)});
  };
  if (e.alt && !encours[sid]?.rem?.[e.id]) ajouter(e.alt, deviner(e.alt).m || 'M', 40);
  if (i.mv) for (const x of EXOS) if (x.mv === i.mv) ajouter(x.nom, x.m, x.t === deviner(a.nom).t ? 1 : 0);
  if (res.length < 4 && i.groupe) for (const x of EXOS) if (x.groupe === i.groupe) ajouter(x.nom, x.m, -6);
  /* On varie : à note égale, pas deux fois de suite le même matériel. */
  const liste = [];
  while (liste.length < 4 && res.length) {
    res.sort((x, y) => y.note - x.note);
    const x = res.shift();
    liste.push(x);
    res.forEach(y => { if (y.m === x.m) y.note -= 2.5; });
  }
  return {liste, groupe: i.groupe, inconnu: !i.mv && !i.groupe};
}

/* ---------- Fin de séance et progrès */
const ligneLog = e => ({id: e.id, nom: e.nom, alt: false, ...(e.rem ? {rem: true} : {}), kg: e.kg ?? null, duo: !!e.duo, ...(enSecondes(e) ? {u: 's'} : {})});
function terminer(sid) {
  const s = seances[sid], d = encours[sid], id = uid(), ex = [...(d.fait || [])];
  const place = new Map(s.ex.map((e, i) => [e.id, i]));
  for (const e of s.ex) if (nbFaites(sid, e)) ex.push({...ligneLog(duJour(sid, e)), reps: repsDe(sid, e)});
  ex.sort((a, b) => place.get(a.id) - place.get(b.id));
  const monter = s.ex.filter(e => !encours[sid].rem?.[e.id] && (e.kg > 0 || sansMateriel(infos(e).m)) && auMax(e, repsDe(sid, e))).map(e => e.id);
  logs[id] = {id, t: d.fin, debut: d.debut, sid, titre: s.titre, c: couleurDe(s), ex};
  ecrire('logs/' + id, logs[id]);
  delete encours[sid];
  ecrire('encours/' + sid, null);
  reglage('depuis', (+reglage('depuis') || 0) + 1);
  return {id, monter};
}
/* La couleur d'une séance : celle choisie, sinon selon sa place dans la semaine. */
const couleurDe = s => s.c ?? Math.max(0, listeSeances().findIndex(x => x.id === s.id)) % 3;
const couleurLog = l => l.c ?? (seances[l.sid] ? couleurDe(seances[l.sid]) : 0);
const poidsSouleve = l => Math.round(l.ex.reduce((t, x) => t + (enSecondes(x) || x.kg == null ? 0 : x.kg * (x.duo ? 2 : 1) * x.reps.reduce((a, b) => a + (b || 0), 0)), 0));
const nbSeries = l => l.ex.reduce((t, x) => t + x.reps.filter(v => v != null).length, 0);
/* Au-delà de 4 h, la séance a sûrement été terminée plus tard : la durée ne veut plus rien dire. */
const dureeSeance = l => { const m = Math.round((l.t - (l.debut || l.t)) / 60000); return m >= 1 && m <= 240 ? (m < 60 ? m + '\u00a0min' : Math.floor(m / 60) + '\u00a0h\u00a0' + String(m % 60).padStart(2, '0')) : ''; };
const recordsDe = l => l.ex.filter(x => {
  if (x.kg == null) return false;
  const n = simplifier(x.nom), avant = listeLogs().filter(o => o.t < l.t).flatMap(o => o.ex).filter(o => simplifier(o.nom) === n && o.kg != null);
  return avant.length > 0 && x.kg > Math.max(...avant.map(o => o.kg));
});
const nbReps = x => Math.max(0, ...x.reps.map(v => v || 0));
/* Formule d'Epley : une estimation, pas une vraie mesure. */
const maxEstime = (kg, reps) => reps === 1 ? kg : Math.round(kg * (1 + reps / 30));

/* L'évolution de chaque exo. Un exo renommé garde son historique grâce à son id. */
function progres() {
  const nomActuel = new Map(Object.values(seances).flatMap(s => s.ex.map(e => [e.id, e.nom]))), r = new Map();
  for (const l of listeLogs().reverse()) for (const x of l.ex) {
    if (!x.reps.some(v => v != null)) continue;
    const nom = !x.alt && !x.rem && nomActuel.get(x.id) || x.nom, k = simplifier(nom);
    if (!r.has(k)) r.set(k, {k, nom, points: []});
    r.get(k).points.push({t: l.t, kg: x.kg, reps: nbReps(x), u: x.u, duo: x.duo});
  }
  for (const p of r.values()) {
    /* On suit la charge ; pour un exo sans charge, on suit les reps ou les secondes. */
    const avecKg = p.points.filter(q => q.kg > 0);
    p.sorte = avecKg.length ? 'kg' : p.points.at(-1).u === 's' ? 's' : 'reps';
    p.points = (p.sorte === 'kg' ? avecKg : p.points).map(q => ({...q, v: p.sorte === 'kg' ? q.kg : q.reps}));
  }
  return r;
}

/* ---------- Sauvegarde : un seul fichier avec tout dedans */
const jours = () => { const t = +reglage('sauvegarde'); return t ? Math.floor((Date.now() - t) / 864e5) : null; };
/* Vert si récente, orange après 7 jours ou 5 séances, rouge après 14 jours, 10 séances, ou jamais. */
function etatSauvegarde() {
  const j = jours(), n = +reglage('depuis') || 0;
  if (j == null) return {c: 'r', court: 'Jamais', texte: 'Pas encore de sauvegarde'};
  const quand = j < 1 ? 'aujourd’hui' : j < 2 ? 'hier' : 'il y a ' + j + ' jours';
  return {c: j >= 14 || n >= 10 ? 'r' : j >= 7 || n >= 5 ? 'o' : 'v', court: majuscule(quand), texte: 'Sauvegardé ' + quand + (n ? ', ' + pluriel(n, 'séance') + ' depuis' : '')};
}
const REGLAGES_GARDES = ['son', 'ecran', 'eau', 'eaumin', 'theme', 'grand', 'barre', 'disques'];
function fichierSauvegarde() {
  const d = new Date(), deux = n => String(n).padStart(2, '0');
  const reglages = Object.fromEntries(REGLAGES_GARDES.map(k => [k, reglage(k)]).filter(([, v]) => v != null));
  return new File([JSON.stringify({app: 'carnet-muscu', v: 2, le: Date.now(), seances, encours, logs, reglages}, null, 1)],
    `carnet-muscu-${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}.json`, {type: 'application/json'});
}
/* Un fichier vient de l'extérieur : on reconstruit chaque valeur une par une au lieu de lui faire confiance. */
function verifier(o) {
  if (o?.app !== 'carnet-muscu' || !o.seances || typeof o.seances !== 'object') return null;
  const n = (v, d, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, ent = (...a) => Math.round(n(...a));
  const kg = v => Number.isFinite(v) && v >= 0 ? Math.min(v, 2000) : null, tx = v => String(v ?? '').slice(0, 200);
  /* Les identifiants vont dans le HTML : lettres, chiffres et tirets seulement. */
  const ident = v => String(v ?? '').replace(/[^\w-]/g, '').slice(0, 60) || 'x';
  const liste = v => (Array.isArray(v) ? v : []).filter(e => e && typeof e === 'object');
  const reps = r => (Array.isArray(r) ? r : []).slice(0, 10).map(v => Number.isFinite(v) ? ent(v, 0, 0, 3600) : null);
  const table = (m, f) => { const r = {}; for (const k in m || {}) if (/^[\w-]{1,60}$/.test(k) && k !== '__proto__' && m[k] != null) r[k] = f(m[k], k); return r; };
  const objets = (m, f) => table(Object.fromEntries(Object.entries(m || {}).filter(([, v]) => v && typeof v === 'object')), f);
  const plus = e => ({...(Object.hasOwn(MATERIEL, e.m) ? {m: e.m} : {}), ...(e.u === 's' ? {u: 's'} : {}), ...(e.barre != null && kg(e.barre) != null ? {barre: kg(e.barre)} : {}), ...(e.g ? {g: tx(e.g)} : {})});
  const bornes = e => ({lo: ent(e.lo, 8, 1, 3600), hi: ent(e.hi, 12, 1, 3600), pas: n(e.pas, 2.5, .1, 100), duo: !!e.duo});
  const lignes = v => liste(v).map(e => ({id: ident(e.id), nom: tx(e.nom), alt: !!e.alt, ...(e.rem ? {rem: true} : {}), kg: kg(e.kg), duo: !!e.duo, ...(e.u === 's' ? {u: 's'} : {}), reps: reps(e.reps)}));
  const couleur = v => Number.isInteger(v) && v >= 0 && v <= 4 ? {c: v} : {};
  const r = {
    le: Number.isFinite(o.le) ? o.le : Date.now(),
    seances: objets(o.seances, (s, id) => ({id, titre: tx(s.titre), j: ent(s.j, 1, 1, 7), o: n(s.o, 0, 0, 9e15), ...couleur(s.c),
      ex: liste(s.ex).map(e => ({id: ident(e.id), nom: tx(e.nom), kg: kg(e.kg), s: ent(e.s, 3, 1, 10), repos: ent(e.repos, 75, 0, 900), alt: tx(e.alt), altKg: kg(e.altKg), ...bornes(e), ...plus(e)}))})),
    encours: objets(o.encours, x => ({debut: n(x.debut, Date.now(), 0, 9e15), fin: n(x.fin, Date.now(), 0, 9e15), reps: objets(x.reps, reps), alt: table(x.alt, v => !!v),
      ns: table(x.ns, v => ent(v, 3, 1, 10)), rem: objets(x.rem, e => ({nom: tx(e.nom), kg: kg(e.kg), ...bornes(e), ...plus(e)})), fait: lignes(x.fait), ...(x.cx ? {cx: ident(x.cx)} : {}), ...(Number.isFinite(x.eau) ? {eau: x.eau} : {})})),
    logs: objets(o.logs, (l, id) => ({id, t: n(l.t, Date.now(), 0, 9e15), ...(Number.isFinite(l.debut) ? {debut: n(l.debut, 0, 0, 9e15)} : {}), sid: ident(l.sid), titre: tx(l.titre), ...couleur(l.c), ...([1, 2, 3].includes(l.res) ? {res: l.res} : {}), ex: lignes(l.ex)})),
    reglages: {}
  };
  const permis = {son: /^[01]$/, ecran: /^[01]$/, eau: /^[01]$/, eaumin: /^\d{1,2}$/, theme: /^(clair|sombre)$/, grand: /^[01]$/, barre: /^\d{1,2}(\.\d)?$/, disques: /^\[[\d.,]{0,40}\]$/};
  for (const k of REGLAGES_GARDES) if (typeof o.reglages?.[k] === 'string' && permis[k].test(o.reglages[k])) r.reglages[k] = o.reglages[k];
  return r;
}
/* Remplace tout le carnet. Si quelque chose casse en route, on remet l'état d'avant. */
function restaurer(o) {
  const avant = photo();
  try {
    Object.keys(avant).filter(k => k.startsWith(RANGE)).forEach(k => localStorage.removeItem(k));
    for (const sorte of ['seances', 'encours', 'logs']) for (const id in o[sorte]) localStorage.setItem(RANGE + sorte + '/' + id, JSON.stringify(o[sorte][id]));
    for (const k in o.reglages) reglage(k, o.reglages[k]);
    charger();
    return true;
  } catch (x) { remettre(avant); return false; }
}

/* ---------- Programme d'exemple : seulement au tout premier lancement, pour montrer l'appli. */
const X = (id, nom, kg, s, lo, hi, repos, alt, o = {}) => ({id, nom, kg, s, lo, hi, repos, alt, altKg: null, pas: 2.5, duo: false, ...o});
const DEPART = {
  haut: {titre: 'Haut du corps', j: 1, o: 1, ex: [
    X('dc', 'Développé couché', 40, 3, 8, 10, 120, ''),
    X('tv', 'Tirage vertical (poulie haute)', 40, 3, 8, 12, 120, ''),
    X('dea', 'Développé épaules haltères assis', 10, 3, 8, 12, 90, '', {duo: true, pas: 2}),
    X('row', 'Rowing haltère un bras', 16, 3, 10, 12, 90, '', {pas: 2}),
    X('lat', 'Élévations latérales haltères', 6, 3, 12, 15, 60, '', {duo: true, pas: 2}),
    X('curl', 'Curl haltères', 10, 2, 10, 12, 60, '', {duo: true, pas: 2}),
    X('tri', 'Extension triceps à la corde', 20, 2, 10, 12, 60, '')]},
  bas: {titre: 'Bas du corps', j: 3, o: 3, ex: [
    X('presse', 'Presse à cuisses', 80, 3, 10, 12, 120, '', {pas: 10}),
    X('rdl', 'Soulevé de terre roumain haltères', 16, 3, 10, 12, 120, '', {duo: true, pas: 2}),
    X('fentes', 'Fentes arrière', 8, 2, 10, 12, 90, '', {duo: true, pas: 2}),
    X('lc', 'Leg curl assis', 25, 3, 12, 15, 75, '', {pas: 5}),
    X('hip', 'Hip thrust barre', 40, 3, 10, 12, 90, '', {pas: 5}),
    X('mol', 'Mollets debout machine', 40, 3, 12, 15, 60, '', {pas: 5}),
    X('planche', 'Gainage (planche)', null, 3, 30, 45, 45, '', {u: 's'})]},
  maison: {titre: 'Full body maison', j: 5, o: 5, ex: [
    X('pompes', 'Pompes', null, 3, 8, 15, 75, ''),
    X('squat', 'Squat au poids du corps', null, 3, 15, 20, 60, ''),
    X('fentesm', 'Fentes au poids du corps', null, 3, 10, 12, 60, ''),
    X('pont', 'Pont fessier', null, 3, 15, 20, 60, ''),
    X('superman', 'Superman', null, 3, 12, 15, 45, ''),
    X('glat', 'Gainage latéral', null, 2, 20, 30, 30, '', {u: 's'}),
    X('mc', 'Mountain climbers', null, 3, 30, 40, 30, '', {u: 's'})]}
};
