/** Plan des rappels (src/services/reminderPlan.ts). */
import { DEFAULT_PREFS, inQuiet, planReminders, planSummary, SUNDAY, type ReminderPrefs } from '../src/services/reminderPlan';
import { createCheck } from './helpers/check';

const t = createCheck();
const P = (o: Partial<ReminderPrefs> = {}): ReminderPrefs => ({ ...DEFAULT_PREFS, ...o });
const H = (h: number, m = 0) => h * 60 + m;

const def = planReminders(P());
t.ok(def.length === 15, 'par défaut : 2 rappels × 7 jours + le bilan du dimanche (' + def.length + ')');
t.ok(def.filter((r) => r.weekday === SUNDAY).map((r) => r.kinds.join('+')).join(',') === 'defi,bilan,soir', 'dimanche : défi, bilan 18 h, soir 19 h 30');
t.ok(new Set(def.map((r) => r.id)).size === def.length && def.every((r) => r.id.startsWith('fitaia-rappel-')), 'identifiants uniques et propres à FITAIA');
t.ok(planSummary(def).join(' | ') === 'Tous les jours à 12:15 : défi du jour | Dimanche à 18:00 : bilan du dimanche | Tous les jours à 19:30 : rappel du soir', 'résumé : ' + planSummary(def).join(' | '));

// regroupement
const close = planReminders(P({ bilan: { on: true, at: H(19) } }));
const sun = close.filter((r) => r.weekday === SUNDAY);
t.ok(sun.length === 2 && sun[1].kinds.join('+') === 'bilan+soir' && sun[1].at === H(19), 'bilan 19 h et soir 19 h 30 : un seul rappel à 19 h le dimanche');
t.ok(sun[1].title === 'Ton bilan de la semaine est prêt' && sun[1].body.startsWith('Bilan du dimanche et Rappel du soir'), 'texte regroupé');
t.ok(sun[1].url === '/bilan', 'le rappel regroupé ouvre le bilan');
t.ok(close.filter((r) => r.weekday !== SUNDAY).every((r) => r.kinds.length === 1), 'les autres jours ne changent pas');

// plage silencieuse
t.ok(inQuiet(H(23), DEFAULT_PREFS.quiet) && inQuiet(H(7, 59), DEFAULT_PREFS.quiet) && !inQuiet(H(8), DEFAULT_PREFS.quiet), 'plage 22 h → 8 h (passe minuit)');
t.ok(inQuiet(H(13), { on: true, from: H(12), to: H(14) }) && !inQuiet(H(14), { on: true, from: H(12), to: H(14) }), 'plage dans la journée');
const late = planReminders(P({ soir: { on: true, at: H(22, 30) } }));
t.ok(late.filter((r) => r.kinds.includes('soir')).every((r) => r.at === H(8)), 'rappel à 22 h 30 en plage silencieuse : décalé à 8 h');
const noQuiet = planReminders(P({ soir: { on: true, at: H(22, 30) }, quiet: { ...DEFAULT_PREFS.quiet, on: false } }));
t.ok(noQuiet.filter((r) => r.kinds.includes('soir')).every((r) => r.at === H(22, 30)), 'sans plage silencieuse : heure choisie');

// interrupteurs
t.ok(planReminders(P({ enabled: false })).length === 0, 'tout couper : aucun rappel');
t.ok(planReminders(P({ defi: { on: false, at: H(12) }, soir: { on: false, at: H(19) } })).length === 1, 'seulement le bilan : 1 rappel (dimanche)');
t.ok(planReminders(P({ bilan: { on: false, at: H(18) } })).length === 14, 'sans bilan : 14');
t.ok(planSummary(planReminders(P({ defi: { on: true, at: H(18, 30) } }))).some((l) => l.startsWith('Sauf le dimanche')), 'résumé : « sauf le dimanche » quand le dimanche est regroupé');

console.log(t.count() + ' vérifications OK');
