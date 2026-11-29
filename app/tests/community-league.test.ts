/** Ligue de la semaine (src/community/services/league.ts). */
import { DEFAULT_PRIVACY } from '../src/community/models/types';
import type { CommunityProfile } from '../src/community/models/types';
import { emptyState, SocialEngine } from '../src/community/services/engine';
import { demoWeekPoints, leagueDaysLeft, leagueEndLabel, leagueExcerpt, leagueNudge, leagueWeek, weeklyLeague, LEAGUE_CAP } from '../src/community/services/league';
import { createCheck } from './helpers/check';

const t = createCheck();
const DAY = 86400000;
// jeudi 3 décembre 2026, 12 h à Paris (UTC+1)
const NOW = Date.UTC(2026, 11, 3, 11);
const P = (id: string, o: Partial<CommunityProfile> = {}): CommunityProfile => ({
  userId: id, displayName: id, avatarId: 'a:' + id, language: 'fr', ageRange: '25-30', timezone: 'Europe/Paris', utcOffset: 1,
  goalCategory: 'perdre', points: 800, highestHistoricalPoints: 800, slots: ['soir'], activities: ['marche'], support: ['encouragement'],
  helpfulnessScore: 0, joinedAt: NOW - 30 * DAY, lastActiveAt: NOW, privacy: { ...DEFAULT_PRIVACY }, ...o,
});
const eng = (ps: CommunityProfile[]) => {
  const s = emptyState();
  for (const p of ps) s.profiles[p.userId] = p;
  return new SocialEngine(s);
};

// calendrier de la ligue (Paris)
t.ok(leagueWeek(NOW) === '2026-11-30', 'semaine du lundi 30/11');
t.ok(leagueDaysLeft(NOW) === 4, 'jeudi : encore 4 jours (jeudi à dimanche)');
t.ok(leagueDaysLeft(Date.UTC(2026, 11, 6, 22, 59)) === 1, 'dimanche 23 h 59 Paris : dernier jour');
t.ok(leagueWeek(Date.UTC(2026, 11, 6, 23, 0)) === '2026-12-07', 'lundi 0 h Paris : nouvelle semaine');
t.ok(leagueEndLabel(Date.UTC(2026, 11, 6, 20)) === 'Dernier jour : fin ce soir à minuit', 'libellé du dernier jour');
t.ok(leagueEndLabel(NOW).includes('encore 4 jours'), 'libellé avec jours restants');

// serveur : valeurs de la carte publique
const server = eng([P('me', { weekPoints: 120 }), P('a', { displayName: 'Lina', weekPoints: 300 }), P('b', { displayName: 'Yanis', weekPoints: 120 }), P('c', { displayName: 'Sam', weekPoints: 0 }), P('d', { displayName: 'Zoé', weekPoints: 90 })]);
const rows = weeklyLeague(server, 'me', NOW, 100)!;
t.ok(rows.map((r) => r.name).join(',') === 'Lina,Toi,Yanis,Zoé', 'tri par PF, 0 PF absent (sauf moi), moi avant un ex aequo');
t.ok(rows[1].rank === 2 && rows[2].rank === 2 && rows[3].rank === 4, 'ex aequo : même rang, puis rang 4');
t.ok(rows[1].points === 120, 'mes PF : le plus grand du serveur (120) et du téléphone (100)');
t.ok(rows.every((r) => !r.simulated), 'serveur : rien de simulé');
t.ok(leagueNudge(rows) === '180 PF pour passer devant Lina (un repas noté = 5 PF, un défi réussi = 50 PF).', 'écart avec la place au-dessus');
const capped = weeklyLeague(eng([P('me'), P('x', { weekPoints: 99999 })]), 'me', NOW, 0)!;
t.ok(capped[0].points === LEAGUE_CAP, 'PF bornés à ' + LEAGUE_CAP);

// blocage
const blocked = eng([P('me', { weekPoints: 10 }), P('a', { weekPoints: 50 })]);
blocked.block('me', 'a');
t.ok(weeklyLeague(blocked, 'me', NOW, 10)!.every((r) => r.userId !== 'a'), 'membre bloqué absent');

// serveur sans la migration 0008 : pas de ligue (rien d'inventé)
t.ok(weeklyLeague(eng([P('me'), P('a')]), 'me', NOW, 40) === null, 'pas de week_points ni de démo : ligue masquée');

// démonstration locale : valeurs signalées, stables, croissantes
const demo = eng([P('me'), P('demo_sarah', { demo: true, displayName: 'Sarah' }), P('demo_adam', { demo: true, displayName: 'Adam' })]);
const d1 = weeklyLeague(demo, 'me', NOW, 65)!;
t.ok(d1.filter((r) => !r.me).every((r) => r.simulated) && !d1.find((r) => r.me)!.simulated, 'démo : profils simulés signalés, ma ligne réelle');
t.ok(d1.find((r) => r.me)!.points === 65, 'démo : mes vrais PF de la semaine');
t.ok(demoWeekPoints('demo_sarah', NOW) === demoWeekPoints('demo_sarah', NOW + 3600000), 'démo stable dans la journée');
t.ok(demoWeekPoints('demo_sarah', NOW + DAY) > demoWeekPoints('demo_sarah', NOW), 'démo croissante au fil de la semaine');
t.ok(demoWeekPoints('demo_sarah', Date.UTC(2026, 11, 7, 11)) <= 59, 'lundi suivant : la démo repart de bas');

// extrait
const many = weeklyLeague(eng([P('me', { weekPoints: 5 }), ...['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => P(id, { weekPoints: 100 - i }))]), 'me', NOW, 0)!;
const ex = leagueExcerpt(many, 5);
t.ok(ex.head.length === 5 && ex.mine?.me === true && ex.mine.rank === 7, 'extrait : 5 premiers + ma ligne (7e)');
t.ok(leagueExcerpt(rows, 5).mine === null, 'extrait : pas de doublon si je suis dans le haut');
t.ok(leagueNudge(weeklyLeague(eng([P('me', { weekPoints: 50 })]), 'me', NOW, 0)!).startsWith('Personne d’autre'), 'seul : invitation');

console.log(t.count() + ' vérifications OK');
