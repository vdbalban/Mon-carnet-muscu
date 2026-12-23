/* Base d'exercices proposés en autocomplétion quand on tape le nom d'un exo.
   L'utilisateur peut toujours écrire un exo qui n'est pas dans la liste.

   Une ligne par exercice :  Nom de l'exo | matériel | type
   Une ligne qui commence par # ouvre un groupe de muscles.

   Matériel :
     B = barre             D = deux haltères (charge « 2 × »)   H = un haltère
     M = machine           P = poulie                           K = kettlebell
     E = élastique         C = poids du corps                   X = autre accessoire
   Type (sert à pré-remplir séries, reps et repos) :
     p = polyarticulaire (3 × 8-12, repos 2 min)
     i = isolation       (3 × 10-15, repos 1 min 15)
     t = en secondes     (3 × 30-45 s, repos 45 s)
     c = cardio          (1 × 10-20 min, repos 1 min)

   Pour ajouter un exo, ajoute une ligne au bon endroit, puis change la version dans sw.js. */
const EXOS_TEXTE = `
# Pecs
Développé couché | B | p
Développé couché haltères | D | p
Développé couché machine | M | p
Développé couché guidé (Smith machine) | M | p
Développé couché prise large | B | p
Développé incliné barre | B | p
Développé incliné haltères | D | p
Développé incliné machine | M | p
Développé incliné guidé (Smith machine) | M | p
Développé décliné barre | B | p
Développé décliné haltères | D | p
Développé décliné machine | M | p
Développé au sol haltères (floor press) | D | p
Écarté couché haltères | D | i
Écarté incliné haltères | D | i
Fly machine (pec deck) | M | i
Écarté poulie vis-à-vis | P | i
Écarté poulie basse | P | i
Écarté poulie haute | P | i
Pull-over haltère | H | i
Dips buste penché (pecs) | C | p
Dips machine | M | p
Pompes | C | p
Pompes sur les genoux | C | p
Pompes inclinées (mains surélevées) | C | p
Pompes déclinées (pieds surélevés) | C | p
Pompes larges | C | p
Pompes archer | C | p
Pompes explosives | C | p
Pompes lestées | C | p
Pompes avec élastique | E | p
Écarté avec élastique | E | i
Développé couché à l'élastique | E | p

# Dos
Tractions pronation | C | p
Tractions supination | C | p
Tractions prise neutre | C | p
Tractions lestées | C | p
Tractions avec élastique | E | p
Tractions assistées (machine) | M | p
Tractions négatives | C | p
Tractions australiennes (rowing inversé) | C | p
Tirage vertical (poulie haute) | P | p
Tirage vertical prise serrée | P | p
Tirage vertical prise neutre | P | p
Tirage vertical unilatéral | P | i
Tirage vertical machine | M | p
Tirage horizontal (poulie basse) | P | p
Tirage horizontal unilatéral | P | i
Rowing assis machine | M | p
Rowing machine (buste appuyé) | M | p
Rowing barre | B | p
Rowing barre en T | B | p
Rowing Pendlay | B | p
Rowing haltère un bras | H | p
Rowing haltères buste penché | D | p
Rowing haltères sur banc incliné | D | p
Rowing à l'élastique | E | p
Rowing sous une table | C | p
Pull-over poulie haute (bras tendus) | P | i
Pull-over machine | M | i
Tirage bras tendus à l'élastique | E | i
Soulevé de terre | B | p
Soulevé de terre haltères | D | p
Soulevé de terre trap bar | B | p
Shrug barre (trapèzes) | B | i
Shrug haltères (trapèzes) | D | i
Shrug machine (trapèzes) | M | i

# Épaules
Développé militaire barre | B | p
Développé épaules haltères assis | D | p
Développé épaules haltères debout | D | p
Développé épaules machine | M | p
Développé épaules guidé (Smith machine) | M | p
Développé Arnold | D | p
Développé épaules kettlebell | K | p
Développé épaules à l'élastique | E | p
Landmine press | B | p
Pompes piquées (pike push-up) | C | p
Pompes en appui renversé (handstand push-up) | C | p
Élévations latérales haltères | D | i
Élévations latérales poulie | P | i
Élévations latérales machine | M | i
Élévations latérales à l'élastique | E | i
Élévations latérales buste penché (oiseau) | D | i
Élévations frontales haltères | D | i
Élévations frontales poulie | P | i
Élévations frontales disque | X | i
Fly arrière machine (reverse pec deck) | M | i
Oiseau à la poulie | P | i
Écarté arrière à l'élastique | E | i
Face pull | P | i
Face pull à l'élastique | E | i
Tirage menton (rowing debout) | B | p
Rotation externe à la poulie | P | i
Rotation externe à l'élastique | E | i

# Biceps
Curl barre | B | i
Curl barre EZ | B | i
Curl haltères | D | i
Curl haltères alterné | D | i
Curl marteau | D | i
Curl incliné haltères | D | i
Curl pupitre barre EZ (Larry Scott) | B | i
Curl pupitre haltère | H | i
Curl pupitre machine | M | i
Curl machine | M | i
Curl poulie basse | P | i
Curl corde à la poulie (marteau) | P | i
Curl poulie haute (crucifix) | P | i
Curl concentré | H | i
Curl araignée (spider curl) | D | i
Curl Zottman | D | i
Curl à l'élastique | E | i
Curl marteau à l'élastique | E | i
Curl serviette (isométrique) | C | t

# Triceps
Extension triceps poulie haute (barre) | P | i
Extension triceps à la corde | P | i
Extension corde au-dessus de la tête | P | i
Extension triceps unilatérale poulie | P | i
Barre au front | B | i
Barre au front haltères | D | i
Extension nuque haltère (deux mains) | H | i
Extension nuque haltère unilatérale | H | i
Kickback haltère | H | i
Kickback poulie | P | i
Développé couché prise serrée | B | p
Dips (barres parallèles) | C | p
Dips entre deux bancs (ou chaises) | C | p
Dips lestés | C | p
Machine triceps (dips assis) | M | i
Extension triceps machine | M | i
Pompes diamant | C | p
Pompes prise serrée | C | p
Extension triceps à l'élastique | E | i
Extension au-dessus de la tête à l'élastique | E | i

# Avant-bras
Curl poignets (flexion) | B | i
Extension poignets | B | i
Curl inversé | B | i
Marche du fermier (farmer walk) | D | t
Suspension à la barre | C | t
Pince à disques | X | t
Rouleau de poignet | X | i

# Quadriceps
Squat barre | B | p
Squat avant (front squat) | B | p
Squat guidé (Smith machine) | M | p
Squat gobelet | H | p
Squat haltères | D | p
Squat kettlebell | K | p
Squat au poids du corps | C | p
Squat sauté | C | p
Squat à l'élastique | E | p
Squat bulgare | D | p
Squat bulgare au poids du corps | C | p
Hack squat | M | p
Pendulum squat | M | p
Belt squat | M | p
Presse à cuisses | M | p
Presse à cuisses unilatérale | M | i
Leg extension | M | i
Leg extension unilatéral | M | i
Fentes avant | D | p
Fentes arrière | D | p
Fentes marchées | D | p
Fentes latérales | D | p
Fentes barre | B | p
Fentes au poids du corps | C | p
Fentes sautées | C | p
Step-up sur banc | D | p
Step-up sur une chaise | C | p
Chaise contre un mur | C | t
Pistol squat | C | p
Sissy squat | C | i

# Ischios
Soulevé de terre roumain | B | p
Soulevé de terre roumain haltères | D | p
Soulevé de terre roumain unilatéral | H | p
Soulevé de terre jambes tendues | B | p
Soulevé de terre roumain kettlebell | K | p
Good morning | B | p
Leg curl allongé | M | i
Leg curl assis | M | i
Leg curl debout unilatéral | M | i
Leg curl à l'élastique | E | i
Leg curl au swiss ball | X | i
Leg curl glissé au sol (serviette) | C | i
Nordic curl (ischios nordiques) | C | i
Extension 45° (ischios et fessiers) | X | i

# Fessiers
Hip thrust barre | B | p
Hip thrust machine | M | p
Hip thrust haltère | H | p
Hip thrust au poids du corps | C | p
Hip thrust unilatéral | C | i
Pont fessier | C | i
Pont fessier unilatéral | C | i
Pont fessier à l'élastique | E | i
Soulevé de terre sumo | B | p
Squat sumo haltère | H | p
Swing kettlebell | K | p
Kickback fessier poulie | P | i
Kickback fessier machine | M | i
Kickback fessier à quatre pattes (donkey kick) | C | i
Fire hydrant | C | i
Abduction machine | M | i
Abduction à la poulie | P | i
Abduction à l'élastique | E | i
Abduction allongé sur le côté | C | i
Marche latérale à l'élastique | E | i
Adduction machine | M | i
Adduction à la poulie | P | i
Pull-through à la poulie | P | i

# Mollets
Mollets debout machine | M | i
Mollets assis machine | M | i
Mollets à la presse | M | i
Mollets guidés (Smith machine) | M | i
Mollets debout haltère (unilatéral) | H | i
Mollets sur une marche (poids du corps) | C | i
Mollets sautés | C | i
Releveurs du pied (tibias) | C | i

# Abdos
Crunch | C | i
Crunch à la poulie (à genoux) | P | i
Crunch machine | M | i
Crunch inversé | C | i
Crunch bicyclette | C | i
Crunch oblique | C | i
Sit-up | C | i
Sit-up décliné | X | i
Relevé de jambes allongé | C | i
Relevé de jambes suspendu | C | i
Relevé de genoux suspendu | C | i
Relevé de genoux à la chaise romaine | X | i
Gainage (planche) | C | t
Gainage latéral | C | t
Gainage sur les mains | C | t
Gainage dynamique (planche toucher d'épaule) | C | t
Hollow hold | C | t
L-sit | C | t
Mountain climbers | C | t
Ciseaux | C | t
Russian twist | C | i
Russian twist avec charge | H | i
Toucher de talons | C | i
V-up | C | i
Dead bug | C | i
Bird dog | C | i
Roue abdominale | X | i
Pallof press | P | i
Pallof press à l'élastique | E | i
Bûcheron à la poulie (woodchopper) | P | i
Flexion latérale haltère | H | i

# Lombaires
Extension lombaire (banc à lombaires) | X | i
Extension lombaire machine | M | i
Superman | C | i
Superman maintenu | C | t

# Cardio
Tapis de course | M | c
Vélo d'appartement | M | c
Vélo elliptique | M | c
Rameur | M | c
Stepper (escalier) | M | c
Assault bike | M | c
SkiErg | M | c
Marche inclinée sur tapis | M | c
Course à pied | C | c
Marche rapide | C | c
Corde à sauter | X | t
Jumping jacks | C | t
Montées de genoux | C | t
Talons-fesses | C | t
Shadow boxing | C | t
Battle ropes (cordes ondulatoires) | X | t
Sac de frappe | X | t

# Full body
Burpees | C | p
Thruster haltères | D | p
Thruster barre | B | p
Épaulé (clean) | B | p
Épaulé-jeté (clean and jerk) | B | p
Arraché (snatch) | B | p
Swing kettlebell à une main | K | p
Turkish get-up | K | p
Wall ball | X | p
Box jump (saut sur caisse) | X | p
Man maker | D | p
Poussée de traîneau (sled push) | X | t
Marche de l'ours (bear crawl) | C | t
Sprawl | C | p
`;

const EXOS = (() => {
  const out = [];
  let groupe = '';
  for (const ligne of EXOS_TEXTE.split('\n')) {
    const l = ligne.trim();
    if (!l) continue;
    if (l.startsWith('#')) { groupe = l.slice(1).trim(); continue; }
    const [nom, m = 'X', t = 'i'] = l.split('|').map(s => s.trim());
    out.push({nom, groupe, m, t});
  }
  return out;
})();
