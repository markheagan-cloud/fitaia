/**
 * Catalogue des exercices du carnet d'entraînement. Noms usuels en salle (français), muscle principal, matériel, et
 * façon de les noter : charge × répétitions, poids du corps (répétitions, lest facultatif) ou durée (gainage, cardio).
 */
export type Muscle =
  | 'pectoraux' | 'dos' | 'epaules' | 'biceps' | 'triceps' | 'avant_bras'
  | 'quadriceps' | 'ischios' | 'fessiers' | 'mollets' | 'abdos' | 'cardio';

export type Equipment = 'barre' | 'halteres' | 'machine' | 'poulie' | 'poids_corps' | 'kettlebell' | 'autre';

/** charge = kg × reps ; poids_corps = reps (+ lest en kg facultatif) ; duree = secondes. */
export type ExKind = 'charge' | 'poids_corps' | 'duree';

export type Exercise = { id: string; name: string; muscle: Muscle; secondary?: Muscle[]; equipment: Equipment; kind: ExKind };

export const MUSCLES: Record<Muscle, string> = {
  pectoraux: 'Pectoraux',
  dos: 'Dos',
  epaules: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  avant_bras: 'Avant-bras',
  quadriceps: 'Quadriceps',
  ischios: 'Ischios',
  fessiers: 'Fessiers',
  mollets: 'Mollets',
  abdos: 'Abdos',
  cardio: 'Cardio',
};

export const EQUIPMENT: Record<Equipment, string> = {
  barre: 'Barre',
  halteres: 'Haltères',
  machine: 'Machine',
  poulie: 'Poulie',
  poids_corps: 'Poids du corps',
  kettlebell: 'Kettlebell',
  autre: 'Autre',
};

const e = (id: string, name: string, muscle: Muscle, equipment: Equipment, kind: ExKind = 'charge', secondary?: Muscle[]): Exercise =>
  ({ id, name, muscle, equipment, kind, ...(secondary ? { secondary } : {}) });

