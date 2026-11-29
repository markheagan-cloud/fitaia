/**
 * Planificateur de repas et liste de courses, logique pure (tests/planner.test.ts).
 * Une semaine = 7 jours à partir d'aujourd'hui, 3 moments (matin, midi, soir), chaque case = une recette du catalogue et
 * un nombre de portions préparées (1 portion est mangée : les calories du jour comptent 1 portion, les courses toutes).
 * Le remplissage automatique réutilise le moteur de recettes (goûts, allergies, régime, objectif) et varie les plats.
 */
import { RECIPES, type Recipe } from '@/data/recipes';
import { perServing, resolve, type Macros } from './nutrition';
import { mainFamily, rankRecipes, type RankInput } from '@/coach/recipes';

export type PlanSlot = 'matin' | 'midi' | 'soir';
export const PLAN_SLOTS: PlanSlot[] = ['matin', 'midi', 'soir'];
export const PLAN_SLOT_LABEL: Record<PlanSlot, string> = { matin: 'Petit-déjeuner', midi: 'Déjeuner', soir: 'Dîner' };
/** Part des calories du jour visée par moment (repère pour choisir, jamais une contrainte). */
export const SLOT_SHARE: Record<PlanSlot, number> = { matin: 0.25, midi: 0.375, soir: 0.375 };
const SLOT_HOUR: Record<PlanSlot, number> = { matin: 8, midi: 12, soir: 20 };

export type PlanItem = { id: string; servings: number };
export type PlanDay = Partial<Record<PlanSlot, PlanItem>>;
export type Plan = Record<string, PlanDay>;

const byId = (id: string, recipes: Recipe[] = RECIPES) => recipes.find((r) => r.id === id);
export const recipeOf = byId;

/** Calories et macros mangées sur un jour planifié (1 portion par repas). */
export function planDayMacros(day: PlanDay | undefined, recipes: Recipe[] = RECIPES): Macros & { meals: number } {
  const out = { kcal: 0, p: 0, g: 0, l: 0, meals: 0 };
  for (const s of PLAN_SLOTS) {
    const it = day?.[s];
    const r = it && byId(it.id, recipes);
    if (!r) continue;
    const m = perServing(r);
    out.kcal += m.kcal;
    out.p += m.p;
    out.g += m.g;
    out.l += m.l;
    out.meals += 1;
  }
  return { kcal: Math.round(out.kcal), p: Math.round(out.p), g: Math.round(out.g), l: Math.round(out.l), meals: out.meals };
}

export type AutoInput = Pick<RankInput, 'prefs' | 'tastes' | 'goal' | 'now'> & { kcalGoal: number };

/**
 * Remplit les cases vides des jours `keys` (les cases déjà choisies ne bougent pas). Pour chaque case : la recette la
 * mieux classée pour ce moment qui n'est ni déjà dans la journée, ni la veille ou le lendemain, ni déjà 2 fois dans la semaine, et dont
 * l'aliment principal n'est pas déjà dans la journée ; on relâche ces règles une à une s'il ne reste rien.
 */
export function autoPlan(plan: Plan, keys: string[], input: AutoInput, recipes: Recipe[] = RECIPES): Plan {
  const next: Plan = Object.fromEntries(Object.entries(plan).map(([k, d]) => [k, { ...d }]));
  const uses = new Map<string, number>();
  for (const k of keys) for (const s of PLAN_SLOTS) { const id = next[k]?.[s]?.id; if (id) uses.set(id, (uses.get(id) ?? 0) + 1); }
  const ranked: Record<PlanSlot, Recipe[]> = {
    matin: rank('matin'),
    midi: rank('midi'),
    soir: rank('soir'),
  };
  function rank(s: PlanSlot): Recipe[] {
    return rankRecipes(
      { prefs: input.prefs, tastes: input.tastes, goal: input.goal, now: input.now, hour: SLOT_HOUR[s], remainingKcal: Math.round(input.kcalGoal * SLOT_SHARE[s]), moment: s === 'matin' ? 'matin' : 'repas' },
      recipes,
    ).map((x) => x.recipe);
  }
  keys.forEach((k, i) => {
    const day: PlanDay = { ...(next[k] ?? {}) };
    // la veille et le lendemain (déjà choisi à la main, ou déjà rempli) : pas le même plat deux jours de suite
    const near = [i > 0 ? next[keys[i - 1]] : undefined, i < keys.length - 1 ? next[keys[i + 1]] : undefined];
    const prevIds = new Set(near.flatMap((d) => PLAN_SLOTS.map((s) => d?.[s]?.id)).filter(Boolean) as string[]);
    for (const s of PLAN_SLOTS) {
      if (day[s]) continue;
      const list = ranked[s];
      if (!list.length) continue;
      const dayIds = new Set(PLAN_SLOTS.map((x) => day[x]?.id).filter(Boolean) as string[]);
      const dayMains = new Set([...dayIds].map((id) => byId(id, recipes)).filter((r): r is Recipe => !!r).map(mainFamily));
      const rules: ((r: Recipe) => boolean)[] = [
        (r) => !dayIds.has(r.id) && !prevIds.has(r.id) && (uses.get(r.id) ?? 0) < 2 && !dayMains.has(mainFamily(r)),
        (r) => !dayIds.has(r.id) && !prevIds.has(r.id) && (uses.get(r.id) ?? 0) < 2,
        (r) => !dayIds.has(r.id) && (uses.get(r.id) ?? 0) < 3,
        (r) => !dayIds.has(r.id),
      ];
      const pick = rules.map((ok) => list.find(ok)).find(Boolean);
      if (!pick) continue;
      day[s] = { id: pick.id, servings: 1 };
      uses.set(pick.id, (uses.get(pick.id) ?? 0) + 1);
    }
    next[k] = day;
  });
  return next;
}

