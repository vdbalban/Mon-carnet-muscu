/* L'affichage et les gestes.
   Le principe : une variable dit quel écran est ouvert (la pile), une fonction par écran renvoie son HTML,
   et afficher() met ce HTML dans la page. Chaque bouton porte un data-a="nom" : un seul écouteur de clic
   retrouve l'action du même nom dans la liste ACTIONS. */

const $ = id => document.getElementById(id);
const racine = document.documentElement, fenetre = $('fenetre');
let sid = null;                       // la séance choisie
let pile = [{n: 'seance'}];           // les écrans ouverts, le dernier est celui qu'on voit
let brouillon = null;                 // l'exo en cours de réglage
const vueActuelle = () => pile.at(-1);
const seance = () => seances[sid], exoDe = id => seance()?.ex.find(e => e.id === id);
const dansUneFrame = self !== top;    // la page d'essai affiche l'appli dans un cadre
const installee = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/* ---------- Icônes */
const trait = (d, c = 'ic') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  bas: trait('<path d="M5 9l7 7 7-7"/>'), droite: trait('<path d="M9 5l7 7-7 7"/>'), gauche: trait('<path d="M15 5l-7 7 7 7"/>'), haut: trait('<path d="M5 15l7-7 7 7"/>'),
  moins: trait('<path d="M5 12h14"/>'), plus: trait('<path d="M5 12h14M12 5v14"/>'), croix: trait('<path d="M5 5l14 14M19 5L5 19"/>'),
  bouclier: trait('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>', ''),
  reseau: trait('<path d="M3 3l18 18M8.5 15.5a5 5 0 017 0M5 12a10 10 0 014-2.4M19 12a10 10 0 00-5-2.7M12 19h.01"/>', ''),
  tel: trait('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18.5h2"/>', ''),
  points: trait('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', ''), pointsV: trait('<path d="M12 5h.01M12 12h.01M12 19h.01"/>', ''),
  partage: trait('<path d="M8 10H6v11h12V10h-2M12 15V3M8 7l4-4 4 4"/>', ''), ajout: trait('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/>', ''),
  verre: '<svg class="verre" viewBox="0 0 34 34" aria-hidden="true"><path d="M8 13h18l-2 17H10z" fill="#0b4fd6"/><path d="M6 4h22l-3 26H9z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>'
};
const taille = t => t.length > 32 ? ' tres-long' : t.length > 20 ? ' long' : '';
const titre = (t, h = 'h1') => `<${h} class="titre${taille(t)}">${echapper(t)}</${h}>`;
const plageDe = e => enSecondes(e) ? (e.lo === e.hi ? duree(e.hi) : (e.hi >= 60 || e.lo >= 60 ? duree(e.lo) : e.lo) + ' à ' + duree(e.hi)) : (e.lo === e.hi ? e.hi : e.lo + ' à ' + e.hi) + ' reps';
const chargeDe = e => { const m = infos(e).m; return e.kg == null || (e.kg === 0 && sansMateriel(m)) ? (sansMateriel(m) ? (m === 'E' ? 'À l’élastique' : 'Au poids du corps') : m === 'X' ? 'Sans charge' : 'Charge à trouver') : (e.duo ? '2 × ' : '') + fr(e.kg) + ' kg'; };
const repsTexte = x => x.reps.map(v => v == null ? '–' : x.u === 's' ? duree(v) : v).join(' / ');

/* En français, « ? », « ! », « : » et les guillemets ne doivent jamais se retrouver seuls à la ligne :
   on remplace l'espace d'à côté par une espace qui ne se coupe pas. */
