/**
 * Plan des rappels (FITAIA 2.0, module 19) : quels rappels, à quelle heure, quel jour. Logique pure, testée dans
 * tests/reminders.test.ts. Règles :
 *  - plage silencieuse : un rappel qui y tombe est décalé à la fin de la plage (jamais supprimé en silence) ;
 *  - regroupement : deux rappels à moins d'une heure d'écart le même jour n'en font qu'un ;
 *  - 3 rappels différents au maximum (défi, soir, bilan du dimanche) : jamais de relance en rafale.
 */
export type ReminderKind = 'defi' | 'soir' | 'bilan';
export type ReminderSetting = { on: boolean; at: number }; // at = minutes depuis minuit
export type ReminderPrefs = {
  enabled: boolean;
  defi: ReminderSetting;
  soir: ReminderSetting;
  bilan: ReminderSetting; // le dimanche
  quiet: { on: boolean; from: number; to: number };
};

export const DEFAULT_PREFS: ReminderPrefs = {
  enabled: true,
  defi: { on: true, at: 12 * 60 + 15 },
  soir: { on: true, at: 19 * 60 + 30 },
  bilan: { on: true, at: 18 * 60 },
  quiet: { on: true, from: 22 * 60, to: 8 * 60 },
};

export const REMINDER_TEXT: Record<ReminderKind, { label: string; title: string; body: string; url: string }> = {
  defi: { label: 'Défi du jour', title: 'Fenêtre d’entraînement ouverte', body: 'Tes pompes t’attendent. Pas de code de triche : la caméra compte tout.', url: '/defis' },
  soir: { label: 'Rappel du soir', title: 'Ta fenêtre se ferme à minuit', body: 'Un défi et un repas noté, et tes niveaux montent.', url: '/' },
  bilan: { label: 'Bilan du dimanche', title: 'Ton bilan de la semaine est prêt', body: 'Ce que tu as fait cette semaine, et une piste pour la suivante.', url: '/bilan' },
};

/** Jours au format des déclencheurs hebdomadaires d'expo-notifications : 1 = dimanche … 7 = samedi. */
export const WEEKDAY_LABEL = ['', 'Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const SUNDAY = 1;

export type PlannedReminder = { id: string; weekday: number; at: number; kinds: ReminderKind[]; title: string; body: string; url: string };

export const hhmm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

/** Vrai si `m` tombe dans la plage [from, to[ (la plage peut passer minuit). */
export function inQuiet(m: number, q: ReminderPrefs['quiet']): boolean {
  if (!q.on || q.from === q.to) return false;
  return q.from < q.to ? m >= q.from && m < q.to : m >= q.from || m < q.to;
}

export const ID_PREFIX = 'fitaia-rappel-';

export function planReminders(p: ReminderPrefs): PlannedReminder[] {
  if (!p.enabled) return [];
  const out: PlannedReminder[] = [];
  for (let weekday = 1; weekday <= 7; weekday++) {
    const items: { kind: ReminderKind; at: number }[] = [];
    for (const kind of ['defi', 'soir', 'bilan'] as ReminderKind[]) {
      const s = p[kind];
      if (!s.on || (kind === 'bilan' && weekday !== SUNDAY)) continue;
      items.push({ kind, at: inQuiet(s.at, p.quiet) ? p.quiet.to : s.at });
    }
    items.sort((a, b) => a.at - b.at);
    // regroupement : un rappel absorbe ceux qui suivent à moins de 60 minutes
    const groups: { at: number; kinds: ReminderKind[] }[] = [];
    for (const it of items) {
      const last = groups[groups.length - 1];
      if (last && it.at - last.at < 60) last.kinds.push(it.kind);
      else groups.push({ at: it.at, kinds: [it.kind] });
    }
    groups.forEach((g, i) => {
      const main = REMINDER_TEXT[g.kinds.includes('bilan') ? 'bilan' : g.kinds[0]];
      const body = g.kinds.length > 1 ? g.kinds.map((k) => REMINDER_TEXT[k].label).join(' et ') + ' : ' + main.body.charAt(0).toLowerCase() + main.body.slice(1) : main.body;
      out.push({ id: ID_PREFIX + weekday + '-' + i, weekday, at: g.at, kinds: g.kinds, title: main.title, body, url: main.url });
    });
  }
  return out;
}

/** Résumé lisible : les rappels identiques tous les jours sont regroupés en « Tous les jours ». */
export function planSummary(plan: PlannedReminder[]): string[] {
  const key = (r: PlannedReminder) => r.at + '|' + r.kinds.join('+');
  const byKey = new Map<string, PlannedReminder[]>();
  for (const r of plan) byKey.set(key(r), [...(byKey.get(key(r)) ?? []), r]);
  return [...byKey.values()]
    .sort((a, b) => a[0].at - b[0].at || a.length - b.length)
    .map((rs) => {
      const days = rs.length === 7 ? 'Tous les jours' : rs.length === 6 ? 'Sauf le dimanche' : rs.map((r) => WEEKDAY_LABEL[r.weekday]).join(', ');
      return days + ' à ' + hhmm(rs[0].at) + ' : ' + rs[0].kinds.map((k) => REMINDER_TEXT[k].label.toLowerCase()).join(' + ');
    });
}

/** Rappels programmés par d'anciennes versions (sans identifiant FITAIA) : reconnus à leur titre. */
export const LEGACY_TITLES = ['Fenêtre d’entraînement ouverte', 'Ta fenêtre se ferme à minuit'];
