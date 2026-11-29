/**
 * Rappels (FITAIA 2.0, module 19) : choisir ses rappels et leurs heures, une plage silencieuse, et voir exactement ce
 * qui sera envoyé. Deux rappels proches sont regroupés ; rien n'arrive pendant la plage silencieuse.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2 } from '@/theme/tokens';
import { prefsOf, useReminders } from '@/store/useReminders';
import { applyReminders } from '@/services/reminders';
import { REMINDER_TEXT, hhmm, inQuiet, planReminders, planSummary, type ReminderKind, type ReminderSetting } from '@/services/reminderPlan';
import { StackHead } from '@/training/ui';
import { FitCard } from '@/ui/fit';
import { Toggle } from '@/community/components/kit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

const STEP = 15;
const wrap = (m: number) => ((m % 1440) + 1440) % 1440;

function TimeStepper({ value, onChange, label, disabled }: { value: number; onChange: (m: number) => void; label: string; disabled?: boolean }) {
  const t = useTheme();
  const btn = [styles.stepBtn, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }];
  return (
    <View style={[styles.stepper, { opacity: disabled ? 0.4 : 1 }]} pointerEvents={disabled ? 'none' : 'auto'} accessible accessibilityLabel={label + ' : ' + hhmm(value)} accessibilityRole="adjustable" accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onChange(wrap(value + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP)))}>
      <Press haptic="light" accessibilityLabel={'15 minutes plus tôt, ' + label} onPress={() => onChange(wrap(value - STEP))} style={btn}><Txt size={16} weight="bold">−</Txt></Press>
      <Txt size={16} weight="bold" num style={{ minWidth: 56, textAlign: 'center' }}>{hhmm(value)}</Txt>
      <Press haptic="light" accessibilityLabel={'15 minutes plus tard, ' + label} onPress={() => onChange(wrap(value + STEP))} style={btn}><Txt size={16} weight="bold">+</Txt></Press>
    </View>
  );
}

export default function Rappels() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const s = useReminders();
  const prefs = prefsOf(s);
  const plan = useMemo(() => planReminders(prefs), [prefs.enabled, prefs.defi, prefs.soir, prefs.bilan, prefs.quiet]); // eslint-disable-line react-hooks/exhaustive-deps
  const [denied, setDenied] = useState(false);

  // applique les réglages 600 ms après le dernier changement (pas une demande d'autorisation à chaque appui)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => { applyReminders(prefs).then((ok) => setDenied(!ok && prefs.enabled && Platform.OS !== 'web')); }, 600);
    return () => clearTimeout(id);
  }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps

  const setKind = (k: ReminderKind, v: Partial<ReminderSetting>) => s.set({ [k]: { ...prefs[k], ...v } });
  const rows: [ReminderKind, string][] = [['defi', 'Tous les jours'], ['soir', 'Tous les jours'], ['bilan', 'Le dimanche']];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Rappels" sub="Ce que FITAIA t’envoie, et quand" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <FitCard pad={4}>
          <Toggle on={prefs.enabled} onPress={() => s.set({ enabled: !prefs.enabled })} label="Recevoir des rappels" hint="Notifications du téléphone, programmées sur place : aucun serveur." />
        </FitCard>

        {prefs.enabled ? (
          <>
            {rows.map(([k, when]) => (
              <FitCard key={k} pad={4} style={{ gap: 0 }}>
                <Toggle on={prefs[k].on} onPress={() => setKind(k, { on: !prefs[k].on })} label={REMINDER_TEXT[k].label} hint={when + ' · «\u00A0' + REMINDER_TEXT[k].title + '\u00A0»'} />
                <View style={styles.timeRow}>
                  <Txt size={13} color={t.ink2} style={{ flex: 1 }}>{inQuiet(prefs[k].at, prefs.quiet) ? 'Dans ta plage silencieuse : envoyé à ' + hhmm(prefs.quiet.to) : 'Heure'}</Txt>
                  <TimeStepper value={prefs[k].at} onChange={(m) => setKind(k, { at: m })} label={'Heure, ' + REMINDER_TEXT[k].label} disabled={!prefs[k].on} />
                </View>
              </FitCard>
            ))}

            <FitCard pad={4} style={{ gap: 0 }}>
              <Toggle on={prefs.quiet.on} onPress={() => s.set({ quiet: { ...prefs.quiet, on: !prefs.quiet.on } })} label="Plage silencieuse" hint="Aucun rappel pendant cette plage : il arrive à la fin." />
              <View style={styles.timeRow}>
                <Txt size={13} color={t.ink2} style={{ flex: 1 }}>De</Txt>
                <TimeStepper value={prefs.quiet.from} onChange={(m) => s.set({ quiet: { ...prefs.quiet, from: m } })} label="Début de la plage silencieuse" disabled={!prefs.quiet.on} />
              </View>
              <View style={styles.timeRow}>
                <Txt size={13} color={t.ink2} style={{ flex: 1 }}>À</Txt>
                <TimeStepper value={prefs.quiet.to} onChange={(m) => s.set({ quiet: { ...prefs.quiet, to: m } })} label="Fin de la plage silencieuse" disabled={!prefs.quiet.on} />
              </View>
            </FitCard>
          </>
        ) : null}

        <FitCard style={{ gap: 6 }}>
          <Txt size={15} weight="bold">Ce que tu recevras</Txt>
          {plan.length ? planSummary(plan).map((l) => <Txt key={l} size={13.5} lineHeight={19}>{l}</Txt>) : <Txt size={13.5} color={t.ink2}>Aucun rappel.</Txt>}
          <Txt size={11.5} color={t.ink2}>Deux rappels à moins d’une heure d’écart n’en font qu’un. Jamais plus de 3 par jour.</Txt>
        </FitCard>
        {denied ? <Txt size={12.5} color={t.ink2}>Les notifications sont refusées pour FITAIA. Pour les recevoir : Réglages de l’iPhone › Notifications › FITAIA.</Txt> : null}
        {Platform.OS === 'web' ? <Txt size={12.5} color={t.ink2}>Aperçu navigateur : les rappels ne sont programmés que sur le téléphone.</Txt> : null}
        <Press onPress={() => s.reset()} style={{ alignSelf: 'center', padding: 10 }} accessibilityRole="button"><Txt size={13} weight="semibold" color={t.ink2}>Revenir aux réglages conseillés</Txt></Press>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingBottom: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
