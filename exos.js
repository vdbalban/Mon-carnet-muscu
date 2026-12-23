/* La base d'exercices : elle sert aux suggestions quand on tape un nom, au dessin affiché
   pendant la séance, et aux exos proposés quand la machine est prise.
   On peut toujours écrire un exo qui n'est pas dans la liste.

   Une ligne par exercice :  Nom | matériel | type | mouvement
   Une ligne qui commence par # ouvre un groupe de muscles.

   Matériel (choisit le dessin) :
     B = barre             D = deux haltères (« dans chaque main »)   H = un haltère
     M = machine           L = machine chargée avec des disques       P = poulie
     K = kettlebell        E = élastique      C = poids du corps      X = autre accessoire
   Type (pré-remplit séries, reps et repos) :
     p = polyarticulaire (3 x 8-12, repos 2 min)
     i = isolation       (3 x 10-15, repos 1 min 15)
     t = en secondes     (3 x 30-45 s, repos 45 s)
     c = cardio          (1 x 10-20 min, repos 1 min)
   Mouvement : deux exos qui ont le même mouvement peuvent se remplacer.

   Pour ajouter un exo : une ligne au bon endroit, puis change la version dans sw.js. */
const EXOS_TEXTE = `
# Pecs
Développé couché | B | p | pousse
Développé couché haltères | D | p | pousse
Développé couché machine | M | p | pousse
Développé couché guidé (Smith machine) | L | p | pousse
Développé couché prise large | B | p | pousse
Développé incliné barre | B | p | pousse-incline
Développé incliné haltères | D | p | pousse-incline
Développé incliné machine | M | p | pousse-incline
Développé incliné guidé (Smith machine) | L | p | pousse-incline
Développé décliné barre | B | p | pousse
Développé décliné haltères | D | p | pousse
Développé décliné machine | M | p | pousse
Développé au sol haltères (floor press) | D | p | pousse
Écarté couché haltères | D | i | ecarte
Écarté incliné haltères | D | i | ecarte
Fly machine (pec deck) | M | i | ecarte
Écarté poulie vis-à-vis | P | i | ecarte
Écarté poulie basse | P | i | ecarte
Écarté poulie haute | P | i | ecarte
Pull-over haltère | H | i | pullover
Dips buste penché (pecs) | C | p | pousse
Dips machine | M | p | pousse
Pompes | C | p | pousse
Pompes sur les genoux | C | p | pousse
Pompes inclinées (mains surélevées) | C | p | pousse
Pompes déclinées (pieds surélevés) | C | p | pousse-incline
Pompes larges | C | p | pousse
Pompes archer | C | p | pousse
Pompes explosives | C | p | pousse
Pompes lestées | C | p | pousse
Pompes avec élastique | E | p | pousse
Écarté avec élastique | E | i | ecarte
Développé couché à l'élastique | E | p | pousse

# Dos
Tractions pronation | C | p | tire-haut
Tractions supination | C | p | tire-haut
Tractions prise neutre | C | p | tire-haut
Tractions lestées | C | p | tire-haut
Tractions avec élastique | E | p | tire-haut
Tractions assistées (machine) | M | p | tire-haut
Tractions négatives | C | p | tire-haut
Tractions australiennes (rowing inversé) | C | p | tire-haut
Tirage vertical (poulie haute) | P | p | tire-haut
Tirage vertical prise serrée | P | p | tire-haut
Tirage vertical prise neutre | P | p | tire-haut
Tirage vertical unilatéral | P | i | tire-haut
Tirage vertical machine | M | p | tire-haut
Tirage horizontal (poulie basse) | P | p | tire-vers-soi
Tirage horizontal unilatéral | P | i | tire-vers-soi
Rowing assis machine | M | p | tire-vers-soi
Rowing machine (buste appuyé) | M | p | tire-vers-soi
Rowing barre | B | p | tire-vers-soi
Rowing barre en T | B | p | tire-vers-soi
Rowing Pendlay | B | p | tire-vers-soi
Rowing haltère un bras | H | p | tire-vers-soi
Rowing haltères buste penché | D | p | tire-vers-soi
Rowing haltères sur banc incliné | D | p | tire-vers-soi
Rowing à l'élastique | E | p | tire-vers-soi
Rowing sous une table | C | p | tire-vers-soi
Pull-over poulie haute (bras tendus) | P | i | pullover
Pull-over machine | M | i | pullover
Tirage bras tendus à l'élastique | E | i | pullover
Soulevé de terre | B | p | souleve
Soulevé de terre haltères | D | p | souleve
Soulevé de terre trap bar | B | p | souleve
Shrug barre (trapèzes) | B | i | shrug
Shrug haltères (trapèzes) | D | i | shrug
Shrug machine (trapèzes) | M | i | shrug

# Épaules
Développé militaire barre | B | p | pousse-haut
Développé épaules haltères assis | D | p | pousse-haut
Développé épaules haltères debout | D | p | pousse-haut
Développé épaules machine | M | p | pousse-haut
Développé épaules guidé (Smith machine) | L | p | pousse-haut
Développé Arnold | D | p | pousse-haut
Développé épaules kettlebell | K | p | pousse-haut
Développé épaules à l'élastique | E | p | pousse-haut
Landmine press | B | p | pousse-haut
Pompes piquées (pike push-up) | C | p | pousse-haut
Pompes en appui renversé (handstand push-up) | C | p | pousse-haut
Élévations latérales haltères | D | i | lateral
Élévations latérales poulie | P | i | lateral
Élévations latérales machine | M | i | lateral
Élévations latérales à l'élastique | E | i | lateral
Élévations latérales buste penché (oiseau) | D | i | arriere-epaule
Élévations frontales haltères | D | i | frontal
Élévations frontales poulie | P | i | frontal
Élévations frontales disque | X | i | frontal
Fly arrière machine (reverse pec deck) | M | i | arriere-epaule
Oiseau à la poulie | P | i | arriere-epaule
Écarté arrière à l'élastique | E | i | arriere-epaule
Face pull | P | i | arriere-epaule
Face pull à l'élastique | E | i | arriere-epaule
Tirage menton (rowing debout) | B | p | lateral
Rotation externe à la poulie | P | i | rotation-epaule
Rotation externe à l'élastique | E | i | rotation-epaule

# Biceps
Curl barre | B | i | curl
Curl barre EZ | B | i | curl
Curl haltères | D | i | curl
Curl haltères alterné | D | i | curl
Curl marteau | D | i | curl-marteau
Curl incliné haltères | D | i | curl
Curl pupitre barre EZ (Larry Scott) | B | i | curl
Curl pupitre haltère | H | i | curl
Curl pupitre machine | M | i | curl
Curl machine | M | i | curl
Curl poulie basse | P | i | curl
Curl corde à la poulie (marteau) | P | i | curl-marteau
Curl poulie haute (crucifix) | P | i | curl
Curl concentré | H | i | curl
Curl araignée (spider curl) | D | i | curl
Curl Zottman | D | i | curl
Curl à l'élastique | E | i | curl
Curl marteau à l'élastique | E | i | curl-marteau
Curl serviette (isométrique) | C | t | curl

# Triceps
Extension triceps poulie haute (barre) | P | i | triceps-bas
Extension triceps à la corde | P | i | triceps-bas
Extension corde au-dessus de la tête | P | i | triceps-tete
Extension triceps unilatérale poulie | P | i | triceps-bas
Barre au front | B | i | triceps-tete
Barre au front haltères | D | i | triceps-tete
Extension nuque haltère (deux mains) | H | i | triceps-tete
Extension nuque haltère unilatérale | H | i | triceps-tete
Kickback haltère | H | i | triceps-bas
Kickback poulie | P | i | triceps-bas
Développé couché prise serrée | B | p | pousse-serre
Dips (barres parallèles) | C | p | pousse-serre
Dips entre deux bancs (ou chaises) | C | p | pousse-serre
Dips lestés | C | p | pousse-serre
Machine triceps (dips assis) | M | i | triceps-bas
Extension triceps machine | M | i | triceps-bas
Pompes diamant | C | p | pousse-serre
Pompes prise serrée | C | p | pousse-serre
Extension triceps à l'élastique | E | i | triceps-bas
Extension au-dessus de la tête à l'élastique | E | i | triceps-tete

# Avant-bras
Curl poignets (flexion) | B | i | poignets
Extension poignets | B | i | poignets
Curl inversé | B | i | poignets
Marche du fermier (farmer walk) | D | t | prise
Suspension à la barre | C | t | prise
Pince à disques | X | t | prise
Rouleau de poignet | X | i | poignets

# Quadriceps
Squat barre | B | p | squat
Squat avant (front squat) | B | p | squat
Squat guidé (Smith machine) | L | p | squat
Squat gobelet | H | p | squat
Squat haltères | D | p | squat
Squat kettlebell | K | p | squat
Squat au poids du corps | C | p | squat
Squat sauté | C | p | squat
Squat à l'élastique | E | p | squat
Squat bulgare | D | p | fente
Squat bulgare au poids du corps | C | p | fente
Hack squat | L | p | squat
Pendulum squat | L | p | squat
Belt squat | L | p | squat
Presse à cuisses | L | p | squat
Presse à cuisses unilatérale | L | i | squat
Leg extension | M | i | extension-jambe
Leg extension unilatéral | M | i | extension-jambe
Fentes avant | D | p | fente
Fentes arrière | D | p | fente
Fentes marchées | D | p | fente
Fentes latérales | D | p | fente
Fentes barre | B | p | fente
Fentes au poids du corps | C | p | fente
Fentes sautées | C | p | fente
Step-up sur banc | D | p | fente
Step-up sur une chaise | C | p | fente
Chaise contre un mur | C | t | chaise
Pistol squat | C | p | squat
Sissy squat | C | i | extension-jambe

# Ischios
Soulevé de terre roumain | B | p | charniere
Soulevé de terre roumain haltères | D | p | charniere
Soulevé de terre roumain unilatéral | H | p | charniere
Soulevé de terre jambes tendues | B | p | charniere
Soulevé de terre roumain kettlebell | K | p | charniere
Good morning | B | p | charniere
Leg curl allongé | M | i | leg-curl
Leg curl assis | M | i | leg-curl
Leg curl debout unilatéral | M | i | leg-curl
Leg curl à l'élastique | E | i | leg-curl
Leg curl au swiss ball | X | i | leg-curl
Leg curl glissé au sol (serviette) | C | i | leg-curl
Nordic curl (ischios nordiques) | C | i | leg-curl
Extension 45° (ischios et fessiers) | X | i | charniere

# Fessiers
Hip thrust barre | B | p | pont
Hip thrust machine | M | p | pont
Hip thrust haltère | H | p | pont
Hip thrust au poids du corps | C | p | pont
Hip thrust unilatéral | C | i | pont
Pont fessier | C | i | pont
Pont fessier unilatéral | C | i | pont
Pont fessier à l'élastique | E | i | pont
Soulevé de terre sumo | B | p | charniere
Squat sumo haltère | H | p | squat
Swing kettlebell | K | p | charniere
Kickback fessier poulie | P | i | kickback-fessier
Kickback fessier machine | M | i | kickback-fessier
Kickback fessier à quatre pattes (donkey kick) | C | i | kickback-fessier
Fire hydrant | C | i | abduction
Abduction machine | M | i | abduction
Abduction à la poulie | P | i | abduction
Abduction à l'élastique | E | i | abduction
Abduction allongé sur le côté | C | i | abduction
Marche latérale à l'élastique | E | i | abduction
Adduction machine | M | i | adduction
Adduction à la poulie | P | i | adduction
Pull-through à la poulie | P | i | charniere

# Mollets
Mollets debout machine | M | i | mollets
Mollets assis machine | M | i | mollets
Mollets à la presse | L | i | mollets
Mollets guidés (Smith machine) | L | i | mollets
Mollets debout haltère (unilatéral) | H | i | mollets
Mollets sur une marche (poids du corps) | C | i | mollets
Mollets sautés | C | i | mollets
Releveurs du pied (tibias) | C | i | tibias

# Abdos
Crunch | C | i | crunch
Crunch à la poulie (à genoux) | P | i | crunch
Crunch machine | M | i | crunch
Crunch inversé | C | i | jambes
Crunch bicyclette | C | i | rotation
Crunch oblique | C | i | rotation
Sit-up | C | i | crunch
Sit-up décliné | X | i | crunch
Relevé de jambes allongé | C | i | jambes
Relevé de jambes suspendu | C | i | jambes
Relevé de genoux suspendu | C | i | jambes
Relevé de genoux à la chaise romaine | X | i | jambes
Gainage (planche) | C | t | gainage
Gainage latéral | C | t | gainage
Gainage sur les mains | C | t | gainage
Gainage dynamique (planche toucher d'épaule) | C | t | gainage
Hollow hold | C | t | gainage
L-sit | C | t | jambes
Mountain climbers | C | t | saut
Ciseaux | C | t | jambes
Russian twist | C | i | rotation
Russian twist avec charge | H | i | rotation
Toucher de talons | C | i | rotation
V-up | C | i | crunch
Dead bug | C | i | gainage
Bird dog | C | i | gainage
Roue abdominale | X | i | gainage
Pallof press | P | i | rotation
Pallof press à l'élastique | E | i | rotation
Bûcheron à la poulie (woodchopper) | P | i | rotation
Flexion latérale haltère | H | i | rotation

# Lombaires
Extension lombaire (banc à lombaires) | X | i | lombaires
Extension lombaire machine | M | i | lombaires
Superman | C | i | lombaires
Superman maintenu | C | t | lombaires

# Cardio
Tapis de course | M | c | cardio
Vélo d'appartement | M | c | cardio
Vélo elliptique | M | c | cardio
Rameur | M | c | cardio
Stepper (escalier) | M | c | cardio
Assault bike | M | c | cardio
SkiErg | M | c | cardio
Marche inclinée sur tapis | M | c | cardio
Course à pied | C | c | cardio
Marche rapide | C | c | cardio
Corde à sauter | X | t | saut
Jumping jacks | C | t | saut
Montées de genoux | C | t | saut
Talons-fesses | C | t | saut
Shadow boxing | C | t | saut
Battle ropes (cordes ondulatoires) | X | t | saut
Sac de frappe | X | t | saut

# Full body
Burpees | C | p | saut
Thruster haltères | D | p | complet
Thruster barre | B | p | complet
Épaulé (clean) | B | p | complet
Épaulé-jeté (clean and jerk) | B | p | complet
Arraché (snatch) | B | p | complet
Swing kettlebell à une main | K | p | charniere
Turkish get-up | K | p | complet
Wall ball | X | p | complet
Box jump (saut sur caisse) | X | p | saut
Man maker | D | p | complet
Poussée de traîneau (sled push) | X | t | saut
Marche de l'ours (bear crawl) | C | t | saut
Sprawl | C | p | saut
`;

const EXOS = (() => {
  const out = [];
  let groupe = '';
  for (const ligne of EXOS_TEXTE.split('\n')) {
    const l = ligne.trim();
    if (!l) continue;
    if (l.startsWith('#')) { groupe = l.slice(1).trim(); continue; }
    const [nom, m = 'X', t = 'i', mv = ''] = l.split('|').map(s => s.trim());
    out.push({nom, groupe, m, t, mv});
  }
  return out;
})();