/** Garde seulement les jours de `keys` (supprime le passé) et les cases dont la recette existe encore. */
export function prunePlan(plan: Plan, keys: string[], recipes: Recipe[] = RECIPES): Plan {
  const keep = new Set(keys);
  const out: Plan = {};
  for (const [k, d] of Object.entries(plan)) {
    if (!keep.has(k)) continue;
    const day: PlanDay = {};
    for (const s of PLAN_SLOTS) if (d[s] && byId(d[s]!.id, recipes)) day[s] = d[s];
    if (Object.keys(day).length) out[k] = day;
  }
  return out;
}

// --- Liste de courses ---

export type Aisle = 'fruits-legumes' | 'viandes-poissons' | 'cremerie' | 'feculents' | 'epicerie' | 'placard';
export const AISLES: Aisle[] = ['fruits-legumes', 'viandes-poissons', 'cremerie', 'feculents', 'epicerie', 'placard'];
export const AISLE_LABEL: Record<Aisle, string> = {
  'fruits-legumes': 'Fruits et légumes',
  'viandes-poissons': 'Viandes, poissons, œufs',
  cremerie: 'Crèmerie',
  feculents: 'Féculents et pain',
  epicerie: 'Épicerie',
  placard: 'Placard (à vérifier)',
};

/** Rayon de chaque aliment du catalogue (et des remplacements). Testé : aucun aliment de recette sans rayon. */
export const AISLE_OF: Record<string, Aisle> = {
  Avocat: 'fruits-legumes', Banane: 'fruits-legumes', 'Brocolis cuits': 'fruits-legumes', Champignons: 'fruits-legumes', Concombre: 'fruits-legumes',
  'Courgette cuite': 'fruits-legumes', 'Épinards cuits': 'fruits-legumes', Fraises: 'fruits-legumes', 'Haricots verts cuits': 'fruits-legumes', Kiwi: 'fruits-legumes',
  Mangue: 'fruits-legumes', Myrtilles: 'fruits-legumes', Oignon: 'fruits-legumes', 'Patate douce cuite': 'fruits-legumes', Poivron: 'fruits-legumes',
  Pomme: 'fruits-legumes', 'Pomme de terre vapeur': 'fruits-legumes', 'Salade verte': 'fruits-legumes', Tomate: 'fruits-legumes', 'Petits pois cuits': 'fruits-legumes',
  'Blanc de poulet grillé': 'viandes-poissons', 'Bœuf (rumsteck)': 'viandes-poissons', 'Cabillaud cuit': 'viandes-poissons', 'Crevettes cuites': 'viandes-poissons',
  'Escalope de dinde': 'viandes-poissons', 'Jambon blanc': 'viandes-poissons', 'Saumon cuit': 'viandes-poissons', 'Steak haché 5 %': 'viandes-poissons',
  'Œuf entier': 'viandes-poissons', 'Tofu ferme': 'viandes-poissons',
  Emmental: 'cremerie', Feta: 'cremerie', 'Fromage blanc 3 %': 'cremerie', 'Lait demi-écrémé': 'cremerie', Mozzarella: 'cremerie', Skyr: 'cremerie',
  'Yaourt grec 0 %': 'cremerie', 'Yaourt au soja nature': 'cremerie', 'Boisson au soja': 'cremerie', 'Lait d’amande': 'cremerie',
  'Riz basmati cuit': 'feculents', 'Riz complet cuit': 'feculents', 'Pâtes complètes cuites': 'feculents', 'Pâtes cuites': 'feculents', 'Quinoa cuit': 'feculents',
  'Semoule / couscous cuit': 'feculents', 'Pain complet': 'feculents', 'Pain blanc (baguette)': 'feculents', 'Tortilla de blé': 'feculents', 'Flocons d’avoine': 'feculents',
  'Lentilles cuites': 'epicerie', 'Pois chiches cuits': 'epicerie', 'Haricots rouges cuits': 'epicerie', 'Thon en boîte au naturel': 'epicerie',
  'Tomates concassées (conserve)': 'epicerie', 'Maïs doux': 'epicerie', Amandes: 'epicerie', Noix: 'epicerie', 'Graines de chia': 'epicerie',
  'Beurre de cacahuète': 'epicerie', Miel: 'epicerie', 'Whey (poudre)': 'epicerie',
  'Huile d’olive': 'placard', 'Jus de citron': 'placard', 'Sauce soja': 'placard',
};

