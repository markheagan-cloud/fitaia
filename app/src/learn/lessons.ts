/**
 * Apprendre (FITAIA 2.0, module 16) : leçons courtes, glossaire et mini-quiz. Contenu rédigé à partir de repères
 * publics reconnus (OMS, ANSES, Santé publique France / Manger Bouger, Haute Autorité de santé). Chaque leçon cite sa
 * source. Repères généraux pour adultes en bonne santé, jamais un avis médical. Testé dans tests/learn.test.ts.
 */
export type Theme = 'bouger' | 'muscu' | 'nutrition' | 'recup';
export const THEME_LABEL: Record<Theme, string> = { bouger: 'Bouger', muscu: 'Musculation', nutrition: 'Nutrition', recup: 'Récupération' };

export type Quiz = { q: string; options: string[]; answer: number; why: string };
export type Lesson = { id: string; theme: Theme; title: string; minutes: number; body: string[]; keyPoint: string; source: string; quiz: Quiz[] };

export const LESSONS: Lesson[] = [
  {
    id: 'activite-oms', theme: 'bouger', title: 'Combien bouger par semaine ?', minutes: 2,
    body: [
      'Pour un adulte, l’Organisation mondiale de la santé recommande 150 à 300 minutes d’activité d’intensité modérée par semaine (marche rapide, vélo tranquille), ou 75 à 150 minutes d’activité intense (course, sport soutenu), ou un mélange des deux.',
      'Elle conseille aussi de renforcer les muscles au moins 2 jours par semaine, en travaillant les grands groupes musculaires.',
      'Toute activité compte : 10 minutes, c’est mieux que rien, et réduire le temps assis aide aussi.',
    ],
    keyPoint: '150 minutes d’activité modérée par semaine et 2 séances de renforcement : c’est le repère de base.',
    source: 'OMS, lignes directrices sur l’activité physique et la sédentarité (2020).',
    quiz: [
      { q: 'Combien de minutes d’activité modérée par semaine l’OMS recommande-t-elle au minimum à un adulte ?', options: ['60 minutes', '150 minutes', '500 minutes'], answer: 1, why: 'Le repère est de 150 à 300 minutes d’activité modérée par semaine.' },
      { q: 'Le renforcement musculaire est conseillé…', options: ['Au moins 2 jours par semaine', 'Une fois par mois', 'Seulement après 50 ans'], answer: 0, why: 'L’OMS recommande le renforcement des grands groupes musculaires au moins 2 jours par semaine.' },
    ],
  },
  {
    id: 'sedentarite', theme: 'bouger', title: 'Rester assis : couper les longues périodes', minutes: 2,
    body: [
      'Être actif et rester assis longtemps sont deux choses différentes : on peut faire du sport et passer 10 heures assis.',
      'Santé publique France conseille de se lever et de bouger quelques minutes au moins toutes les 2 heures, et de limiter le temps passé assis.',
      'Astuces simples : marcher pendant un appel, prendre l’escalier, poser un rappel pour se lever.',
    ],
    keyPoint: 'Se lever et bouger quelques minutes au moins toutes les 2 heures.',
    source: 'Santé publique France, Manger Bouger : repères activité physique et sédentarité.',
    quiz: [
      { q: 'Quel repère est donné pour couper le temps assis ?', options: ['Se lever au moins toutes les 2 heures', 'Rester assis 4 heures de suite au maximum', 'Aucun, seul le sport compte'], answer: 0, why: 'Le repère est de se lever et de bouger quelques minutes au moins toutes les 2 heures.' },
    ],
  },
  {
    id: 'surcharge', theme: 'muscu', title: 'Progresser : la surcharge progressive', minutes: 3,
    body: [
      'Un muscle progresse quand on lui demande un peu plus que d’habitude, puis qu’on le laisse récupérer. C’est la surcharge progressive.',
      'On peut augmenter les répétitions, la charge, le nombre de séries, ou améliorer la technique et l’amplitude.',
      'Méthode simple, celle du carnet FITAIA : quand toutes tes séries atteignent le haut de la fourchette de répétitions, augmente un peu la charge la séance suivante (2,5 kg à la barre, 1 kg par haltère).',
    ],
    keyPoint: 'Un peu plus que la dernière fois, avec une bonne technique : c’est comme ça qu’on progresse.',
    source: 'Principes généraux de l’entraînement en force (American College of Sports Medicine, recommandations sur l’entraînement en résistance).',
    quiz: [
      { q: 'Tu as fait 3 × 12 avec 20 kg, toutes les séries réussies. La séance suivante, la double progression conseille…', options: ['D’augmenter un peu la charge', 'De baisser la charge', 'D’arrêter cet exercice'], answer: 0, why: 'Haut de la fourchette atteint sur toutes les séries : on augmente légèrement la charge.' },
    ],
  },
  {
    id: 'rpe', theme: 'muscu', title: 'RPE et répétitions en réserve', minutes: 2,
    body: [
      'Le RPE (échelle d’effort perçu) note une série de 1 à 10. À 10, tu ne pouvais pas faire une répétition de plus.',
      'On le lit souvent en « répétitions en réserve » : RPE 8 = il t’en restait environ 2.',
      'S’entraîner la plupart du temps entre RPE 7 et 9 suffit pour progresser, avec moins de risque qu’à l’échec à chaque série.',
    ],
    keyPoint: 'RPE 8 = environ 2 répétitions en réserve.',
    source: 'Échelle RPE basée sur les répétitions en réserve (Zourdos et coll., 2016).',
    quiz: [
      { q: 'Une série notée RPE 8 signifie…', options: ['Il te restait environ 2 répétitions', 'Tu as fait 8 répétitions', 'Tu étais à l’échec'], answer: 0, why: 'RPE = 10 moins les répétitions en réserve : RPE 8, environ 2 en réserve.' },
    ],
  },
  {
    id: 'echauffement', theme: 'muscu', title: 'Bien s’échauffer en 5 minutes', minutes: 2,
    body: [
      'Quelques minutes d’activité légère (vélo, rameur, marche rapide) font monter la température du corps.',
      'Ensuite, des séries d’approche sur le premier exercice : par exemple 10 répétitions à vide, puis 5 avec la moitié de la charge, puis 3 avec les trois quarts.',
      'Dans le carnet, marque-les comme « échauffement » : elles ne comptent ni dans le volume ni dans les records.',
    ],
    keyPoint: 'Cardio léger puis séries d’approche de plus en plus lourdes.',
    source: 'Pratique courante en préparation physique.',
    quiz: [
      { q: 'Dans le carnet FITAIA, une série marquée « échauffement »…', options: ['Ne compte pas dans le volume ni les records', 'Compte double', 'Supprime la séance'], answer: 0, why: 'Les séries d’échauffement sont exclues du volume et des records.' },
    ],
  },
  {
    id: 'proteines', theme: 'nutrition', title: 'Les protéines : combien et où ?', minutes: 3,
    body: [
      'Pour un adulte, l’ANSES donne une référence de 0,83 g de protéines par kilo de poids corporel et par jour. Les personnes qui s’entraînent beaucoup en force visent souvent davantage, autour de 1,2 à 1,6 g par kilo.',
      'Sources pratiques : œufs, yaourt grec ou fromage blanc, poisson, volaille, légumineuses (lentilles, pois chiches), tofu.',
      'Répartir les protéines sur les repas, petit-déjeuner compris, aide à atteindre ton repère sans y penser.',
    ],
    keyPoint: 'Une source de protéines à chaque repas, petit-déjeuner compris.',
    source: 'ANSES, références nutritionnelles en protéines (2007, actualisées 2016) ; position de l’International Society of Sports Nutrition (2017).',
    quiz: [
      { q: 'Quelle est la référence de l’ANSES pour un adulte ?', options: ['0,83 g par kilo et par jour', '3 g par kilo et par jour', '20 g par jour quel que soit le poids'], answer: 0, why: 'La référence nutritionnelle de l’ANSES est de 0,83 g/kg/jour pour un adulte.' },
      { q: 'Lequel de ces aliments est une source de protéines ?', options: ['Les lentilles', 'Le sucre', 'L’huile d’olive'], answer: 0, why: 'Les légumineuses comme les lentilles sont riches en protéines.' },
    ],
  },
  {
    id: 'fibres', theme: 'nutrition', title: 'Les fibres : 30 g par jour', minutes: 2,
    body: [
      'L’ANSES recommande 30 g de fibres par jour pour un adulte. En France, la plupart des gens en mangent moins.',
      'On les trouve dans les légumes, les fruits, les légumineuses, les céréales complètes et les fruits à coque.',
      'Les fibres aident la digestion et la satiété. Augmente progressivement et bois suffisamment.',
    ],
    keyPoint: '30 g de fibres par jour : légumes, fruits, légumineuses, complet.',
    source: 'ANSES, actualisation des repères du PNNS (2016).',
    quiz: [
      { q: 'Combien de grammes de fibres par jour l’ANSES recommande-t-elle ?', options: ['5 g', '30 g', '100 g'], answer: 1, why: 'Le repère est de 30 g par jour pour un adulte.' },
    ],
  },
  {
    id: 'legumineuses', theme: 'nutrition', title: 'Fruits, légumes et légumineuses', minutes: 2,
    body: [
      'Le repère Manger Bouger : au moins 5 fruits et légumes par jour (une portion = 80 à 100 g, la taille d’un poing).',
      'Les légumineuses (lentilles, pois chiches, haricots secs) : au moins 2 fois par semaine.',
      'Frais, surgelés ou en conserve : tout compte.',
    ],
    keyPoint: '5 fruits et légumes par jour, des légumineuses 2 fois par semaine.',
    source: 'Santé publique France, Manger Bouger : nouvelles recommandations (2019).',
    quiz: [
      { q: 'Des légumes surgelés comptent-ils dans les 5 par jour ?', options: ['Oui', 'Non, seulement les légumes frais'], answer: 0, why: 'Frais, surgelés ou en conserve, ils comptent tous.' },
    ],
  },
  {
    id: 'calories', theme: 'nutrition', title: 'Calories : comprendre l’équilibre', minutes: 3,
    body: [
      'Le poids évolue selon l’équilibre entre l’énergie mangée et l’énergie dépensée, sur plusieurs semaines.',
      'Le poids varie aussi d’un jour à l’autre de 1 à 2 kg avec l’eau et la digestion : c’est pour ça que FITAIA te montre une moyenne sur 7 jours.',
      'Un écart modéré et régulier est plus facile à tenir qu’une restriction forte. En cas de doute, de maladie ou de grossesse, parle-en à un professionnel de santé.',
    ],
    keyPoint: 'Regarde la tendance sur plusieurs semaines, pas la pesée d’un matin.',
    source: 'Haute Autorité de santé, surpoids et obésité de l’adulte : prise en charge (2022).',
    quiz: [
      { q: 'Pourquoi regarder la moyenne sur 7 jours plutôt qu’une pesée ?', options: ['Le poids varie chaque jour avec l’eau', 'La balance est toujours fausse', 'Le poids ne change jamais'], answer: 0, why: 'Les variations d’eau et de digestion font bouger le poids de 1 à 2 kg d’un jour à l’autre.' },
    ],
  },
  {
    id: 'hydratation', theme: 'recup', title: 'S’hydrater simplement', minutes: 2,
    body: [
      'L’eau est la seule boisson indispensable. Une partie de l’eau vient aussi des aliments.',
      'Bois régulièrement dans la journée, davantage quand il fait chaud ou que tu transpires.',
      'Repère pratique : des urines claires sont un bon signe.',
    ],
    keyPoint: 'De l’eau à volonté, un peu plus quand tu transpires.',
    source: 'Santé publique France, Manger Bouger : repères boissons.',
    quiz: [
      { q: 'Quelle boisson est la seule indispensable ?', options: ['L’eau', 'Les boissons énergisantes', 'Les jus de fruits'], answer: 0, why: 'L’eau est la seule boisson indispensable.' },
    ],
  },
  {
    id: 'sommeil', theme: 'recup', title: 'Le sommeil, ton meilleur allié', minutes: 2,
    body: [
      'La plupart des adultes ont besoin de 7 à 9 heures de sommeil par nuit.',
      'Le sommeil aide la récupération musculaire, la concentration et la régulation de l’appétit.',
      'Repères : horaires réguliers, écrans coupés un peu avant le coucher, chambre fraîche et sombre.',
    ],
    keyPoint: '7 à 9 heures par nuit, à heures régulières.',
    source: 'National Sleep Foundation, durées de sommeil recommandées (2015) ; Inserm, dossier sommeil.',
    quiz: [
      { q: 'Combien d’heures de sommeil la plupart des adultes ont-ils besoin ?', options: ['4 à 5 heures', '7 à 9 heures', '11 à 12 heures'], answer: 1, why: 'Le repère pour la plupart des adultes est de 7 à 9 heures.' },
    ],
  },
  {
    id: 'courbatures', theme: 'recup', title: 'Courbatures : normales ou pas ?', minutes: 2,
    body: [
      'Les courbatures apparaissent souvent 24 à 72 heures après un effort nouveau ou plus intense. Elles sont normales et passent en quelques jours.',
      'Bouger doucement (marche, vélo léger) aide souvent à se sentir mieux.',
      'Une douleur vive, soudaine, articulaire, ou qui ne passe pas n’est pas une courbature : arrête et consulte.',
    ],
    keyPoint: 'Courbature = gêne diffuse qui passe en quelques jours. Douleur vive = on arrête.',
    source: 'Repères généraux de médecine du sport.',
    quiz: [
      { q: 'Une douleur vive et soudaine pendant un exercice…', options: ['C’est une courbature, on continue', 'On arrête et on consulte si elle persiste'], answer: 1, why: 'Une douleur vive et soudaine n’est pas une courbature : on arrête.' },
    ],
  },
];

