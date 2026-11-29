/**
 * Rappels : notifications locales (programmées sur le téléphone, aucun serveur), d'après les réglages de « Rappels »
 * (src/store/useReminders.ts) et le plan de src/services/reminderPlan.ts (plage silencieuse, regroupement).
 * La personne peut refuser : rien n'est alors programmé, l'app marche pareil.
 * Seuls les rappels FITAIA sont remplacés : le minuteur du mode cuisine n'est jamais touché.
 */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { ID_PREFIX, LEGACY_TITLES, planReminders, type ReminderPrefs } from './reminderPlan';
import { prefsOf, useReminders } from '@/store/useReminders';

async function clearOurs() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    if (n.identifier.startsWith(ID_PREFIX) || LEGACY_TITLES.includes(n.content.title ?? '')) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {});
    }
  }
}

/** Programme le plan. `ask` : demande l'autorisation si elle n'a pas encore été donnée. Renvoie false si refusé ou indisponible. */
export async function applyReminders(prefs: ReminderPrefs = prefsOf(useReminders.getState()), ask = true): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (ask && prefs.enabled ? (await Notifications.requestPermissionsAsync()).granted : false);
    await clearOurs();
    if (!granted || !prefs.enabled) return granted;
    for (const r of planReminders(prefs)) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: r.title, body: r.body, data: { url: r.url } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: r.weekday, hour: Math.floor(r.at / 60), minute: r.at % 60 },
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** Fin de la révélation du perso : premiers rappels avec les réglages par défaut. */
export function scheduleDailyMissions(): Promise<boolean> {
  return applyReminders();
}