export const EXERCISES: Exercise[] = [
  // Pectoraux
  e('dc-barre', 'Développé couché (barre)', 'pectoraux', 'barre', 'charge', ['triceps', 'epaules']),
  e('dc-halteres', 'Développé couché (haltères)', 'pectoraux', 'halteres', 'charge', ['triceps', 'epaules']),
  e('di-barre', 'Développé incliné (barre)', 'pectoraux', 'barre', 'charge', ['epaules', 'triceps']),
  e('di-halteres', 'Développé incliné (haltères)', 'pectoraux', 'halteres', 'charge', ['epaules', 'triceps']),
  e('dc-machine', 'Développé assis (machine)', 'pectoraux', 'machine', 'charge', ['triceps']),
  e('ecarte-halteres', 'Écarté couché (haltères)', 'pectoraux', 'halteres'),
  e('pec-deck', 'Pec deck (butterfly)', 'pectoraux', 'machine'),
  e('ecarte-poulie', 'Écarté à la poulie (vis-à-vis)', 'pectoraux', 'poulie'),
  e('pompes', 'Pompes', 'pectoraux', 'poids_corps', 'poids_corps', ['triceps', 'epaules']),
  e('dips', 'Dips', 'triceps', 'poids_corps', 'poids_corps', ['pectoraux']),
  e('pompes-inclinees', 'Pompes mains surélevées', 'pectoraux', 'poids_corps', 'poids_corps', ['triceps', 'epaules']),
  e('pompes-diamant', 'Pompes prise serrée (diamant)', 'triceps', 'poids_corps', 'poids_corps', ['pectoraux']),
  e('dc-smith', 'Développé couché (Smith machine)', 'pectoraux', 'machine', 'charge', ['triceps', 'epaules']),
  e('dd-halteres', 'Développé décliné (haltères)', 'pectoraux', 'halteres', 'charge', ['triceps']),
  // Dos
  e('tractions', 'Tractions', 'dos', 'poids_corps', 'poids_corps', ['biceps']),
  e('tirage-vertical', 'Tirage vertical (poulie haute)', 'dos', 'poulie', 'charge', ['biceps']),
  e('tirage-horizontal', 'Tirage horizontal (poulie basse)', 'dos', 'poulie', 'charge', ['biceps']),
  e('rowing-barre', 'Rowing barre', 'dos', 'barre', 'charge', ['biceps']),
  e('rowing-haltere', 'Rowing haltère à un bras', 'dos', 'halteres', 'charge', ['biceps']),
  e('rowing-machine', 'Rowing assis (machine)', 'dos', 'machine', 'charge', ['biceps']),
  e('souleve-terre', 'Soulevé de terre', 'dos', 'barre', 'charge', ['ischios', 'fessiers']),
  e('pull-over-poulie', 'Pull-over à la poulie', 'dos', 'poulie'),
  e('lombaires', 'Extensions lombaires', 'dos', 'poids_corps', 'poids_corps', ['fessiers']),
  e('tractions-assistees', 'Tractions assistées (machine)', 'dos', 'machine', 'charge', ['biceps']),
  e('tractions-supination', 'Tractions prise supination', 'dos', 'poids_corps', 'poids_corps', ['biceps']),
  e('rowing-t', 'Rowing T-bar', 'dos', 'barre', 'charge', ['biceps']),
  e('rowing-inverse', 'Rowing inversé (barre basse ou anneaux)', 'dos', 'poids_corps', 'poids_corps', ['biceps']),
  // Épaules
  e('dm-barre', 'Développé militaire (barre)', 'epaules', 'barre', 'charge', ['triceps']),
  e('dm-halteres', 'Développé épaules (haltères)', 'epaules', 'halteres', 'charge', ['triceps']),
  e('dm-machine', 'Développé épaules (machine)', 'epaules', 'machine', 'charge', ['triceps']),
  e('elevations-laterales', 'Élévations latérales', 'epaules', 'halteres'),
  e('elevations-laterales-poulie', 'Élévations latérales à la poulie', 'epaules', 'poulie'),
  e('oiseau', 'Oiseau (arrière d’épaule)', 'epaules', 'halteres'),
  e('face-pull', 'Face pull', 'epaules', 'poulie', 'charge', ['dos']),
  e('shrugs', 'Haussements d’épaules (shrugs)', 'dos', 'halteres'),
  e('arnold', 'Développé Arnold', 'epaules', 'halteres', 'charge', ['triceps']),
  e('elevations-frontales', 'Élévations frontales', 'epaules', 'halteres'),
  e('oiseau-machine', 'Oiseau à la machine (reverse pec deck)', 'epaules', 'machine', 'charge', ['dos']),
  e('pompes-piquees', 'Pompes piquées (pike push-up)', 'epaules', 'poids_corps', 'poids_corps', ['triceps']),
  // Bras
  e('curl-barre', 'Curl barre', 'biceps', 'barre', 'charge', ['avant_bras']),
  e('curl-halteres', 'Curl haltères', 'biceps', 'halteres', 'charge', ['avant_bras']),
  e('curl-marteau', 'Curl marteau', 'biceps', 'halteres', 'charge', ['avant_bras']),
  e('curl-pupitre', 'Curl pupitre', 'biceps', 'machine'),
  e('curl-poulie', 'Curl à la poulie', 'biceps', 'poulie'),
  e('triceps-poulie', 'Extension triceps à la poulie', 'triceps', 'poulie'),
  e('barre-front', 'Barre au front', 'triceps', 'barre'),
  e('extension-nuque', 'Extension au-dessus de la tête (haltère)', 'triceps', 'halteres'),
  e('dc-serre', 'Développé couché prise serrée', 'triceps', 'barre', 'charge', ['pectoraux']),
  e('curl-poignets', 'Curl poignets', 'avant_bras', 'halteres'),
  e('curl-incline', 'Curl incliné (haltères)', 'biceps', 'halteres'),
  e('curl-concentration', 'Curl concentré', 'biceps', 'halteres'),
  e('curl-inverse', 'Curl prise pronation', 'avant_bras', 'barre', 'charge', ['biceps']),
  e('kickback-triceps', 'Kickback triceps (haltère)', 'triceps', 'halteres'),
  e('dips-banc', 'Dips entre deux bancs', 'triceps', 'poids_corps', 'poids_corps', ['pectoraux']),
  e('marche-fermier', 'Marche du fermier', 'avant_bras', 'halteres', 'duree', ['dos', 'abdos']),
  // Jambes
  e('squat', 'Squat (barre)', 'quadriceps', 'barre', 'charge', ['fessiers', 'ischios']),
  e('squat-goblet', 'Squat goblet', 'quadriceps', 'halteres', 'charge', ['fessiers']),
  e('squat-pdc', 'Squat au poids du corps', 'quadriceps', 'poids_corps', 'poids_corps', ['fessiers']),
  e('presse', 'Presse à cuisses', 'quadriceps', 'machine', 'charge', ['fessiers']),
  e('hack-squat', 'Hack squat', 'quadriceps', 'machine', 'charge', ['fessiers']),
  e('fentes', 'Fentes (haltères)', 'quadriceps', 'halteres', 'charge', ['fessiers']),
  e('squat-bulgare', 'Squat bulgare', 'quadriceps', 'halteres', 'charge', ['fessiers']),
  e('leg-extension', 'Leg extension', 'quadriceps', 'machine'),
  e('leg-curl-assis', 'Leg curl assis', 'ischios', 'machine'),
  e('leg-curl-allonge', 'Leg curl allongé', 'ischios', 'machine'),
  e('sdt-roumain', 'Soulevé de terre roumain', 'ischios', 'barre', 'charge', ['fessiers', 'dos']),
  e('hip-thrust', 'Hip thrust', 'fessiers', 'barre', 'charge', ['ischios']),
  e('abducteurs', 'Abducteurs (machine)', 'fessiers', 'machine'),
  e('adducteurs', 'Adducteurs (machine)', 'quadriceps', 'machine'),
  e('kickback-poulie', 'Kickback fessier à la poulie', 'fessiers', 'poulie'),
  e('mollets-debout', 'Mollets debout', 'mollets', 'machine'),
  e('mollets-assis', 'Mollets assis', 'mollets', 'machine'),
  e('kettlebell-swing', 'Kettlebell swing', 'fessiers', 'kettlebell', 'charge', ['ischios']),
  e('front-squat', 'Squat avant (front squat)', 'quadriceps', 'barre', 'charge', ['fessiers', 'abdos']),
  e('fentes-arriere', 'Fentes arrière au poids du corps', 'quadriceps', 'poids_corps', 'poids_corps', ['fessiers']),
  e('step-up', 'Montées sur banc (step-up)', 'quadriceps', 'halteres', 'charge', ['fessiers']),
  e('pont-fessier', 'Pont fessier au sol', 'fessiers', 'poids_corps', 'poids_corps', ['ischios']),
  e('sdt-sumo', 'Soulevé de terre sumo', 'fessiers', 'barre', 'charge', ['quadriceps', 'dos']),
  e('sdt-roumain-halteres', 'Soulevé de terre roumain (haltères)', 'ischios', 'halteres', 'charge', ['fessiers']),
  e('good-morning', 'Good morning', 'ischios', 'barre', 'charge', ['dos', 'fessiers']),
  e('nordic', 'Nordic curl (ischios)', 'ischios', 'poids_corps', 'poids_corps'),
  e('mollets-pdc', 'Mollets debout au poids du corps', 'mollets', 'poids_corps', 'poids_corps'),
  e('chaise', 'Chaise contre le mur', 'quadriceps', 'poids_corps', 'duree'),
  // Abdos
  e('crunch', 'Crunch', 'abdos', 'poids_corps', 'poids_corps'),
  e('crunch-poulie', 'Crunch à la poulie', 'abdos', 'poulie'),
  e('releve-jambes', 'Relevés de jambes suspendu', 'abdos', 'poids_corps', 'poids_corps'),
  e('gainage', 'Gainage (planche)', 'abdos', 'poids_corps', 'duree'),
  e('gainage-lateral', 'Gainage latéral', 'abdos', 'poids_corps', 'duree'),
  e('russian-twist', 'Russian twist', 'abdos', 'poids_corps', 'poids_corps'),
  e('roue-abdos', 'Roue abdominale', 'abdos', 'autre', 'poids_corps'),
  e('dead-bug', 'Dead bug', 'abdos', 'poids_corps', 'poids_corps'),
  e('releve-jambes-sol', 'Relevés de jambes au sol', 'abdos', 'poids_corps', 'poids_corps'),
  e('crunch-velo', 'Crunch vélo', 'abdos', 'poids_corps', 'poids_corps'),
  e('hollow', 'Hollow hold (position creuse)', 'abdos', 'poids_corps', 'duree'),
  e('pallof', 'Pallof press', 'abdos', 'poulie'),
  e('mountain-climbers', 'Mountain climbers', 'abdos', 'poids_corps', 'poids_corps', ['cardio', 'epaules']),
  // Cardio
  e('tapis', 'Tapis de course', 'cardio', 'machine', 'duree'),
  e('velo', 'Vélo', 'cardio', 'machine', 'duree'),
  e('rameur', 'Rameur', 'cardio', 'machine', 'duree', ['dos']),
  e('elliptique', 'Vélo elliptique', 'cardio', 'machine', 'duree'),
  e('corde-sauter', 'Corde à sauter', 'cardio', 'autre', 'duree'),
  e('burpees', 'Burpees', 'cardio', 'poids_corps', 'poids_corps'),
  e('jumping-jacks', 'Jumping jacks', 'cardio', 'poids_corps', 'poids_corps'),
  e('montees-genoux', 'Montées de genoux', 'cardio', 'poids_corps', 'duree'),
  e('squats-sautes', 'Squats sautés', 'cardio', 'poids_corps', 'poids_corps', ['quadriceps', 'fessiers']),
  e('stepper', 'Stepper (escalier)', 'cardio', 'machine', 'duree', ['fessiers']),
];