function coller(boite) {
  const textes = document.createTreeWalker(boite, NodeFilter.SHOW_TEXT);
  while (textes.nextNode()) { const t = textes.currentNode, v = t.data.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0'); if (v !== t.data) t.data = v; }
}

/* ---------- Réglages de l'appli */
const actif = (nom, defaut) => (reglage(nom) ?? defaut) === '1';
const barreSalle = () => +(reglage('barre') ?? 20);
const disquesSalle = () => { try { const d = JSON.parse(reglage('disques')); if (Array.isArray(d) && d.length) return d.filter(x => DISQUES_TAILLES[x]); } catch (x) {} return [20, 10, 5, 2.5, 1.25]; };
const nuitSysteme = matchMedia('(prefers-color-scheme: dark)');
function apparence() {
  const t = reglage('theme'), nuit = t === 'sombre' || (t !== 'clair' && nuitSysteme.matches);
  racine.toggleAttribute('data-nuit', nuit);
  racine.toggleAttribute('data-grand', actif('grand', '0'));
  couleurBarre();
}
/* La barre du navigateur et la bande de l'heure prennent la couleur de la séance. */
function couleurBarre() { document.querySelector('meta[name=theme-color]').content = getComputedStyle($('app')).getPropertyValue('--field').trim(); }
nuitSysteme.addEventListener('change', apparence);

/* ---------- Messages en bas de l'écran */
let finMessage = 0, avantAction = null;
function dire(texte, ms = 3000, bouton = '', action = '') {
  $('msg').innerHTML = `<span>${echapper(texte)}</span>${bouton ? `<button data-a="${action}">${bouton}</button>` : ''}`;
  $('msg').hidden = false;
  clearTimeout(finMessage);
  finMessage = setTimeout(() => { $('msg').hidden = true; }, ms);
}
/* Avant une suppression : on garde une photo du carnet, et « Annuler » la remet. */
function annulable(texte, faire) { const p = photo(); faire(); avantAction = p; dire(texte, 8000, 'Annuler', 'annuler'); }
document.addEventListener('plein', () => dire('Impossible d’enregistrer sur ce téléphone. Libère un peu de place, puis réessaie.', 9000));

/* ---------- Passer d'un écran à l'autre. Chaque écran a sa place dans l'historique du navigateur :
   le bouton retour d'Android marche donc comme dans une vraie appli. */
function noter(remplacerPlace) { try { history[remplacerPlace ? 'replaceState' : 'pushState']({i: pile.length - 1}, ''); } catch (x) {} }
function aller(n, plus = {}) { fermer(); pile.push({n, ...plus}); noter(); afficher(true); }
function echanger(n, plus = {}) { fermer(); pile[pile.length - 1] = {n, ...plus}; noter(true); afficher(true); }
let attenteRetour = 0;
function retour(fois = 1) {
  fermer();
  fois = Math.min(fois, pile.length - 1);
  if (fois < 1) { if (vueActuelle().n !== 'seance') echanger('seance'); return; }
  const but = pile.length - fois;
  const couper = () => { if (pile.length > but) { pile.length = but; afficher(true); } };
  clearTimeout(attenteRetour);
  try { history.go(-fois); attenteRetour = setTimeout(couper, 250); } catch (x) { couper(); }
}
addEventListener('popstate', ev => {
  clearTimeout(attenteRetour);
  if (fenetre.open) fermer();
  const i = ev.state?.i ?? 0;
  if (i + 1 < pile.length) pile.length = i + 1;
  afficher(true);
});
function onglet(n) {
  if (vueActuelle().n === n) return;
  if (n === 'seance') { pile.length > 1 ? retour(pile.length - 1) : echanger('seance'); return; }
  vueActuelle().n === 'seance' || pile.length === 1 ? aller(n) : pile.length > 2 ? (retour(pile.length - 2), setTimeout(() => echanger(n), 60)) : echanger(n);
}

/* ---------- Dessiner l'écran ouvert */
const SANS_MENU = new Set(['ajouter', 'regler', 'modifier', 'installer', 'tuto', 'fin', 'sauver']);
function afficher(neuf) {
  if (!seances[sid]) sid = seanceDuJour();
  let v = vueActuelle();
  if (v.n === 'exo' && !exoDe(v.e)) v.n = 'seance';
  const surSeance = ['seance', 'exo', 'ajouter', 'regler', 'modifier', 'fin'].includes(v.n) && seance();
  racine.dataset.c = surSeance ? couleurDe(seance()) : v.n === 'log' && logs[v.l] ? couleurLog(logs[v.l]) : 0;
  const focus = document.activeElement?.id, haut = $('vue').scrollTop;
  $('vue').innerHTML = VUES[v.n](v);
  coller($('vue'));
  $('vue').scrollTop = neuf ? 0 : haut;
  if (!neuf && focus && $(focus) && document.activeElement !== $(focus)) $(focus).focus({preventScroll: true});
  $('menu').hidden = SANS_MENU.has(v.n);
  const o = v.n === 'progres' || v.n === 'log' ? 'progres' : v.n === 'reglages' ? 'reglages' : 'seance';
  for (const b of $('menu').children) b.dataset.n === o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  couleurBarre();
  APRES[v.n]?.(v);
  tic();
}
/* À l'ouverture : la séance commencée aujourd'hui, sinon la prochaine de la semaine. */
function seanceDuJour() {
  const l = listeSeances(), j = new Date().getDay() || 7;
  return (l.find(s => encours[s.id] && memeJour(encours[s.id].debut, Date.now())) || l.find(s => s.j >= j) || l[0])?.id ?? null;
}

/* ---------- Le dessin et la légende de la charge */
function illustration(e) {
  const {m, mv} = infos(e), kg = e.kg, barre = e.barre ?? (m === 'B' ? barreSalle() : 0);
  if (m === 'B' || m === 'L') {
    const nom = m === 'B' ? 'la barre' : 'la machine';
    if (kg == null) return [dessinBarre([], 'Barre vide'), 'Charge à trouver, commence léger'];
    if (kg < barre) return [dessinBarre([], 'Barre vide'), `Plus léger que la barre (${fr(barre)} kg)`];
    const {disques, reste} = repartir(kg, barre, disquesSalle());
    const l = disques.length ? disques.map(fr).join(' + ') + ' de chaque côté' + (m === 'B' ? ' de la barre' : '') : m === 'B' ? 'La barre seule, sans disque' : 'La machine à vide';
    return [dessinBarre(disques, `Disques de chaque côté de ${nom} : ${disques.map(fr).join(', ') || 'aucun'}`), l + (reste ? `, il manque ${fr(reste)} kg` : '')];
  }
  if (m === 'D' || m === 'H') return [(m === 'D' ? dessinHalteres : dessinHaltere)(kg, m === 'D' ? 'Deux haltères' : 'Un haltère'), kg == null ? 'Charge à trouver, commence léger' : m === 'D' ? `Un haltère de ${fr(kg)} kg dans chaque main` : `Un seul haltère de ${fr(kg)} kg`];
  if (m === 'K') return [dessinKettlebell(kg, 'Kettlebell'), kg == null ? 'Charge à trouver, commence léger' : `Kettlebell de ${fr(kg)} kg` + (e.duo ? ' dans chaque main' : '')];
  if (m === 'E') return [dessinElastique('Élastique'), kg ? `Élastique de ${fr(kg)} kg` : 'Élastique, choisis la résistance'];
  if ((m === 'M' || m === 'P') && mv !== 'cardio') return [dessinMachine(kg, e.pas || 5, 'Bloc de poids'), kg == null ? 'Charge à trouver, commence léger' : `Goupille sur la plaque ${fr(kg)}`];
  return [dessinBonhomme(mv === 'gainage' && /lat|cote/.test(simplifier(e.nom)) ? 'cote' : POSE_DU_MOUVEMENT[mv] || 'debout', e.nom), kg ? (m === 'C' ? 'Ton poids + ' : 'Avec ') + fr(kg) + ' kg' + (m === 'C' ? ' de lest' : '') : m === 'C' ? 'Au poids du corps, sans matériel' : m === 'X' ? 'Avec l’accessoire, sans charge' : 'À ton rythme'];
}
const avecCharge = e => { const {m, mv} = infos(e); return !(sansMateriel(m) || m === 'X' || mv === 'cardio') || e.kg > 0; };

/* ---------- Les écrans */
const VUES = {
  seance() {
    const l = listeSeances(), s = seance();
    const plus = `<button class="puce plus" data-a="nouvelle" aria-label="Créer une séance">${I.plus}</button>`;
    if (!s) return `<div class="champ"><div class="barre"></div>${titre('Aucune séance')}<p>Crée la première, puis ajoute tes exos.</p></div><div class="plein"><button class="go" data-a="nouvelle">Créer une séance</button><button class="gris" data-a="exemple">Remettre le programme d’exemple</button></div>`;
    const nb = {}, puces = l.map(x => { const j = JOURS[x.j].slice(0, 3), n = nb[j] = (nb[j] || 0) + 1; return `<button class="puce" id="p-${x.id}" data-a="choisir" data-s="${x.id}" aria-pressed="${x.id === sid}" aria-label="${JOURS[x.j]}, ${echapper(x.titre)}">${j}${n > 1 ? ' ' + n : ''}</button>`; }).join('');
    const {faites, total} = avancement(sid), d = encours[sid], commence = faites > 0, ici = d?.cx && nbFaites(sid, exoDe(d.cx) || {id: 0, s: 1}) < (exoDe(d.cx)?.s || 0) ? d.cx : exoSuivant(sid)?.id;
    return `<div class="champ"><div class="pucesr">${puces}${plus}</div>
      <div class="barre" style="margin-top:14px;align-items:flex-end"><div>${titre(s.titre)}<p style="margin-top:6px">${commence ? `${pluriel(faites, 'série')} sur ${total}${memeJour(d.debut, Date.now()) ? '' : ', commencée ' + date(d.debut)}` : s.ex.length ? pluriel(s.ex.length, 'exo') + ', ' + pluriel(total, 'série') : 'Aucun exo pour l’instant'}</p></div><button class="lien" data-a="modifier">Modifier</button></div></div>
      <div class="liste">${s.ex.map(e => { const a = duJour(sid, e), n = nbFaites(sid, e);
        return `<button class="ligne${commence && e.id === ici ? ' ici' : ''}" id="l-${e.id}" data-a="exo" data-e="${e.id}"><span><b>${echapper(a.nom)}</b><small>${chargeDe(a)}${a.rem ? ', à la place de ' + echapper(a.prevu) : ''}</small></span><span class="pts" role="img" aria-label="${n} séries faites sur ${a.s}">${Array.from({length: a.s}, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>${I.droite}</button>`; }).join('')}
      ${s.ex.length ? '' : '<p class="mut" style="padding:24px 20px">Touche « Ajouter un exo » : près de 300 exos sont proposés, et tu peux écrire les tiens.</p>'}</div>
      <div class="bas duo"><button class="gris" data-a="ajouter">Ajouter un exo</button>${commence ? '<button class="go" data-a="terminer">Terminer</button>' : s.ex.length ? '<button class="go" data-a="commencer">Commencer</button>' : ''}</div>`;
  },

  exo(v) {
    const s = seance(), prevu = exoDe(v.e), e = duJour(sid, prevu), reps = repsDe(sid, prevu), {faites, total} = avancement(sid);
    const [dessin, legende] = illustration(e), sec = enSecondes(e), charge = avecCharge(e), i = infos(e);
    const suite = exoSuivant(sid, v.e), der = derniereFois(e), val = fr(e.kg);
    const suiteCarte = suite ? duJour(sid, suite) : null;
    return `<div class="champ exo"><div class="barre"><button class="choix" data-a="ensemble">${echapper(s.titre)} ${I.bas}</button><span>${faites}/${total} séries</span></div>
      ${titre(e.nom)}<div class="plage"><span>${pluriel(e.s, 'série')} de ${plageDe(e)}, repos ${duree(e.repos)}</span>${e.rem ? '' : `<button class="lien" data-a="regler" data-e="${v.e}">Régler</button>`}</div>
      <div class="scene" id="scene">${dessin}</div>
      <div class="charge">${charge
        ? `<label><input class="gros${val.length > 3 ? ' moyen' : ''}" id="kg" inputmode="decimal" autocomplete="off" aria-label="Charge en kg" placeholder="?" value="${val}" style="width:${largeur(val)}"><span class="unite">kg</span></label><div class="duo" style="flex:none"><button class="rond" data-pas="-1" data-quoi="kg" aria-label="Baisser la charge de ${fr(e.pas)} kg">${I.moins}</button><button class="rond" data-pas="1" data-quoi="kg" aria-label="Monter la charge de ${fr(e.pas)} kg">${I.plus}</button></div>`
        : `<div><span class="gros" id="grand">${sec ? e.hi >= 120 ? Math.round(e.hi / 60) : e.hi : e.hi}</span><span class="unite">${sec ? e.hi >= 120 ? 'min' : 's' : 'reps'}</span></div>${i.m === 'C' && !sec ? '<button class="lien" data-a="lester">Ajouter du lest</button>' : ''}`}</div>
      <p class="legende" id="legende">${legende}</p></div>
      <div class="feuille"><div class="series n${e.s}${sec ? ' sec' : ''}" style="grid-template-columns:repeat(${e.s > 5 ? Math.ceil(e.s / 2) : e.s},minmax(0,1fr))">${reps.map((r, n) => `<button class="serie${r != null ? ' on' : ''}" id="s-${n}" data-a="serie" data-i="${n}" aria-label="Série ${n + 1}, ${r == null ? 'à faire' : r + (sec ? ' secondes faites' : ' reps faites')}">${sec ? courte(r ?? e.hi) : r ?? e.hi}</button>`).join('')}</div>
      <div id="info">${infoRepos(e, der)}</div><div id="action"></div>
      <div class="pied">${suiteCarte ? `<button class="suite" data-a="exo" data-e="${suite.id}"><span class="mut">Ensuite</span><b>${echapper(suiteCarte.nom)}</b></button>` : '<span class="suite mut">Dernier exo de la séance</span>'}
      ${e.rem ? '<button class="petit" data-a="revenir">Revenir à l’exo prévu</button>' : `<button class="petit" data-a="prise">${sansMateriel(i.m) || i.m === 'X' ? 'Variante ?' : 'Machine prise ?'}</button>`}</div></div>`;
  },

  ajouter(v) {
    return `<div class="champ"><div class="barre"><span>${echapper(v.pour ? 'Juste pour aujourd’hui' : seance().titre)}</span><button class="fermer" data-a="retour" aria-label="Fermer">${I.croix}</button></div>
      ${titre(v.pour ? 'Remplacer l’exo' : 'Ajouter un exo')}
      <label class="etq" for="nom" style="margin-top:14px">Nom de l’exo</label><input class="saisie" id="nom" autocomplete="off" autocapitalize="sentences" enterkeyhint="search" placeholder="pompes, squat, curl…" value="${echapper(v.q || '')}">
      <div class="duo" style="margin-top:12px" id="filtres"></div></div><div id="trouves" style="flex:1 0 auto"></div><div class="bas" style="position:sticky;bottom:0"><button class="gris" style="width:100%" data-a="libre" id="libre"></button></div>`;
  },

  regler() {
    const b = brouillon, sec = b.u === 's', m = b.m, neuf = !b.id;
    const ligne = (nom, k, val, champ) => `<div class="pas"><span>${nom}</span><button class="rond r2" data-pas="-1" data-quoi="${k}" aria-label="Baisser : ${nom}">${I.moins}</button>${champ ? `<input id="v-${k}" data-champ="${k}" inputmode="decimal" autocomplete="off" aria-label="${nom}" placeholder="?" value="${val}">` : `<output id="v-${k}"${val.length > 6 ? ' class="petitv"' : ''}>${val}</output>`}<button class="rond r2" data-pas="1" data-quoi="${k}" aria-label="Monter : ${nom}">${I.plus}</button></div>`;
    return `<div class="champ"><div class="barre"><button class="choix" data-a="retour">${I.gauche} ${neuf ? 'Changer d’exo' : 'Annuler'}</button>${neuf ? '' : '<button class="lien" data-a="oterExo">Supprimer</button>'}</div>
      ${titre(b.nom)}<p style="margin-top:6px">${b.note || 'Ces réglages valent pour toutes les prochaines séances.'}</p></div>
      <div style="padding:14px 20px 4px;flex:1 0 auto"><div class="feuille" style="padding:0;flex-direction:row;gap:8px">${[['Répétitions', ''], ['Secondes', 's']].map(([t, u]) => `<button class="puce" data-a="unite" data-u="${u}" aria-pressed="${(b.u || '') === u}">${t}</button>`).join('')}</div>
      ${ligne(`Charge${m === 'D' ? ' par haltère' : ''} (kg)`, 'kg', fr(b.kg), true)}${ligne('Séries', 's', String(b.s))}${ligne(sec ? 'Durée minimum' : 'Reps minimum', 'lo', affiche('lo'))}${ligne(sec ? 'Durée maximum' : 'Reps maximum', 'hi', affiche('hi'))}${ligne('Repos', 'repos', affiche('repos'))}
      <button class="ligne" style="padding-inline:0" data-a="plusReglages" aria-expanded="${!!b.ouvert}"><span><b>Plus de réglages</b><small>Nom, matériel, remplaçant habituel</small></span>${b.ouvert ? I.haut : I.bas}</button>
      ${b.ouvert ? `<label class="etq" for="v-nom" style="margin-top:6px">Nom de l’exo</label><input class="saisie" id="v-nom" autocomplete="off" value="${echapper(b.nom)}">
      <div class="pas"><span><label for="v-m">Matériel</label></span><select id="v-m">${Object.entries(MATERIEL).map(([k, t]) => `<option value="${k}"${k === m ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      ${ligne('Un appui sur + ajoute (kg)', 'pas', fr(b.pas), true)}${m === 'B' || m === 'L' ? ligne(m === 'B' ? 'Poids de la barre (kg)' : 'Poids à vide (kg)', 'barre', fr(b.barre ?? (m === 'B' ? barreSalle() : 0)), true) : ''}
      <label class="etq" for="v-alt" style="margin-top:14px">Remplaçant habituel si c’est pris</label><input class="saisie" id="v-alt" list="noms" autocomplete="off" placeholder="Aucun, l’appli propose" value="${echapper(b.alt || '')}"><datalist id="noms"></datalist>` : ''}</div>
      <div class="bas" style="position:sticky;bottom:0"><button class="go" data-a="garderExo">${neuf ? 'Ajouter à la séance' : 'Enregistrer'}</button></div>`;
  },

  modifier(v) {
    const s = seances[v.s], c = couleurDe(s);
    return `<div class="champ"><div class="barre"><span>${v.neuf ? 'Nouvelle séance' : 'Modifier la séance'}</span><button class="fermer" data-a="retour" aria-label="Fermer">${I.croix}</button></div>
      <label class="etq" for="titre">Nom de la séance</label><input class="saisie" id="titre" autocomplete="off" value="${echapper(s.titre)}" maxlength="60"></div>
      <div style="padding:4px 20px;flex:none"><div class="pas"><span><label for="jour">Jour</label></span><select id="jour">${JOURS.slice(1).map((n, i) => `<option value="${i + 1}"${s.j === i + 1 ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="pas" style="border:0"><span>Couleur</span><div class="coul">${['jaune', 'bleu', 'corail', 'vert', 'violet'].map((n, i) => `<button data-a="couleur" data-i="${i}" id="c-${i}" aria-label="${n}" aria-pressed="${c === i}" style="width:38px;height:38px;background:${['#ffcf1a', '#74c5ff', '#ff9a76', '#7ddba3', '#c9b0ff'][i]}"></button>`).join('')}</div></div></div><div class="bande"></div>
      <div class="liste" style="flex:1 0 auto">${s.ex.map((e, i) => `<div class="ligne"><button class="txt" style="text-align:left;min-height:48px" data-a="regler" data-e="${e.id}"><b>${echapper(e.nom)}</b><small>${pluriel(e.s, 'série')}, ${chargeDe(e)}</small></button><div class="outils"><button data-a="deplacer" data-e="${e.id}" data-d="-1" id="h-${e.id}" aria-label="Monter ${echapper(e.nom)} dans la liste"${i ? '' : ' disabled'}>${I.haut}</button><button data-a="deplacer" data-e="${e.id}" data-d="1" id="b-${e.id}" aria-label="Descendre ${echapper(e.nom)}"${i < s.ex.length - 1 ? '' : ' disabled'}>${I.bas}</button></div></div>`).join('')}</div>
      ${s.ex.length ? '<div class="bande"></div>' : ''}<div class="plein duo" style="flex:none;flex-direction:row;gap:8px">${s.ex.length ? '<button class="gris" data-a="dupliquer">Dupliquer</button>' : ''}<button class="gris" data-a="oterSeance">Supprimer la séance</button></div>
      <div class="bas"><button class="go" data-a="${s.ex.length ? 'retour' : 'ajouter'}">${s.ex.length ? 'C’est bon' : 'Ajouter un premier exo'}</button></div>`;
  },

  progres(v) {
    const p = progres(), l = listeLogs(), sv = etatSauvegarde(), n = v.nb || 20;
    const pied = `<div class="bas barre" style="position:sticky;bottom:0"><i class="point ${sv.c}"></i><span class="pt" style="flex:1">${sv.texte}</span><button class="petit" data-a="exporter">Sauvegarder</button></div>`;
    if (!l.length) return `<div class="champ"><div class="barre"></div>${titre('Progrès')}<p style="margin-top:6px">Rien ici pour l’instant.</p></div><div class="plein"><p>Termine une première séance : tu retrouveras ici tes charges, tes records et une courbe par exo.</p></div>${pied}`;
    if (!p.has(v.k)) v.k = [...p.values()].sort((a, b) => (b.sorte === 'kg') - (a.sorte === 'kg') || b.points.length - a.points.length || b.points.at(-1).t - a.points.at(-1).t)[0]?.k;
    const e = p.get(v.k);
    return `${e ? courbe(e, p) : ''}<div class="liste" style="flex:none"><h2 class="sect">Séances passées</h2>${l.slice(0, n).map(x => `<button class="ligne" data-a="log" data-l="${x.id}"><i class="tranche" data-c="${couleurLog(x)}"></i><span class="txt"><b>${echapper(x.titre)}</b><small>${majuscule(date(x.t))}</small></span><span class="pt">${pluriel(nbSeries(x), 'série')}</span>${I.droite}</button>`).join('')}</div>
      ${l.length > n ? '<button class="seul" data-a="plusDeSeances">Voir plus de séances</button>' : ''}<div style="flex:1"></div>${pied}`;
  },

  log(v) {
    const l = logs[v.l];
    if (!l) return VUES.progres({});
    const r = new Set(recordsDe(l).map(x => x.nom)), d = dureeSeance(l), kg = poidsSouleve(l);
    return `<div class="champ"><div class="barre"><button class="choix" data-a="retour">${I.gauche} Progrès</button><button class="lien" data-a="oterLog">Supprimer</button></div>${titre(l.titre)}<p style="margin-top:6px">${majuscule(date(l.t))}${d ? ', ' + d : ''}</p></div>
      <div class="chiffres"><div><span class="pt mut">Soulevé</span><b>${kg ? kg.toLocaleString('fr-FR') + ' kg' : 'Au poids du corps'}</b></div><div><span class="pt mut">${l.res ? 'Ressenti' : 'Séries'}</span><b>${l.res ? RESSENTIS[l.res - 1] : nbSeries(l)}</b></div></div>
      <div class="liste" style="flex:none">${l.ex.map(x => `<div class="ligne"><span><b>${echapper(x.nom)}</b><small>${repsTexte(x)}</small></span>${r.has(x.nom) ? '<span class="etiq m">Record</span>' : ''}<b style="flex:none">${x.kg == null ? '' : (x.duo ? '2 × ' : '') + fr(x.kg) + ' kg'}</b></div>`).join('')}</div><div class="plein" style="flex:none"><button class="gris" data-a="image" data-l="${l.id}">Créer l’image à partager</button></div>`;
  },

  fin(v) {
    const l = logs[v.l];
    if (!l) return VUES.seance();
    const d = dureeSeance(l), kg = poidsSouleve(l), r = recordsDe(l), sv = etatSauvegarde(), s = seances[l.sid];
    const stat = (n, t) => `<div><span class="pt mut">${t}</span><b>${n}</b></div>`;
    const monter = v.monter.map(id => s?.ex.find(e => e.id === id)).filter(Boolean);
    return `<div class="champ"><div class="barre"><button class="lien" data-a="reprendre">Reprendre la séance</button></div>${titre('Séance finie')}<p style="margin-top:6px">${echapper(l.titre)}, ${date(l.t)}</p></div>
      <div class="chiffres"${d ? ' style="grid-template-columns:1.4fr .8fr 1fr"' : ''}>${stat(kg ? kg.toLocaleString('fr-FR') + ' kg' : nbReps({reps: [l.ex.reduce((t, x) => t + (x.u === 's' ? 0 : x.reps.reduce((a, b) => a + (b || 0), 0)), 0)]}) + ' reps', kg ? 'Soulevé' : 'En tout')}${stat(nbSeries(l), 'Séries')}${d ? stat(d, 'Durée') : ''}</div>
      ${r.length ? `<div class="plein" style="flex:none;gap:4px;padding-bottom:6px"><h2 style="font-size:1.06rem">${r.length > 1 ? 'Nouveaux records' : 'Nouveau record'}</h2>${r.map(x => `<div class="barre" style="min-height:36px"><span>${echapper(x.nom)}</span><b>${(x.duo ? '2 × ' : '') + fr(x.kg)} kg</b></div>`).join('')}</div>` : ''}
      ${monter.length ? `<h2 class="sect">Tu as tout réussi, tu montes la prochaine fois ?</h2><div class="liste" style="flex:none">${monter.map(e => { const m = montee(e), fait = v.fait?.[e.id]; return `<div class="ligne"><span><b>${echapper(e.nom)}</b><small>${fait ? 'C’est noté pour la prochaine fois' : m.texte}</small></span><button class="petit" id="m-${e.id}" data-a="monter" data-e="${e.id}">${fait ? 'Annuler' : 'Monter'}</button></div>`; }).join('')}</div>` : ''}
      <div class="plein"><div><p class="etq">Comment c’était, dans l’ensemble ?</p><div class="feuille" style="padding:0;flex-direction:row;gap:8px">${RESSENTIS.map((t, i) => `<button class="puce" id="r-${i}" data-a="ressenti" data-i="${i + 1}" aria-pressed="${l.res === i + 1}">${t}</button>`).join('')}</div></div>
      ${sv.c === 'v' ? '' : `<div class="barre"><i class="point ${sv.c}"></i><span class="pt" style="flex:1">${sv.texte}</span><button class="petit" data-a="exporter">Sauvegarder</button></div>`}
      <div class="fond"><button class="gris" data-a="image" data-l="${l.id}">Créer l’image à partager</button><button class="go" data-a="retour">C’est fini</button></div></div>`;
  },

  reglages() {
    const sv = etatSauvegarde();
    const inter = (k, nom, d) => `<button class="inter" role="switch" id="i-${k}" data-a="bascule" data-k="${k}" data-d="${d}" aria-checked="${actif(k, d)}" aria-label="${nom}"></button>`;
    const li = (nom, sous, droite) => `<div class="ligne"><span><b style="font-weight:600">${nom}</b>${sous ? `<small>${sous}</small>` : ''}</span>${droite}</div>`;
    const lien = (nom, valeur, a) => `<button class="ligne" data-a="${a}"><span><b style="font-weight:600">${nom}</b></span><span class="mut">${valeur}</span>${I.droite}</button>`;
    const choix = (id, nom, opts, v) => `<div class="ligne pas" style="border-bottom:1px solid var(--line)"><span><label for="${id}">${nom}</label></span><select id="${id}">${opts.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
    return `<div class="champ" style="padding-top:26px">${titre('Réglages')}</div>
      ${blocEau()}
      <div class="liste" style="flex:none">${li('Son de fin de repos', '', inter('son', 'Son de fin de repos', '1'))}${li('Écran toujours allumé', 'Plus pratique, mais use la batterie', inter('ecran', 'Écran toujours allumé', '0'))}${lien('Barre et disques de ma salle', fr(barreSalle()) + ' kg', 'salle')}</div><div class="bande"></div>
      <div class="liste" style="flex:none">${choix('theme', 'Clair ou sombre', [['', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']], reglage('theme') || '')}${choix('grand', 'Taille du texte', [['0', 'Normale'], ['1', 'Grande']], reglage('grand') || '0')}</div><div class="bande"></div>
      <div class="liste" style="flex:none">${lien('Sauvegarde', `<i class="point ${sv.c}" style="display:inline-block;margin-right:8px"></i>${sv.court}`, 'sauver')}${installee ? '' : lien('Installer l’appli', '', 'installer')}${lien('Revoir le tuto', '', 'tuto')}</div>
      <p class="pt mut" style="padding:20px">Mon carnet muscu, version 4. Rien n’est envoyé sur internet : tes séances restent dans ce téléphone.</p>`;
  },

  sauver() {
    const sv = etatSauvegarde(), n = Object.keys(logs).length;
    return `<div class="champ"><div class="barre"><button class="choix" data-a="retour">${I.gauche} Réglages</button></div>${titre('Sauvegarde')}<p style="margin-top:6px"><i class="point ${sv.c}" style="display:inline-block;margin-right:8px"></i>${sv.texte}</p></div>
      <div class="plein"><p>Le fichier contient ton programme, ton historique${n ? ' (' + pluriel(n, 'séance') + ')' : ''} et tes réglages. Si tu changes de téléphone ou si tu supprimes l’appli, c’est lui qui te rend tout.</p><p>Garde-en plusieurs, à deux endroits différents : dans Fichiers et dans un message à toi-même, par exemple.</p>
      <div class="col"><button class="go" data-a="exporter">Sauvegarder maintenant</button><button class="gris" data-a="choisirFichier">Remettre une sauvegarde</button></div><input type="file" id="fichier" accept=".json,application/json" hidden>
      <div class="fond"><button class="seul" data-a="zero">Vider le carnet et repartir de zéro</button></div></div>`;
  },

  installer: () => vueInstaller(),
  tuto: v => vueTuto(v)
};

/* Le rappel pour boire : le même bloc dans les réglages et dans le tuto. */
function blocEau() {
  const eau = actif('eau', '0');
  return `<div class="boxeau${eau ? ' on' : ''}"><div class="barre">${I.verre}<span style="flex:1"><b>Rappel pour boire</b><small class="mut" style="display:block;font-size:.94rem">Pendant ton repos, jamais en pleine série</small></span><button class="inter" role="switch" id="i-eau" data-a="bascule" data-k="eau" data-d="0" aria-checked="${eau}" aria-label="Rappel pour boire"></button></div>
    ${eau ? `<div class="pas"><span>Toutes les</span><button class="rond r2" data-pas="-1" data-quoi="eaumin" aria-label="Enlever 5 minutes">${I.moins}</button><output id="v-eaumin">${reglage('eaumin') || 15} min</output><button class="rond r2" data-pas="1" data-quoi="eaumin" aria-label="Ajouter 5 minutes">${I.plus}</button></div>` : ''}</div>`;
}

/* Largeur du champ de la charge : il suit le nombre de chiffres. */
const largeur = v => `calc(${Math.max(1, v.replace(',', '').length) * .63 + (v.includes(',') ? .3 : 0)}em + 4px)`;
const courte = s => s < 60 ? s + '\u00a0s' : s % 60 ? Math.floor(s / 60) + '’' + String(s % 60).padStart(2, '0') : s / 60 + '\u00a0min';
const RESSENTIS = ['Facile', 'Bien', 'Dur'];
function montee(e) {
  if (e.kg > 0 && avecCharge(e)) return {k: 'kg', de: e.kg, a: arrondi(e.kg + (e.pas || 2.5)), texte: `${fr(e.kg)} → ${fr(arrondi(e.kg + (e.pas || 2.5)))} kg`};
  const p = enSecondes(e) ? pasRep(e) : 2;
  return {k: 'hi', de: e.hi, a: e.hi + p, texte: `${enSecondes(e) ? duree(e.hi) : e.hi} → ${enSecondes(e) ? duree(e.hi + p) : e.hi + p + ' reps'}`};
}

/* La courbe d'un exo, dessinée à la main en SVG. */
function courbe(e, p) {
  const P = e.points.slice(-24), v = P.map(q => q.v), min = Math.min(...v), max = Math.max(...v), W = 390, H = 180, un = P.length === 1;
  const x = i => un ? W / 2 : 24 + i * (W - 48 - 12) / (P.length - 1), y = a => max === min ? 90 : 124 - (a - min) * 76 / (max - min);
  const u = {kg: ' kg', s: ' s', reps: ' reps'}[e.sorte], ecart = arrondi(P.at(-1).v - P[0].v), jour = t => date(t, {day: 'numeric', month: 'short'});
  const pts = P.map((q, i) => x(i).toFixed(1) + ',' + y(q.v).toFixed(1)), rec = e.points.reduce((a, b) => b.v > a.v || (b.v === a.v && b.reps > a.reps) ? b : a);
  const options = [...p.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map(o => `<option value="${echapper(o.k)}"${o.k === e.k ? ' selected' : ''}>${echapper(o.nom)}</option>`).join('');
  const est = e.sorte === 'kg' && rec.u !== 's' ? Math.max(...e.points.filter(q => q.reps > 0 && q.reps <= 15).map(q => maxEstime(q.kg, q.reps)), 0) : 0;
  return `<div class="champ"><div class="barre"><label class="choix" style="position:relative;max-width:100%"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${echapper(e.nom)}</span>${I.bas}<select id="quel" aria-label="Choisir un exo" style="position:absolute;inset:0;opacity:0;width:100%;height:100%">${options}</select></label></div>
    <p class="titre" style="font-size:3.4rem;margin:2px 0 6px">${un || !ecart ? fr(P.at(-1).v) + u : (ecart > 0 ? '+' : ecart < 0 ? '−' : '') + fr(Math.abs(ecart)) + u}</p><p>${un ? 'Encore une séance et ta courbe commence' : `${ecart ? '' : 'comme au début, '}depuis le ${date(P[0].t, {day: 'numeric', month: 'long'})}, en ${P.length} séances`}</p>
    <svg class="courbe" viewBox="0 0 ${W} ${H}" role="img" aria-label="${echapper(e.nom)} : de ${fr(P[0].v)}${u} à ${fr(P.at(-1).v)}${u}">${un ? '' : `<path d="M${pts.join('L')}L${x(P.length - 1)},${H}L24,${H}Z" fill="currentColor" opacity=".1"/><polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`}
    ${P.map((q, i) => i === P.length - 1 ? `<circle cx="${x(i)}" cy="${y(q.v)}" r="10" fill="#0b4fd6" stroke="#fff" stroke-width="4"/>` : P.length < 16 ? `<circle cx="${x(i)}" cy="${y(q.v)}" r="5.5" fill="currentColor"/>` : '').join('')}
    ${un ? '' : `<text x="24" y="${P.slice(1, 3).some(q => q.v > P[0].v) ? y(P[0].v) + 25 : Math.max(18, y(P[0].v) - 16)}" font-size="16" font-weight="700">${fr(P[0].v)}${u}</text><text x="${W - 24}" y="${Math.max(20, y(P.at(-1).v) - 20)}" text-anchor="end" font-size="20" font-weight="800">${fr(P.at(-1).v)}${u}</text><text x="24" y="170" font-size="14" font-weight="500">${jour(P[0].t)}</text><text x="${W - 24}" y="170" text-anchor="end" font-size="14" font-weight="500">${jour(P.at(-1).t)}</text>`}</svg></div>
    <div class="chiffres"><div><span class="pt mut">Record</span><b>${e.sorte === 'kg' ? (rec.duo ? '2 × ' : '') + fr(rec.kg) + ' kg' : fr(rec.v) + u}</b></div>${est ? `<div><span class="pt mut">Maximum, estimation</span><b>${rec.duo ? '2 × ' : ''}${fr(est)} kg</b></div>` : `<div><span class="pt mut">Séances</span><b>${e.points.length}</b></div>`}</div>`;
}

/* ---------- Ce qui se branche après l'affichage de certains écrans */
const APRES = {
  exo(v) { const d = encours[sid]; if (d && d.cx !== v.e) { d.cx = v.e; ecrire('encours/' + sid, d); } bloc(); },
  ajouter(v) { trouver(v); },
  regler() { if ($('noms')) $('noms').innerHTML = EXOS.map(x => `<option value="${echapper(x.nom)}">`).join(''); }
};

/* La recherche d'exos : la liste se met à jour à chaque lettre. */
function trouver(v) {
  const q = (v.q || '').trim(), lieu = v.lieu || 'Tout';
  const garder = i => (lieu === 'Tout' || (lieu === 'Maison') === sansMateriel(i.m)) && (!v.groupe || q || i.groupe === v.groupe);
  const r = chercher(q, garder);
  $('filtres').innerHTML = ['Tout', 'Salle', 'Maison'].map(n => `<button class="puce" data-a="lieu" data-l="${n}" aria-pressed="${lieu === n}">${n}</button>`).join('');
  let g = '';
  $('trouves').innerHTML = r.slice(0, q ? 40 : 400).map(x => {
    const mien = x.sous.startsWith('Dans ta'), entete = q ? '' : mien ? 'Déjà dans tes séances' : x.i.groupe, h = entete && entete !== g ? `<h2 class="sect">${g = entete}</h2>` : '';
    return `${h}<button class="ligne" data-a="prendre" data-nom="${echapper(x.nom)}">${mini(x.i.m)}<span class="txt"><b>${echapper(x.nom)}</b><small>${echapper(mien || q ? x.sous : majuscule(MATERIEL_COURT[x.i.m]))}</small></span>${sansMateriel(x.i.m) ? '<span class="etiq m">Maison</span>' : ''}</button>`;
  }).join('') || '<p class="mut" style="padding:20px">Aucun exo de la liste ne correspond. Ajoute le tien avec le bouton en dessous.</p>';
  $('libre').textContent = q ? `Créer « ${q} »` : 'Écris un nom pour créer ton exo';
  $('libre').disabled = !q;
}

/* ---------- Repos et effort. On garde l'heure de fin, pas un compte à rebours :
   le temps reste juste même si le téléphone s'est mis en veille entre-temps. */
let repos = {fin: 0, total: 1, sonne: true}, effort = null, son = null, verrou = null, eauVue = false;
const resteRepos = () => Math.ceil((repos.fin - Date.now()) / 1000);
function reposer(s, depuis = Date.now()) {
  if (!s) return;
  repos = {fin: depuis + s * 1000, total: s, sonne: false};
  reglage('minuteur', repos.fin); reglage('repostotal', s);
  eauVue = false;
  preparerSon(); veiller();
}
function arreterRepos() { repos = {fin: 0, total: 1, sonne: true}; reglage('minuteur', 0); veiller(); }
/* Le navigateur n'autorise le son qu'après un appui : on le prépare à ce moment-là. */
function preparerSon() { try { son ??= new (window.AudioContext || window.webkitAudioContext)(); son.resume(); } catch (x) {} }
function sonner() {
  if (!actif('son', '1')) return;
  try { for (const t of [0, .25, .5]) { const o = son.createOscillator(), g = son.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(son.destination); o.start(son.currentTime + t); o.stop(son.currentTime + t + .15); } } catch (x) {}
}
/* Écran allumé pendant le repos et l'effort (sinon le bip ne part pas), ou tout le temps si c'est choisi. */
async function veiller() {
  const besoin = !document.hidden && (actif('ecran', '0') || repos.fin > Date.now() || effort);
  try { if (besoin) { if (!verrou || verrou.released) verrou = await navigator.wakeLock?.request('screen'); } else if (verrou) { const v = verrou; verrou = null; await v.release(); } } catch (x) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { veiller(); tic(); } });

function tic() {
  if (effort && effort.fin <= Date.now()) {
    const f = effort; effort = null; reglage('effort', null);
    sonner(); valider(f.s, f.e, f.i, null, f.fin);
    return;
  }
  const r = resteRepos();
  if (!repos.sonne && r <= 0) {
    repos.sonne = true;
    if (r > -3) sonner();
    arreterRepos();
  }
  const surExo = vueActuelle().n === 'exo';
  if (surExo) bloc();
  const t = effort ? Math.ceil((effort.fin - Date.now()) / 1000) : r;
  $('mini').hidden = surExo || t <= 0 || ['tuto', 'installer'].includes(vueActuelle().n);
  if (!$('mini').hidden) $('mini').innerHTML = `<span>${effort ? 'Série en cours' : 'Repos'}</span><b>${chrono(t)}</b>`;
}
setInterval(tic, 250);

/* Le gros bouton de l'écran d'exo : valider, chrono du repos, chrono de l'effort, ou exo suivant.
   On ne réécrit le HTML que si l'état a changé, sinon seulement le temps. */
function bloc() {
  const v = vueActuelle(), boite = $('action');
  if (!boite) return;
  const e = duJour(sid, exoDe(v.e)), reps = repsDe(sid, exoDe(v.e)), libre = reps.findIndex(r => r == null), r = resteRepos(), suite = libre < 0 ? exoSuivant(sid, v.e) : null;
  const ici = effort && effort.s === sid && effort.e === v.e, etat = ici ? 'effort' : r > 0 ? 'repos' + (libre < 0) : 'pret' + libre;
  const t = ici ? Math.max(0, Math.ceil((effort.fin - Date.now()) / 1000)) : r;
  if (boite.dataset.etat !== etat) {
    boite.dataset.etat = etat;
    const apres = suite ? `<button data-a="exo" data-e="${suite.id}">Exo suivant</button>` : '<button data-a="terminer">Terminer</button>';
    boite.innerHTML = ici ? `<div class="temps"><i></i><b role="timer"></b><button data-a="stopEffort">J’arrête là</button></div>`
      : r > 0 ? `<div class="temps"><i></i><b role="timer"></b>${libre < 0 ? apres : '<button data-a="rab">+30 s</button><button data-a="passer">Passer</button>'}</div>`
      : libre >= 0 ? `<button class="go" data-a="${enSecondes(e) ? 'lancer' : 'validerSerie'}">${enSecondes(e) ? 'Démarrer' : 'Valider'} la série ${libre + 1}</button>`
      : suite ? `<button class="go" data-a="exo" data-e="${suite.id}">Exercice suivant</button>` : '<button class="go" data-a="terminer">Terminer la séance</button>';
    if ($('info')) $('info').innerHTML = infoRepos(e, derniereFois(e));
  }
  if (ici || r > 0) {
    boite.querySelector('b').textContent = chrono(t);
    boite.querySelector('i').style.width = Math.min(100, t / (ici ? effort.total : repos.total) * 100) + '%';
  }
}
/* Sous les séries : le rappel pour boire pendant le repos, sinon la dernière fois. */
function infoRepos(e, der) {
  const d = encours[sid];
  if (actif('eau', '0') && !eauVue && resteRepos() > 0 && d && Date.now() - (d.eau || d.debut) >= (+reglage('eaumin') || 15) * 60000)
    return `<div class="eau">${I.verre}<b>Bois un peu d’eau</b><button data-a="bu">C’est fait</button></div>`;
  if (!e.rem && auMax(e, repsDe(sid, e))) return `<p class="pt"><b>Tout réussi</b> <span class="mut">: tu pourras monter la prochaine fois.</span></p>`;
  if (der) return `<p class="pt mut">Dernière fois : ${der.kg == null ? '' : (der.duo ? '2 × ' : '') + fr(der.kg) + ' kg, '}${repsTexte(der)}</p>`;
  return `<p class="pt mut">${nbFaites(sid, exoDe(vueActuelle().e) || e) ? (enSecondes(e) ? 'Tenu moins longtemps ?' : 'Fait moins de reps ?') + ' Touche la série pour corriger.' : 'Première fois sur cet exo.'}</p>`;
}

/* Note une série. Sans valeur donnée, on compte le maximum prévu, puis le repos démarre. */
function valider(s, id, i, valeur, depuis) {
  const prevu = seances[s]?.ex.find(e => e.id === id);
  if (!prevu) return;
  const e = duJour(s, prevu), d = debuter(s), r = repsDe(s, prevu);
  if (r[i] == null) reposer(e.repos, depuis);
  r[i] = valeur ?? e.hi;
  d.reps[id] = r; d.fin = Math.max(d.fin, depuis || Date.now()); d.cx = id;
  ecrire('encours/' + s, d);
  /* L'effort peut finir pendant qu'on tape ailleurs dans l'appli : dans ce cas on ne redessine rien. */
  if (['exo', 'seance'].includes(vueActuelle().n)) afficher();
}

/* ---------- Les − et +. Un appui long répète. */
const affiche = k => { const b = brouillon, v = b[k]; return k === 'repos' || (b.u === 's' && (k === 'lo' || k === 'hi')) ? duree(v) : fr(v); };
const BORNES = {kg: [0, 2000], s: [1, 10], lo: [1, 3600], hi: [1, 3600], repos: [0, 900], pas: [.25, 100], barre: [0, 300]};
function ajuster(quoi, sens) {
  if (quoi === 'eaumin') { const v = Math.min(60, Math.max(5, (+reglage('eaumin') || 15) + 5 * sens)); reglage('eaumin', v); $('v-eaumin').textContent = v + ' min'; return; }
  if (quoi === 'salle') { const v = Math.min(30, Math.max(5, barreSalle() + 1 * sens)); reglage('barre', v); $('v-salle').textContent = fr(v) + ' kg'; return; }
  if (vueActuelle().n === 'exo') { const e = duJour(sid, exoDe(vueActuelle().e)); changerCharge(arrondi(Math.max(0, (e.kg ?? 0) + sens * (e.pas || 2.5)))); return; }
  const b = brouillon, sec = b.u === 's', long = sec && b.hi >= 300, [min, max] = BORNES[quoi];
  const p = {kg: b.pas || 2.5, s: 1, lo: long ? 60 : sec ? 5 : 1, hi: long ? 60 : sec ? 5 : 1, repos: 15, pas: b.pas < 1 || (b.pas === 1 && sens < 0) ? .25 : b.pas < 5 || (b.pas === 5 && sens < 0) ? .5 : 5, barre: 1}[quoi];
  b[quoi] = Math.min(max, Math.max(sec && quoi !== 's' && quoi !== 'kg' && quoi !== 'repos' ? Math.max(min, p) : min, arrondi((b[quoi] ?? (quoi === 'barre' && b.m === 'B' ? barreSalle() : 0)) + sens * p)));
  /* Le minimum ne dépasse jamais le maximum : l'autre suit. */
  if (quoi === 'lo' && b.lo > b.hi) b.hi = b.lo;
  if (quoi === 'hi' && b.hi < b.lo) b.lo = b.hi;
  for (const k of quoi === 'lo' || quoi === 'hi' ? ['lo', 'hi'] : [quoi]) { const x = $('v-' + k); if (x) x.tagName === 'INPUT' ? x.value = fr(b[k]) : x.textContent = affiche(k); }
}
/* Change la charge de l'exo ouvert et redessine seulement ce qui bouge. */
function changerCharge(kg) {
  const id = vueActuelle().e, e = exoDe(id), r = encours[sid]?.rem?.[id];
  if (r) { r.kg = kg; ecrire('encours/' + sid, encours[sid]); } else { e.kg = kg; ecrire('seances/' + sid, seance()); }
  const a = duJour(sid, e), [dessin, legende] = illustration(a), v = fr(kg), i = $('kg');
  $('scene').innerHTML = dessin; $('legende').textContent = legende;
  if (i && document.activeElement !== i) i.value = v;
  if (i) { i.style.width = largeur(i.value); i.classList.toggle('moyen', i.value.length > 3); }
}
let appui = 0, repete = false;
document.addEventListener('pointerdown', ev => {
  const b = ev.target.closest('[data-pas]');
  if (!b || ev.button) return;
  repete = false;
  let ms = 260;
  const encore = () => { repete = true; ajuster(b.dataset.quoi, +b.dataset.pas); ms = Math.max(60, ms * .88); appui = setTimeout(encore, ms); };
  appui = setTimeout(encore, 450);
});
for (const t of ['pointerup', 'pointercancel', 'blur', 'contextmenu']) addEventListener(t, () => clearTimeout(appui));

/* ---------- Fenêtre du bas */
function ouvrir(html) { fenetre.innerHTML = html; coller(fenetre); if (!fenetre.open) fenetre.showModal(); fenetre.scrollTop = 0; }
function fermer() { if (fenetre.open) fenetre.close(); }
fenetre.addEventListener('click', ev => { if (ev.target === fenetre) fermer(); });
fenetre.addEventListener('close', () => { if (fenetre.dataset.relire) { delete fenetre.dataset.relire; afficher(); } });

let choixPrise = 0;
function fenetrePrise() {
  const e = exoDe(vueActuelle().e), p = proposer(sid, e), maison = sansMateriel(infos(duJour(sid, e)).m);
  if (p.inconnu) {
    const groupes = [...new Set(EXOS.map(x => x.groupe))];
    return ouvrir(`${titre('C’est pour quel muscle ?', 'h2')}<p class="mut">Tu as créé cet exo toi-même. Réponds une fois, l’appli s’en souviendra.</p><div class="props" style="flex-flow:row wrap;margin-inline:0;gap:8px">${groupes.map(g => `<button class="gris" style="flex:1 0 40%" data-a="muscle" data-g="${echapper(g)}">${echapper(g)}</button>`).join('')}</div><button class="seul" data-a="fermer" style="margin-top:8px">Annuler</button>`);
  }
  choixPrise = Math.min(choixPrise, Math.max(0, p.liste.length - 1));
  ouvrir(`${titre(maison ? 'Essaie plutôt ça' : 'Fais plutôt ça', 'h2')}<p class="mut">Même muscle${infos(e).mv ? ', même mouvement' : ''}. Juste pour aujourd’hui, ton programme ne change pas.</p>
    <div class="props">${p.liste.map((x, i) => `<button class="prop" data-a="viser" data-i="${i}" data-nom="${echapper(x.nom)}" aria-pressed="${i === choixPrise}">${mini(x.m)}<span><b>${echapper(x.nom)}</b><small>${x.der ? 'Dernière fois : ' + (x.der.kg == null ? repsTexte(x.der) : (x.der.duo ? '2 × ' : '') + fr(x.der.kg) + ' kg') : sansMateriel(x.m) ? (x.m === 'E' ? 'À l’élastique' : 'Au poids du corps') : 'Jamais fait, charge à trouver'}</small></span></button>`).join('')}</div>
    <button class="choix" style="width:100%;justify-content:space-between;min-height:52px;font-size:1rem" data-a="tousLesExos" data-g="${echapper(p.groupe)}">Voir tous les exos${p.groupe ? ' : ' + echapper(p.groupe.toLowerCase()) : ''} ${I.droite}</button>
    <button class="go" data-a="faireCetExo">Faire cet exo</button><button class="seul" data-a="fermer">${maison ? 'Garder l’exo prévu' : 'Attendre la machine'}</button>`);
}
function fenetreSalle() {
  const d = disquesSalle();
  fenetre.dataset.relire = 1;
  ouvrir(`${titre('Barre et disques', 'h2')}<p class="mut">L’appli s’en sert pour dire quels disques mettre de chaque côté.</p>
    <div class="pas"><span>Poids de la barre</span><button class="rond r2" data-pas="-1" data-quoi="salle" aria-label="Barre plus légère">${I.moins}</button><output id="v-salle">${fr(barreSalle())} kg</output><button class="rond r2" data-pas="1" data-quoi="salle" aria-label="Barre plus lourde">${I.plus}</button></div>
    <p class="etq" style="margin-top:16px">Disques disponibles (kg)</p><div class="feuille" style="padding:0;flex-flow:row wrap;gap:8px">${[25, 20, 15, 10, 5, 2.5, 1.25].map(x => `<button class="puce" data-a="disque" data-d="${x}" aria-pressed="${d.includes(x)}">${fr(x)}</button>`).join('')}</div><button class="go" style="margin-top:20px" data-a="fermer">C’est bon</button>`);
}

/* Prépare le réglage d'un exo : repris de ton programme si tu l'as déjà, sinon proposé par la base. */
function preparer(nom) {
  const mien = mesExos().get(simplifier(nom)), b = deviner(nom), t = TYPES[b.t] || TYPES.i, m = b.m || 'M';
  brouillon = mien ? {...mien.e, id: null, nom: mien.nom, m: infos(mien.e).m, note: `Réglages repris de ta séance ${echapper(mien.seance)}.`}
    : {nom, m, kg: null, ...t, pas: PAS[m] || 2.5, alt: '', altKg: null, note: b.m && !b.proche ? 'Réglages proposés, change-les si besoin.' : 'Règle ton exo comme tu veux.', ouvert: !b.m};
}

/* ---------- Tous les boutons */
const ACTIONS = {
  fermer, retour: () => retour(), onglet: b => onglet(b.dataset.n),
  annuler() { if (!avantAction) return; remettre(avantAction); avantAction = null; $('msg').hidden = true; if (vueActuelle().n === 'fin') return retour(); afficher(); },

  choisir(b) { sid = b.dataset.s; afficher(true); },
  ensemble() { retour(pile.length - 1); },
  exo(b) { vueActuelle().n === 'exo' ? echanger('exo', {e: b.dataset.e}) : aller('exo', {e: b.dataset.e}); },
  commencer() { aller('exo', {e: exoSuivant(sid)?.id || seance().ex[0].id}); },
  retourExo() { const s = effort?.s || sid; const e = effort?.e || encours[s]?.cx; sid = s; if (e && exoDe(e)) pile.at(-2)?.n === 'exo' ? retour() : aller('exo', {e}); },

  serie(b) {
    const v = vueActuelle(), e = duJour(sid, exoDe(v.e)), i = +b.dataset.i, r = repsDe(sid, exoDe(v.e)), p = pasRep(e);
    if (r[i] == null) return valider(sid, v.e, i);
    r[i] = r[i] - p >= plancher(e) ? r[i] - p : null;
    encours[sid].reps[v.e] = r; ecrire('encours/' + sid, encours[sid]); afficher();
  },
  validerSerie() { const v = vueActuelle(), i = repsDe(sid, exoDe(v.e)).findIndex(r => r == null); if (i >= 0) valider(sid, v.e, i); },
  lancer() {
    const v = vueActuelle(), e = duJour(sid, exoDe(v.e)), i = repsDe(sid, exoDe(v.e)).findIndex(r => r == null);
    arreterRepos(); preparerSon();
    effort = {s: sid, e: v.e, i, fin: Date.now() + e.hi * 1000, total: e.hi};
    reglage('effort', JSON.stringify(effort)); veiller(); tic();
  },
  stopEffort() {
    const f = effort, e = duJour(f.s, seances[f.s].ex.find(x => x.id === f.e)), fait = f.total - Math.ceil((f.fin - Date.now()) / 1000);
    effort = null; reglage('effort', null);
    /* Moins de 3 secondes : c'était un appui par erreur, on ne note rien. */
    fait < 3 ? afficher() : valider(f.s, f.e, f.i, Math.min(e.hi, fait));
  },
  rab() { repos.fin += 30000; repos.total = Math.max(repos.total, resteRepos()); reglage('minuteur', repos.fin); tic(); },
  passer() { arreterRepos(); tic(); },
  bu() { encours[sid].eau = Date.now(); eauVue = true; ecrire('encours/' + sid, encours[sid]); const e = duJour(sid, exoDe(vueActuelle().e)); $('info').innerHTML = infoRepos(e, derniereFois(e)); },
  lester() { changerCharge(exoDe(vueActuelle().e).pas || 2.5); afficher(); },

  prise() { choixPrise = 0; fenetrePrise(); },
  viser(b) { choixPrise = +b.dataset.i; for (const x of fenetre.querySelectorAll('.prop')) x.setAttribute('aria-pressed', x === b); },
  muscle(b) { exoDe(vueActuelle().e).g = b.dataset.g; ecrire('seances/' + sid, seance()); fenetrePrise(); },
  faireCetExo() { const nom = fenetre.querySelector('[aria-pressed=true]').dataset.nom; remplacer(sid, exoDe(vueActuelle().e), nom); fermer(); afficher(true); },
  tousLesExos(b) { aller('ajouter', {pour: vueActuelle().e, groupe: b.dataset.g}); },
  revenir() { remplacer(sid, exoDe(vueActuelle().e), null); afficher(true); },

  ajouter() { vueActuelle().n === 'modifier' ? echanger('ajouter', {}) : aller('ajouter'); },
  lieu(b) { const v = vueActuelle(); v.lieu = b.dataset.l; trouver(v); },
  prendre(b) { const v = vueActuelle(); if (v.pour) { remplacer(sid, exoDe(v.pour), b.dataset.nom); return retour(); } preparer(b.dataset.nom); aller('regler'); },
  libre() { const v = vueActuelle(), nom = v.q.trim(); ACTIONS.prendre({dataset: {nom}}); },

  regler(b) { const e = exoDe(b.dataset.e); brouillon = {...e, m: infos(e).m}; aller('regler'); },
  unite(b) { const u = b.dataset.u; if ((brouillon.u || '') === u) return; brouillon.u = u || undefined; Object.assign(brouillon, u ? {lo: 30, hi: 45} : {lo: 8, hi: 12}); afficher(); },
  plusReglages() { brouillon.ouvert = !brouillon.ouvert; afficher(); },
  garderExo() {
    const b = brouillon, neuf = !b.id, e = neuf ? {id: uid()} : exoDe(b.id);
    const alt = (b.alt || '').trim();
    Object.assign(e, {nom: b.nom.trim() || 'Mon exo', kg: b.kg, s: b.s, lo: b.lo, hi: b.hi, repos: b.repos, pas: b.pas, m: b.m, duo: b.m === 'D' || (b.m === 'K' && !!b.duo), alt, altKg: alt === e.alt ? e.altKg ?? null : null});
    b.u === 's' ? e.u = 's' : delete e.u;
    b.barre != null && (b.m === 'B' || b.m === 'L') ? e.barre = b.barre : delete e.barre;
    if (b.g) e.g = b.g;
    if (neuf) seance().ex.push(e);
    ecrire('seances/' + sid, seance());
    if (neuf) { retour(2); dire(`${e.nom} est dans ta séance`); } else retour();
  },
  oterExo() { const id = brouillon.id, nom = brouillon.nom; annulable(`${nom} supprimé`, () => { seance().ex = seance().ex.filter(e => e.id !== id); ecrire('seances/' + sid, seance()); }); retour(pile.at(-2)?.n === 'exo' && pile.length > 2 ? 2 : 1); },

  nouvelle() { const id = uid(), libres = [1, 2, 3, 4, 5, 6, 7].find(j => !Object.values(seances).some(s => s.j === j)); seances[id] = {id, titre: 'Ma séance', j: libres || 1, o: Date.now(), ex: []}; seances[id].c = Object.keys(seances).length % 5; ecrire('seances/' + id, seances[id]); sid = id; aller('modifier', {s: id, neuf: true}); },
  exemple() { for (const id in DEPART) { seances[id] = {id, ...structuredClone(DEPART[id])}; ecrire('seances/' + id, seances[id]); } afficher(true); },
  modifier() { aller('modifier', {s: sid}); },
  couleur(b) { seance().c = +b.dataset.i; ecrire('seances/' + sid, seance()); afficher(); },
  deplacer(b) { const l = seance().ex, i = l.findIndex(e => e.id === b.dataset.e), j = i + +b.dataset.d; [l[i], l[j]] = [l[j], l[i]]; ecrire('seances/' + sid, seance()); afficher(); },
  dupliquer() { const s = seance(), id = uid(); seances[id] = {...structuredClone(s), id, titre: s.titre + ' (copie)', o: Date.now(), ex: s.ex.map(e => ({...structuredClone(e), id: uid()}))}; ecrire('seances/' + id, seances[id]); sid = id; echanger('modifier', {s: id}); dire('Séance dupliquée, change son nom ou son jour'); },
  oterSeance() { const s = seance(); annulable(`${s.titre} supprimée`, () => { delete seances[s.id]; delete encours[s.id]; ecrire('seances/' + s.id, null); ecrire('encours/' + s.id, null); }); sid = seanceDuJour(); retour(); },

  terminer() {
    const {faites, total} = avancement(sid);
    if (faites < total) return ouvrir(`${titre('Terminer maintenant ?', 'h2')}<p class="mut">Il reste ${pluriel(total - faites, 'série')} à faire. Ce qui est fait sera gardé.</p><button class="go" style="margin-top:18px" data-a="terminerVraiment">Terminer la séance</button><button class="seul" data-a="fermer">Continuer</button>`);
    ACTIONS.terminerVraiment();
  },
  terminerVraiment() { avantAction = photo(); const r = terminer(sid); effort = null; reglage('effort', null); arreterRepos(); const v = {l: r.id, monter: r.monter}; vueActuelle().n === 'exo' ? echanger('fin', v) : aller('fin', v); },
  reprendre() { if (avantAction) { remettre(avantAction); avantAction = null; } retour(); },
  monter(b) {
    const v = vueActuelle(), l = logs[v.l], s = seances[l.sid], e = s.ex.find(x => x.id === b.dataset.e);
    v.fait ??= {};
    if (v.fait[e.id]) { e[v.fait[e.id].k] = v.fait[e.id].de; delete v.fait[e.id]; } else { const m = montee(e); v.fait[e.id] = m; e[m.k] = m.a; }
    ecrire('seances/' + s.id, s); afficher();
  },
  ressenti(b) { const l = logs[vueActuelle().l], i = +b.dataset.i; l.res === i ? delete l.res : l.res = i; ecrire('logs/' + l.id, l); afficher(); },

  log(b) { aller('log', {l: b.dataset.l}); },
  plusDeSeances() { const v = vueActuelle(); v.nb = (v.nb || 20) + 40; afficher(); },
  oterLog() { const id = vueActuelle().l; annulable('Séance supprimée de l’historique', () => { delete logs[id]; ecrire('logs/' + id, null); }); retour(); },

  bascule(b) { const k = b.dataset.k; reglage(k, actif(k, b.dataset.d) ? '0' : '1'); if (k === 'son' && actif('son', '1')) { preparerSon(); sonner(); } veiller(); afficher(); },
  salle: fenetreSalle,
  disque(b) { const x = +b.dataset.d, d = disquesSalle(), n = d.includes(x) ? d.filter(y => y !== x) : [...d, x]; if (!n.length) return; reglage('disques', JSON.stringify(n.sort((a, c) => c - a))); b.setAttribute('aria-pressed', n.includes(x)); },
  sauver() { aller('sauver'); }, installer() { aller('installer'); }, tuto() { aller('tuto', {i: 0}); },

  async exporter() {
    const f = fichierSauvegarde();
    if (dansUneFrame) return dire('Sur la page d’essai, le fichier ne peut pas sortir. Dans la vraie appli, il part dans Fichiers ou en message.', 8000);
    try {
      if (navigator.canShare?.({files: [f]})) await navigator.share({files: [f]});
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    } catch (x) { if (x.name !== 'AbortError') dire('La sauvegarde n’a pas marché. Réessaie.'); return; }
    reglage('sauvegarde', Date.now()); reglage('depuis', 0);
    afficher(); dire('Sauvegarde faite');
  },
  choisirFichier() { $('fichier').click(); },
  remettreFichier() { const o = aRemettre; aRemettre = null; const p = photo(), ok = restaurer(o); fermer(); sid = seanceDuJour(); apparence(); afficher(); if (ok) { avantAction = p; dire('Sauvegarde remise en place', 8000, 'Annuler', 'annuler'); } else dire('Ça n’a pas marché. Tes données sont intactes.', 8000); },
  zero() { ouvrir(`${titre('Tout effacer ?', 'h2')}<p class="mut">Tes séances et ton historique disparaissent de ce téléphone. Sauvegarde d’abord si tu veux pouvoir revenir en arrière plus tard.</p><button class="gris" style="width:100%;margin-top:18px" data-a="zeroVraiment">Tout effacer</button><button class="seul" data-a="fermer">Ne rien effacer</button>`); },
  zeroVraiment() { fermer(); annulable('Carnet vidé', () => { for (const sorte of ['seances', 'encours', 'logs']) for (const id in {seances, encours, logs}[sorte]) ecrire(sorte + '/' + id, null); charger(); sid = null; arreterRepos(); }); afficher(); },

  image: b => fenetreImage(logs[b.dataset.l]), envoyerImage,
  installerVraiment, finInstaller() { reglage('installe', 1); premierPas(); },
  tutoSuite() { const v = vueActuelle(); v.i < tutoPages().length - 1 ? (v.i++, afficher(true)) : ACTIONS.tutoFin(); },
  tutoFin() { reglage('tuto4', 1); pile.length > 1 ? retour() : echanger('seance'); }
};
document.addEventListener('click', ev => {
  const p = ev.target.closest('[data-pas]');
  if (p) { if (!repete) ajuster(p.dataset.quoi, +p.dataset.pas); repete = false; return; }
  const b = ev.target.closest('[data-a]');
  if (b && !b.disabled) ACTIONS[b.dataset.a](b);
});

/* ---------- Les champs qu'on remplit */
let aRemettre = null;
document.addEventListener('input', ev => {
  const x = ev.target, v = vueActuelle();
  if (x.id === 'nom') { v.q = x.value; trouver(v); }
  if (x.id === 'kg') { x.style.width = largeur(x.value); const k = nombre(x.value); if (k != null || !x.value.trim()) changerCharge(k); }
  if (x.id === 'titre') { const s = seances[v.s]; s.titre = x.value.trim() || 'Ma séance'; ecrire('seances/' + s.id, s); }
  if (x.dataset.champ) { const k = nombre(x.value); if (k != null || x.dataset.champ === 'kg') brouillon[x.dataset.champ] = x.dataset.champ === 'pas' ? k || 2.5 : k; }
  if (x.id === 'v-nom') brouillon.nom = x.value;
  if (x.id === 'v-alt') brouillon.alt = x.value;
});
document.addEventListener('change', async ev => {
  const x = ev.target;
  if (x.id === 'jour') { const s = seance(); s.j = +x.value; ecrire('seances/' + s.id, s); }
  if (x.id === 'theme') { reglage('theme', x.value || null); apparence(); }
  if (x.id === 'grand') { reglage('grand', x.value); apparence(); }
  if (x.id === 'quel') { vueActuelle().k = x.value; afficher(); }
  if (x.id === 'v-m') { const avant = PAS[brouillon.m]; brouillon.m = x.value; if (brouillon.pas === avant) brouillon.pas = PAS[x.value]; delete brouillon.barre; afficher(); }
  if (x.id === 'fichier' && x.files[0]) {
    let o = null;
    try { o = verifier(JSON.parse(await x.files[0].text())); } catch (e) {}
    x.value = '';
    if (!o) return ouvrir(`${titre('Fichier non reconnu', 'h2')}<p class="mut">Ce fichier n’est pas une sauvegarde du carnet. Rien n’a changé.</p><button class="go" style="margin-top:18px" data-a="choisirFichier">Choisir un autre fichier</button><button class="seul" data-a="fermer">Fermer</button>`);
    aRemettre = o;
    ouvrir(`${titre('Remettre cette sauvegarde ?', 'h2')}<p class="mut">Elle date du ${date(o.le)} : ${pluriel(Object.keys(o.seances).length, 'séance')} au programme, ${Object.keys(o.logs).length} dans l’historique. Elle remplace tout ce qu’il y a dans le carnet.</p><button class="go" style="margin-top:18px" data-a="remettreFichier">Tout remplacer</button><button class="seul" data-a="fermer">Annuler</button>`);
  }
});
document.addEventListener('focusin', ev => { if (ev.target.id === 'kg' || ev.target.dataset?.champ) setTimeout(() => ev.target.select?.(), 0); });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input')) ev.target.blur(); });

/* ---------- L'image à partager, dessinée dans un canvas de 1080 x 1350 */
let imagePrete = null;
async function fenetreImage(l) {
  const c = await dessinerImage(l), blob = await new Promise(r => c.toBlob(r, 'image/png'));
  imagePrete = new File([blob], 'ma-seance.png', {type: 'image/png'});
  const url = URL.createObjectURL(blob);
  ouvrir(`<img class="apercu" src="${url}" alt="Image de ta séance ${echapper(l.titre)}"><button class="go" data-a="envoyerImage">Partager</button><button class="seul" data-a="fermer">Fermer</button>`);
  fenetre.addEventListener('close', () => URL.revokeObjectURL(url), {once: true});
}
async function envoyerImage() {
  if (dansUneFrame) return dire('Le partage ne marche pas sur la page d’essai. Garde le doigt sur l’image pour l’enregistrer.', 7000);
  try {
    if (navigator.canShare?.({files: [imagePrete]})) await navigator.share({files: [imagePrete]});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(imagePrete); a.download = imagePrete.name; a.click(); }
  } catch (x) { if (x.name !== 'AbortError') dire('Le partage n’a pas marché. Réessaie.'); }
}
async function dessinerImage(l) {
  try { await document.fonts.load('800 100px Archivo'); } catch (x) {}
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1350, P = 76;
  const fond = ['#ffcf1a', '#74c5ff', '#ff9a76', '#7ddba3', '#c9b0ff'][couleurLog(l)], ENCRE = '#10131a';
  const police = (t, p = 500) => { g.font = `${p} ${t}px Archivo, Arial, sans-serif`; };
  const texte = (s, x, y, t, p, col = ENCRE, a = 'left') => { police(t, p); g.fillStyle = col; g.textAlign = a; g.fillText(s, x, y); };
  /* Réduit la taille jusqu'à ce que le texte tienne. */
  const ajuste = (s, x, y, t, p, large, col, a) => { police(t, p); while (g.measureText(s).width > large && t > 20) police(t -= 2, p); texte(s, x, y, t, p, col, a); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = fond; g.fillRect(0, 0, W, 800);
  texte(majuscule(date(l.t)), P, 108, 40, 600);
  ajuste(l.titre, P - 4, 232, 118, 800, W - 2 * P);
  const exos = l.ex.filter(x => x.reps.some(v => v)), rec = new Set(recordsDe(l).map(x => x.nom));
  const vedette = [...exos].sort((a, b) => rec.has(b.nom) - rec.has(a.nom) || (b.kg || 0) * (b.duo ? 2 : 1) - (a.kg || 0) * (a.duo ? 2 : 1))[0];
  if (vedette) dessinerSVG(g, illustration({pas: 5, ...vedette, id: null})[0], 0, 290, W / 390);
  const kg = poidsSouleve(l), d = dureeSeance(l), reps = l.ex.reduce((t, x) => t + (x.u === 's' ? 0 : x.reps.reduce((a, b) => a + (b || 0), 0)), 0);
  const stats = [[kg ? kg.toLocaleString('fr-FR') + ' kg' : reps + ' reps', kg ? 'soulevés' : 'en tout'], [String(nbSeries(l)), 'séries'], ...(d ? [[d, 'de séance']] : [])];
  stats.forEach(([n, t], i) => { const x = P + [0, 430, 660][i]; ajuste(n, x, 912, 76, 800, [400, 200, 344][i]); texte(t, x, 962, 34, 500, '#4b505a'); });
  const ordre = [...exos].sort((a, b) => rec.has(b.nom) - rec.has(a.nom)).slice(0, 4);
  ordre.forEach((x, i) => {
    const y = 1048 + i * 56, v = x.kg == null ? repsTexte(x) : (x.duo ? '2 × ' : '') + fr(x.kg) + ' kg';
    police(38, 800); const lv = Math.min(360, g.measureText(v).width);
    ajuste(x.nom + (rec.has(x.nom) ? ', record' : ''), P, y, 38, 500, W - 2 * P - lv - 40); ajuste(v, W - P, y, 38, 800, 360, ENCRE, 'right');
  });
  texte('Mon carnet muscu', P, 1300, 34, 700, '#0b4fd6');
  return c;
}
/* Recopie un de nos dessins SVG dans le canvas : rectangles, ronds, tracés et textes. */
function dessinerSVG(g, svg, dx, dy, k) {
  const doc = new DOMParser().parseFromString(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement;
  const fixe = {'--noir': '#10131a', '--noir-2': '#2b313d', '--plaque': '#10131a', '--plaque-texte': '#fff', '--plaque-vide': 'rgba(255,255,255,.72)', '--plaque-vide-texte': '#10131a'};
  const couleur = c => c?.startsWith('var(') ? fixe[c.slice(4, -1)] : c, n = (x, a, d = 0) => +(x.getAttribute(a) ?? d);
  const suivre = (x, herite) => {
    const s = {...herite};
    for (const a of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) if (x.hasAttribute(a)) s[a] = x.getAttribute(a);
    g.save(); g.globalAlpha *= n(x, 'opacity', 1);
    let p = null;
    if (x.tagName === 'rect') { p = new Path2D(); p.roundRect ? p.roundRect(n(x, 'x'), n(x, 'y'), n(x, 'width'), n(x, 'height'), n(x, 'rx')) : p.rect(n(x, 'x'), n(x, 'y'), n(x, 'width'), n(x, 'height')); }
    if (x.tagName === 'circle') { p = new Path2D(); p.arc(n(x, 'cx'), n(x, 'cy'), n(x, 'r'), 0, 7); }
    if (x.tagName === 'path') p = new Path2D(x.getAttribute('d'));
    if (p) {
      if (s.fill !== 'none') { g.fillStyle = couleur(s.fill) || '#000'; g.fill(p); }
      if (s.stroke) { g.strokeStyle = couleur(s.stroke); g.lineWidth = +s['stroke-width'] || 1; g.lineCap = s['stroke-linecap'] || 'butt'; g.lineJoin = s['stroke-linejoin'] || 'miter'; g.stroke(p); }
    }
    if (x.tagName === 'text') { g.font = `${x.getAttribute('font-weight')} ${x.getAttribute('font-size')}px Archivo, Arial, sans-serif`; g.fillStyle = couleur(s.fill); g.textAlign = x.getAttribute('text-anchor') === 'middle' ? 'center' : 'left'; g.fillText(x.textContent, n(x, 'x'), n(x, 'y')); }
    for (const f of x.children) suivre(f, s);
    g.restore();
  };
  g.save(); g.beginPath(); g.rect(0, dy - 60, 1080, 800 - dy + 60); g.clip(); g.translate(dx, dy); g.scale(k, k);
  suivre(doc, {});
  g.restore();
}

/* ---------- Installation. Android, Chrome et Edge donnent un vrai bouton ; ailleurs, on montre le geste. */
let invite = null;
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); invite = ev; if (vueActuelle().n === 'installer') afficher(); });
addEventListener('appinstalled', () => { invite = null; if (vueActuelle().n === 'installer') { dire('C’est installé. Ouvre le carnet avec sa nouvelle icône.', 9000); ACTIONS.finInstaller(); } });
const ua = navigator.userAgent, iPhone = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua), firefox = /Firefox|FxiOS/.test(ua), safariMac = !iPhone && /Mac/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
async function installerVraiment() { if (!invite) return; const i = invite; invite = null; i.prompt(); const r = await i.userChoice; if (r.outcome !== 'accepted') afficher(); }
function vueInstaller() {
  const vide = n => '<i></i>'.repeat(n), icone = '<img src="icone-180.png" alt="">';
  const etapes = l => `<div>${l.map(([t, ic], i) => `<div class="etape"><b>${i + 1}</b><span>${t}</span>${ic}</div>`).join('')}</div>`;
  const depuis = pile.length > 1;
  let pourquoi = 'Gratuit, sans compte, et plus léger qu’une photo.', corps = `<div class="col" style="gap:20px">${[[I.bouclier, 'Tes séances sont mieux protégées'], [I.reseau, 'Il s’ouvre même sans réseau'], [I.tel, 'En plein écran, d’un seul appui']].map(([i, t]) => `<div class="raison">${i}<span>${t}</span></div>`).join('')}</div>`, bouton = '';
  if (iPhone) {
    pourquoi = 'Sinon, Safari peut effacer tes séances si tu ne viens pas pendant 7 jours. Ça prend 30 secondes, une seule fois.';
    corps = etapes([['Touche les trois points, puis Partager', I.points + I.partage], ['Descends et choisis « Sur l’écran d’accueil »', I.ajout], ['Touche Ajouter, puis ouvre le carnet avec sa nouvelle icône', icone]]) + '<p class="pt mut">Pas de trois points ? Le bouton Partager est directement en bas de l’écran. Si tu viens de Discord ou d’Instagram, ouvre d’abord cette page dans Safari.</p>';
  } else if (invite) bouton = '<button class="go" data-a="installerVraiment">Installer</button>';
  else if (android) corps += etapes([['Touche les trois points du navigateur', I.pointsV], ['Choisis « Installer » ou « Ajouter à l’écran d’accueil »', I.ajout]]);
  else if (safariMac) corps += '<p><b>Sur Mac avec Safari :</b> menu Fichier, puis « Ajouter au Dock ».</p>';
  else if (firefox) corps += '<p><b>Firefox sur ordinateur n’installe pas les applis.</b> Ouvre le carnet dans Chrome ou Edge pour l’installer.</p>';
  else corps += '<p>Cherche l’icône d’installation à droite de l’adresse du site, ou « Installer » dans le menu du navigateur.</p>';
  return `<div class="champ" style="padding-top:26px"><div class="accueil" aria-hidden="true"><div>${vide(5)}</div><div>${vide(2)}${icone}${vide(2)}</div></div>${titre('Installe ton carnet d’abord')}<p style="margin-top:10px;font-size:1.06rem">${pourquoi}</p></div>
    <div class="plein">${dansUneFrame ? '<p class="eau" style="display:block;padding:12px 14px">Tu es sur la page d’essai : cet écran est juste montré, l’installation marche seulement sur le vrai site.</p>' : ''}${corps}<div class="fond">${bouton}<button class="seul" data-a="${depuis ? 'retour' : 'finInstaller'}">${depuis ? 'Retour' : 'Continuer sans installer'}</button></div></div>`;
}

/* ---------- Tuto : dessiné avec les vrais morceaux de l'appli */
let ancien = false; // la personne utilisait déjà le carnet avant la version 4
function tutoPages() {
  const demoSerie = (n, on) => `<div class="serie${on ? ' on' : ''}" style="display:grid;place-items:center;height:70px">${n}</div>`;
  const ligne = (m, n, s, on) => `<div class="prop" ${on ? 'aria-pressed="true"' : ''}>${mini(m)}<span><b>${n}</b><small>${s}</small></span></div>`;
  return [
    ...(ancien ? [['Ton carnet change de look', 'Tes séances, tes charges et ton historique sont toujours là. Voici ce qui est nouveau.', dessinBarre([20, 10, 5], 'Une barre chargée')]] : []),
    ['Une charge, les bons disques', 'Le carnet te montre quoi mettre de chaque côté de la barre, la plaque à choisir ou les haltères à prendre.', `<div style="height:170px;margin:0 -20px">${dessinBarre([20, 10], 'Un disque de 20 et un de 10')}</div><p style="font-weight:700;margin-top:10px">80 kg : 20 + 10 de chaque côté</p>`],
    ['Une série finie, un appui', 'Le repos se lance tout seul. Tu as fait moins de reps ? Touche la série pour en enlever.', `<div class="demo col"><div class="series" style="grid-template-columns:repeat(3,1fr)">${demoSerie(10, 1)}${demoSerie(9, 1)}${demoSerie(10)}</div><div class="temps"><i style="width:70%"></i><b>1:24</b></div></div>`],
    ['Un rappel pour boire ?', 'Le carnet peut te dire de boire un peu d’eau, à ton rythme. Active-le ici si tu veux, ou plus tard dans Réglages.', `<div class="demo" style="padding:0;overflow:hidden">${blocEau()}</div>`, true],
    ['Machine prise ?', 'Le carnet te propose des exos proches avec un autre matériel. C’est juste pour aujourd’hui, ton programme ne bouge pas.', `<div class="demo">${ligne('D', 'Développé couché haltères', 'Dernière fois : 2 × 30 kg', 1)}${ligne('M', 'Développé couché machine', 'Jamais fait, charge à trouver')}</div>`],
    ...(ancien ? [] : [['Fais-en ton programme', 'Les trois séances déjà là sont un exemple. Modifie-les, supprime-les ou crée les tiennes avec le bouton +.', `<div class="demo">${[['Lundi', 'Haut du corps', 0], ['Mercredi', 'Bas du corps', 1], ['Vendredi', 'Full body maison', 2]].map(([j, n, c]) => `<div class="ligne"><i class="tranche" data-c="${c}"></i><span class="txt"><b>${n}</b><small>${j}</small></span></div>`).join('')}</div>`]]),
    ['Tout reste chez toi', 'Rien n’est envoyé sur internet. Une fois par semaine, fais une sauvegarde : c’est un petit fichier à garder ailleurs que dans ton téléphone.', `<div class="demo barre"><i class="point v"></i><span style="flex:1">Sauvegardé hier</span><span class="petit" style="display:grid;place-items:center">Sauvegarder</span></div>`]
  ];
}
function vueTuto(v) {
  const p = tutoPages(), [t, texte, dessin, touchable] = p[v.i], der = v.i === p.length - 1;
  return `<div class="tuto-haut" data-c="${v.i % 3}"${touchable ? '' : ' aria-hidden="true"'}>${dessin}</div><div class="tuto-bas">${titre(t)}<p>${texte}</p><div class="fond barre" style="flex-direction:row"><div class="pts2" role="img" aria-label="Page ${v.i + 1} sur ${p.length}">${p.map((_, i) => `<i${i === v.i ? ' class="on"' : ''}></i>`).join('')}</div>${der ? '' : '<button class="petit" style="background:none" data-a="tutoFin">Passer</button>'}<button class="go" style="width:auto;min-height:60px;padding-inline:28px" data-a="tutoSuite">${der ? 'C’est parti' : 'Suivant'}</button></div></div>`;
}
/* Première ouverture : d'abord l'installation, puis le tuto, puis la séance. */
function premierPas() {
  if (!installee && !reglage('installe')) return echanger('installer');
  if (!reglage('tuto4')) return echanger('tuto', {i: 0});
  echanger('seance');
}

/* ---------- Démarrage */
charger();
ancien = !!reglage('pret');
if (!ancien) { if (!Object.keys(seances).length) for (const id in DEPART) { seances[id] = {id, ...structuredClone(DEPART[id])}; ecrire('seances/' + id, seances[id]); } reglage('pret', 1); }
sid = seanceDuJour();
{
  const f = +reglage('minuteur');
  if (f > Date.now()) repos = {fin: f, total: +reglage('repostotal') || Math.ceil((f - Date.now()) / 1000), sonne: false};
  try { const x = JSON.parse(reglage('effort')); if (x && seances[x.s]?.ex.some(e => e.id === x.e) && Date.now() - x.fin < 3600000) { effort = x; sid = x.s; } } catch (x) {}
}
noter(true);
apparence();
if ((!installee && !reglage('installe')) || !reglage('tuto4')) premierPas();
else {
  afficher(true);
  /* Séance commencée aujourd'hui : on rouvre directement sur l'exo où on en était. */
  const d = encours[sid], ici = effort?.e || (d && memeJour(d.debut, Date.now()) && d.cx);
  if (ici && exoDe(ici)) aller('exo', {e: ici});
}
veiller();
navigator.storage?.persist?.();

/* Mode sans réseau : sw.js garde une copie des fichiers dans le téléphone. */
if (!dansUneFrame && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
  if (!reglage('horsligne')) { reglage('horsligne', 1); if (!['tuto', 'installer'].includes(vueActuelle().n)) dire('C’est prêt : ton carnet marche maintenant sans réseau.', 7000); }
}).catch(() => {});