/** Unités que l'on achète à la pièce ; les cuillères et poignées passent en grammes. */
const SPOON = new Set(['c. à soupe', 'c. à café', 'poignée']);

export type ShopItem = {
  food: string;
  name: string;
  aisle: Aisle;
  /** Texte de quantité à acheter (« 3 œufs », « 150 g cru », « à vérifier »). */
  qty: string;
  /** Grammes d'aliment tel qu'acheté (cru pour les féculents). */
  grams: number;
  /** Recettes qui l'utilisent (noms). */
  for: string[];
  /** Déjà dans « Mon frigo ». */
  have: boolean;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const roundUp = (g: number) => (g < 50 ? Math.ceil(g / 5) * 5 : Math.ceil(g / 10) * 10);

/** Liste de courses des jours `keys` : quantités additionnées (portions préparées), par rayon, frigo signalé. */
export function shoppingList(plan: Plan, keys: string[], fridge: string[] = [], recipes: Recipe[] = RECIPES): ShopItem[] {
  type Acc = { food: string; name: string; grams: number; count: number; unit?: [string, string]; countable: boolean; pantry: boolean; cru: boolean; for: Set<string> };
  const acc = new Map<string, Acc>();
  for (const k of keys) {
    for (const s of PLAN_SLOTS) {
      const it = plan[k]?.[s];
      const r = it && byId(it.id, recipes);
      if (!r || !it) continue;
      const servings = Math.max(1, Math.min(8, Math.round(it.servings)));
      resolve(r, servings).forEach((ing, i) => {
        if (ing.removed) return;
        const src = r.ingredients[i];
        const raw = src.cru && !ing.swapped ? ing.g / src.cru : ing.g;
        const countable = !ing.swapped && !!src.n && !!src.unit && !SPOON.has(src.unit[0]);
        const cur = acc.get(ing.food);
        if (!cur) {
          acc.set(ing.food, { food: ing.food, name: ing.name, grams: raw, count: countable ? src.n! * servings : 0, unit: countable ? src.unit : undefined, countable, pantry: ing.pantry, cru: !!src.cru && !ing.swapped, for: new Set([r.name]) });
        } else {
          cur.grams += raw;
          cur.count += countable ? src.n! * servings : 0;
          cur.countable = cur.countable && countable;
          cur.cru = cur.cru || (!!src.cru && !ing.swapped);
          cur.for.add(r.name);
        }
      });
    }
  }
  const have = new Set(fridge);
  return [...acc.values()]
    .map((a) => {
      const aisle: Aisle = a.pantry ? 'placard' : AISLE_OF[a.food] ?? 'epicerie';
      let qty: string;
      if (aisle === 'placard') qty = 'à vérifier';
      else if (a.countable && a.unit) {
        const n = Math.ceil(a.count - 1e-9);
        qty = n + ' ' + (n > 1 ? a.unit[1] : a.unit[0]);
      } else {
        qty = roundUp(a.grams) + ' g' + (a.cru ? ' (poids cru)' : '');
      }
      return { food: a.food, name: cap(a.name), aisle, qty, grams: Math.round(a.grams), for: [...a.for], have: have.has(a.food) };
    })
    .sort((x, y) => AISLES.indexOf(x.aisle) - AISLES.indexOf(y.aisle) || Number(x.have) - Number(y.have) || x.name.localeCompare(y.name, 'fr'));
}

/** La liste en texte, pour la partager (Messages, Notes…). Les articles cochés et ceux du frigo sont omis. */
export function shoppingText(items: ShopItem[], checked: string[], extras: { name: string; done: boolean }[] = []): string {
  const done = new Set(checked);
  const lines: string[] = ['Courses FITAIA'];
  for (const a of AISLES) {
    const list = items.filter((x) => x.aisle === a && !x.have && !done.has(x.food));
    if (!list.length) continue;
    lines.push('', AISLE_LABEL[a]);
    for (const x of list) lines.push('- ' + x.name + (a === 'placard' ? '' : ' : ' + x.qty));
  }
  const ex = extras.filter((e) => !e.done);
  if (ex.length) lines.push('', 'En plus', ...ex.map((e) => '- ' + e.name));
  return lines.join('\n');
}