export type Term = { term: string; def: string };
export const GLOSSARY: Term[] = [
  { term: 'Amplitude', def: 'Distance parcourue par le mouvement. Une amplitude complète travaille le muscle sur toute sa longueur.' },
  { term: 'Calorie (kcal)', def: 'Unité d’énergie apportée par les aliments ou dépensée par le corps.' },
  { term: 'Charge', def: 'Poids soulevé (barre, haltère, machine), en kilos.' },
  { term: 'Déficit calorique', def: 'Manger un peu moins d’énergie que ce que l’on dépense, sur la durée.' },
  { term: 'Double progression', def: 'Augmenter d’abord les répétitions jusqu’au haut de la fourchette, puis la charge.' },
  { term: 'Échec', def: 'Moment où l’on ne peut plus faire une répétition correcte de plus.' },
  { term: 'Fibres', def: 'Parties des végétaux que l’on ne digère pas entièrement ; repère : 30 g par jour.' },
  { term: 'Gainage', def: 'Exercice où l’on tient une position (planche) pour renforcer la ceinture abdominale.' },
  { term: 'Glucides', def: 'Source d’énergie principale : céréales, féculents, fruits, sucres.' },
  { term: 'Isolation', def: 'Exercice qui sollicite surtout un muscle (curl, élévations latérales).' },
  { term: 'Lipides', def: 'Graisses alimentaires, indispensables en quantité modérée (huiles, oléagineux, poissons gras).' },
  { term: 'Macros', def: 'Les trois grandes familles de nutriments qui apportent de l’énergie : protéines, glucides, lipides.' },
  { term: 'Polyarticulaire', def: 'Exercice qui fait bouger plusieurs articulations et plusieurs muscles (squat, développé couché, rowing).' },
  { term: 'PF (Points FITAIA)', def: 'Points gagnés par les actions réelles (repas notés, défis, séances). Ils font avancer ton Parcours et ne s’achètent pas.' },
  { term: 'Protéines', def: 'Nutriments qui construisent et réparent les tissus, dont les muscles.' },
  { term: 'Récupération', def: 'Temps et conditions (sommeil, repas, repos) qui permettent au corps de s’adapter à l’effort.' },
  { term: 'Répétition', def: 'Un mouvement complet d’un exercice.' },
  { term: 'Repos', def: 'Pause entre deux séries ; 1 à 3 minutes selon l’objectif.' },
  { term: 'RPE', def: 'Effort perçu de 1 à 10 ; RPE 8 = environ 2 répétitions en réserve.' },
  { term: 'Série', def: 'Suite de répétitions sans pause.' },
  { term: 'Série dégressive', def: 'On baisse la charge sans pause à la fin d’une série pour continuer quelques répétitions.' },
  { term: 'Superset', def: 'Deux exercices enchaînés sans repos entre eux.' },
  { term: 'Surcharge progressive', def: 'Demander un peu plus au muscle avec le temps (charge, répétitions, séries).' },
  { term: 'Volume', def: 'Quantité de travail : séries × répétitions × charge.' },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function searchGlossary(q: string): Term[] {
  const f = fold(q.trim());
  const list = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'fr'));
  if (!f) return list;
  return list.filter((t) => fold(t.term).includes(f) || fold(t.def).includes(f)).sort((a, b) => Number(fold(b.term).includes(f)) - Number(fold(a.term).includes(f)));
}

