/**
 * Ligue de la semaine (FITAIA 2.0, lot 4b) : classement des membres par Points FITAIA gagnés depuis lundi 0 h (Paris).
 * Serveur : `week_points` de la carte publique (migration 0008, mêmes masquages que la carte : blocage, profil caché).
 * Démonstration locale : les profils de démo reçoivent des valeurs simulées (signalées), mes PF restent les vrais.
 * Règle produit : on classe des actions (PF), jamais des kilos ; personne n'est rétrogradé ni puni.
 */
import type { SocialEngine } from './engine';
import { addDays, daysBetween, dayKeyIn, weekKeyOf } from '@/platform/calendar';

export const LEAGUE_TZ = 'Europe/Paris';
/** Même borne que le serveur : au-delà, valeur douteuse (les points viennent du téléphone). */
export const LEAGUE_CAP = 3000;

export type LeagueRow = { userId: string; name: string; avatarId: string; points: number; rank: number; me: boolean; simulated: boolean };

export function leagueWeek(now: number): string {
  return weekKeyOf(dayKeyIn(LEAGUE_TZ, new Date(now)));
}

/** Jours restants, aujourd'hui compris (1 = dernier jour, fin ce soir à minuit). */
export function leagueDaysLeft(now: number): number {
  const today = dayKeyIn(LEAGUE_TZ, new Date(now));
  return daysBetween(today, addDays(weekKeyOf(today), 7));
}

export function leagueEndLabel(now: number): string {
  const d = leagueDaysLeft(now);
  return d <= 1 ? 'Dernier jour : fin ce soir à minuit' : 'Fin dimanche à minuit · encore ' + d + ' jours';
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** PF simulés d'un profil de démonstration : stables dans la semaine, croissants avec les jours écoulés. */
export function demoWeekPoints(userId: string, now: number): number {
  const elapsed = 8 - leagueDaysLeft(now); // lundi = 1 … dimanche = 7
  const pace = 15 + (hash(userId + leagueWeek(now)) % 45); // 15 à 59 PF par jour
  return Math.min(LEAGUE_CAP, pace * elapsed);
}

/**
 * Lignes de la ligue, triées (PF décroissants puis prénom). Ex aequo = même rang.
 * `myWeek` : mes PF de la semaine connus du téléphone (registre local), utilisés si le serveur n'a pas encore les miens.
 * Retourne null quand la ligue n'est pas disponible (serveur sans la migration 0008).
 */
export function weeklyLeague(e: SocialEngine, me: string, now: number, myWeek: number): LeagueRow[] | null {
  const profiles = Object.values(e.s.profiles);
  const hasServer = profiles.some((p) => typeof p.weekPoints === 'number');
  const hasDemo = profiles.some((p) => p.demo);
  if (!hasServer && !hasDemo) return null;
  const rows = profiles
    .filter((p) => p.userId === me || !e.isBlocked(me, p.userId))
    .map((p) => {
      const mine = p.userId === me;
      const simulated = !mine && !!p.demo && typeof p.weekPoints !== 'number';
      const raw = mine ? Math.max(myWeek, p.weekPoints ?? 0) : typeof p.weekPoints === 'number' ? p.weekPoints : p.demo ? demoWeekPoints(p.userId, now) : 0;
      return { userId: p.userId, name: mine ? 'Toi' : p.displayName, avatarId: mine ? 'moi' : p.avatarId, points: Math.min(LEAGUE_CAP, Math.max(0, Math.round(raw))), rank: 0, me: mine, simulated };
    })
    .filter((r) => r.me || r.points > 0);
  if (!rows.some((r) => r.me)) rows.push({ userId: me, name: 'Toi', avatarId: 'moi', points: Math.min(LEAGUE_CAP, Math.max(0, Math.round(myWeek))), rank: 0, me: true, simulated: false });
  rows.sort((a, b) => b.points - a.points || (a.me ? -1 : b.me ? 1 : a.name.localeCompare(b.name, 'fr')));
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1; });
  return rows;
}

/** Les `top` premiers, plus ma ligne si je n'y suis pas (affichée après un séparateur). */
export function leagueExcerpt(rows: LeagueRow[], top = 5): { head: LeagueRow[]; mine: LeagueRow | null } {
  const head = rows.slice(0, top);
  const mine = head.some((r) => r.me) ? null : rows.find((r) => r.me) ?? null;
  return { head, mine };
}

/** Phrase d'encouragement neutre : l'écart avec la place au-dessus, jamais une comparaison de corps. */
export function leagueNudge(rows: LeagueRow[]): string {
  const i = rows.findIndex((r) => r.me);
  if (i < 0) return '';
  const meRow = rows[i];
  if (rows.length === 1) return 'Personne d’autre dans la ligue pour l’instant. Invite quelqu’un à te rejoindre.';
  if (meRow.rank === 1) return rows.length > 1 && rows[1].points === meRow.points ? 'Ex aequo en tête : un repas noté suffit pour passer devant.' : 'Tu mènes la ligue cette semaine.';
  const above = rows.slice(0, i).reverse().find((r) => r.points > meRow.points);
  if (!above) return '';
  const gap = above.points - meRow.points;
  return gap + ' PF pour passer devant ' + above.name + ' (un repas noté = 5 PF, un défi réussi = 50 PF).';
}