const BY_ID = new Map(EXERCISES.map((x) => [x.id, x]));
export const exerciseById = (id: string): Exercise | undefined => BY_ID.get(id);
export const exerciseName = (id: string): string => BY_ID.get(id)?.name ?? 'Exercice';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Recherche tolérante (accents, majuscules, ordre des mots) + filtre muscle. */
export function searchExercises(query: string, muscle?: Muscle | null): Exercise[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return EXERCISES.filter((x) => {
    if (muscle && x.muscle !== muscle && !(x.secondary ?? []).includes(muscle)) return false;
    const hay = fold(x.name + ' ' + MUSCLES[x.muscle] + ' ' + EQUIPMENT[x.equipment]);
    return words.every((w) => hay.includes(w));
  }).sort((a, b) => (muscle ? Number(b.muscle === muscle) - Number(a.muscle === muscle) : 0) || a.name.localeCompare(b.name, 'fr'));
}

/** Programmes de départ proposés tant que la personne n'a pas les siens. Modifiables une fois enregistrés. */
export type RoutineTemplate = { id: string; name: string; sub: string; items: { exId: string; sets: number; reps?: number; group?: string }[] };

export const STARTER_ROUTINES: RoutineTemplate[] = [
  {
    id: 'depart-full-body',
    name: 'Full body débutant',
    sub: 'Tout le corps · 45 min',
    items: [
      { exId: 'squat-goblet', sets: 3, reps: 10 },
      { exId: 'dc-halteres', sets: 3, reps: 10 },
      { exId: 'tirage-vertical', sets: 3, reps: 10 },
      { exId: 'dm-halteres', sets: 3, reps: 10 },
      { exId: 'leg-curl-assis', sets: 3, reps: 12 },
      { exId: 'gainage', sets: 3 },
    ],
  },
  {
    id: 'depart-push',
    name: 'Poussée',
    sub: 'Pectoraux, épaules, triceps',
    items: [
      { exId: 'dc-barre', sets: 4, reps: 8 },
      { exId: 'di-halteres', sets: 3, reps: 10 },
      { exId: 'dm-halteres', sets: 3, reps: 10 },
      { exId: 'elevations-laterales', sets: 3, reps: 15 },
      { exId: 'triceps-poulie', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'depart-pull',
    name: 'Tirage',
    sub: 'Dos, biceps, arrière d’épaule',
    items: [
      { exId: 'tractions', sets: 3, reps: 8 },
      { exId: 'rowing-barre', sets: 4, reps: 8 },
      { exId: 'tirage-horizontal', sets: 3, reps: 10 },
      { exId: 'face-pull', sets: 3, reps: 15 },
      { exId: 'curl-halteres', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'depart-jambes',
    name: 'Jambes',
    sub: 'Quadriceps, ischios, fessiers, mollets',
    items: [
      { exId: 'squat', sets: 4, reps: 8 },
      { exId: 'presse', sets: 3, reps: 12 },
      { exId: 'sdt-roumain', sets: 3, reps: 10 },
      { exId: 'leg-curl-allonge', sets: 3, reps: 12 },
      { exId: 'mollets-debout', sets: 4, reps: 15 },
    ],
  },
  {
    id: 'depart-haut',
    name: 'Haut du corps',
    sub: 'Upper/Lower · jour 1 · 55 min',
    items: [
      { exId: 'dc-halteres', sets: 4, reps: 8 },
      { exId: 'rowing-haltere', sets: 4, reps: 10 },
      { exId: 'dm-halteres', sets: 3, reps: 10 },
      { exId: 'tirage-vertical', sets: 3, reps: 10 },
      { exId: 'curl-marteau', sets: 2, reps: 12, group: 'bras' },
      { exId: 'triceps-poulie', sets: 2, reps: 12, group: 'bras' },
    ],
  },
  {
    id: 'depart-bas',
    name: 'Bas du corps',
    sub: 'Upper/Lower · jour 2 · 50 min',
    items: [
      { exId: 'squat-goblet', sets: 4, reps: 10 },
      { exId: 'sdt-roumain-halteres', sets: 3, reps: 10 },
      { exId: 'fentes', sets: 3, reps: 10 },
      { exId: 'leg-curl-assis', sets: 3, reps: 12 },
      { exId: 'mollets-debout', sets: 3, reps: 15 },
      { exId: 'gainage', sets: 3 },
    ],
  },
  {
    id: 'depart-force',
    name: 'Force 5 × 5',
    sub: 'Gros mouvements, charges lourdes · 60 min',
    items: [
      { exId: 'squat', sets: 5, reps: 5 },
      { exId: 'dc-barre', sets: 5, reps: 5 },
      { exId: 'rowing-barre', sets: 5, reps: 5 },
    ],
  },
  {
    id: 'depart-maison',
    name: 'Poids du corps',
    sub: 'Sans matériel, à la maison · 30 min',
    items: [
      { exId: 'squat-pdc', sets: 3, reps: 15 },
      { exId: 'pompes', sets: 3, reps: 10 },
      { exId: 'fentes-arriere', sets: 3, reps: 10 },
      { exId: 'pont-fessier', sets: 3, reps: 15 },
      { exId: 'pompes-piquees', sets: 3, reps: 8 },
      { exId: 'gainage', sets: 3 },
    ],
  },
  {
    id: 'depart-express',
    name: 'Express 20 minutes',
    sub: 'Supersets, peu de repos',
    items: [
      { exId: 'squat-goblet', sets: 3, reps: 12, group: 'a' },
      { exId: 'pompes', sets: 3, reps: 10, group: 'a' },
      { exId: 'rowing-haltere', sets: 3, reps: 12, group: 'b' },
      { exId: 'mountain-climbers', sets: 3, reps: 20, group: 'b' },
    ],
  },
  {
    id: 'depart-reprise',
    name: 'Reprise en douceur',
    sub: 'Après une pause · charges légères · 35 min',
    items: [
      { exId: 'presse', sets: 2, reps: 12 },
      { exId: 'dc-machine', sets: 2, reps: 12 },
      { exId: 'rowing-machine', sets: 2, reps: 12 },
      { exId: 'dead-bug', sets: 2, reps: 10 },
      { exId: 'velo', sets: 1 },
    ],
  },
];