/** Prochaine leçon conseillée : la première non lue dans l'ordre du parcours (les thèmes y sont déjà ordonnés). */
export function nextLesson(read: string[]): Lesson | null {
  return LESSONS.find((l) => !read.includes(l.id)) ?? null;
}

export const THEMES = Object.keys(THEME_LABEL) as Theme[];

/** Avancement par thème : leçons lues sur le total (les identifiants inconnus, d'une ancienne version, sont ignorés). */
export function themeProgress(read: string[]): { theme: Theme; label: string; done: number; total: number }[] {
  return THEMES.map((theme) => {
    const list = LESSONS.filter((l) => l.theme === theme);
    return { theme, label: THEME_LABEL[theme], done: list.filter((l) => read.includes(l.id)).length, total: list.length };
  });
}

/** Score d'un quiz : bonnes réponses sur le nombre de questions répondues (une réponse hors limites ne compte pas). */
export function quizScore(lesson: Lesson, picked: (number | null)[]): { right: number; answered: number; total: number } {
  let right = 0;
  let answered = 0;
  lesson.quiz.forEach((q, i) => {
    const p = picked[i];
    if (p == null || p < 0 || p >= q.options.length) return;
    answered += 1;
    if (p === q.answer) right += 1;
  });
  return { right, answered, total: lesson.quiz.length };
}
