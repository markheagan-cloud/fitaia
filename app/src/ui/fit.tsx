/**
 * Bibliothèque Fit* (FITAIA 2.0) : une seule porte d'entrée vers les composants du design system V2.
 * Les briques existantes (Card, ProgressRing, CoinCounter, Press…) sont réexportées telles quelles, sans copie ;
 * celles qui manquaient sont ajoutées ici avec les mêmes tokens (couleurs, rayons, ombres, mouvements) que le reste.
 */
import React, { useEffect } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, SlideInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, motion, shadow } from '@/theme/tokens';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { CloseIcon } from '@/components/Icons';
import { Card } from '@/components/Screen';
import { ProgressRing, FillBar, CoinCounter, Chip, SectionTitle, Stat } from '@/ui/kit';

export { Card as FitCard, ProgressRing as FitProgressRing, FillBar as FitBar, CoinCounter as FitCoinBadge, Chip as FitChip, SectionTitle as FitSectionTitle, Stat as FitMetric };

const ease = Easing.bezier(motion.bezier[0], motion.bezier[1], motion.bezier[2], motion.bezier[3]);

/** Bouton principal (lime = action), secondaire (surface) ou discret (texte). Toujours une vraie action. */
export function FitButton({ label, onPress, kind = 'primary', disabled, small, style, accessibilityLabel }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel?: string }) {
  const t = useTheme();
  const bg = disabled ? t.track : kind === 'primary' ? V2.lime : kind === 'secondary' ? t.strong : 'transparent';
  const ink = disabled ? t.ink2 : kind === 'primary' ? V2.obsidian : kind === 'secondary' ? t.strongInk : t.ink;
  return (
    <Press
      haptic={kind === 'primary' ? 'medium' : 'light'}
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[{ height: small ? 40 : 52, borderRadius: small ? 14 : 20, paddingHorizontal: small ? 14 : 18, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }, kind === 'primary' && !disabled ? shadow.btn : null, style]}
    >
      <Txt size={small ? 13 : 15} weight="bold" color={ink}>{label}</Txt>
    </Press>
  );
}

/** Feuille du bas (même geste et même rendu que la saisie de repas). Ne rend rien quand elle est fermée. */
export function FitBottomSheet({ visible, onClose, title, sub, children }: { visible: boolean; onClose: () => void; title: string; sub?: string; children: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View entering={FadeIn.duration(260)} style={styles.veil}>
        <Pressable accessibilityLabel="Fermer" onPress={onClose} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.kav}>
        <Animated.View entering={SlideInDown.duration(motion.sheet).easing(ease)} style={[styles.sheet, { backgroundColor: t.bg, paddingBottom: Math.max(24, insets.bottom + 12) }, shadow.xl]}>
          <View style={styles.grabWrap}><View style={[styles.grab, { backgroundColor: t.track }]} /></View>
          <View style={styles.head}>
            <View style={{ flex: 1, gap: 1 }}>
              <Display size={20}>{title}</Display>
              {sub ? <Txt size={12} color={t.ink2}>{sub}</Txt> : null}
            </View>
            <Press accessibilityLabel="Fermer" onPress={onClose} style={[styles.close, { backgroundColor: t.surf }, shadow.sm]}>
              <CloseIcon color={t.ink} />
            </Press>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, gap: 14, paddingBottom: 8 }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Sélecteur segmenté (7 j / 30 j…, choix exclusif). */
export function FitSegmentedControl<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label?: string }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.seg, { backgroundColor: t.track }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Press key={String(o.value)} haptic="light" pressScale={0.97} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={o.label} onPress={() => onChange(o.value)} style={[styles.segItem, on ? [{ backgroundColor: t.surf }, shadow.sm] : null]}>
            <Txt size={13} weight={on ? 'bold' : 'semibold'} color={on ? t.ink : t.ink2} numberOfLines={1}>{o.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

/** Échelle 1 à 5 (énergie, fatigue…), avec libellés aux deux bouts. */
export function FitScale({ value, onChange, low, high, label }: { value: number | null; onChange: (v: number) => void; low: string; high: string; label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Txt size={13} weight="semibold">{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => {
          const on = value === n;
          return (
            <Press key={n} haptic="light" accessibilityLabel={label + ' ' + n + ' sur 5'} accessibilityState={{ selected: on }} onPress={() => onChange(n)} style={[styles.scaleItem, { backgroundColor: on ? V2.lime : t.surf, borderColor: on ? V2.lime : t.line }]}>
              <Txt size={15} weight="bold" num color={on ? V2.obsidian : t.ink}>{n}</Txt>
            </Press>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt size={11} color={t.ink2}>{low}</Txt>
        <Txt size={11} color={t.ink2}>{high}</Txt>
      </View>
    </View>
  );
}

/** Champ de saisie du design system (même rendu que la saisie de repas). */
export function FitField({ label, value, onChange, unit, placeholder, keyboard = 'numeric', maxLength }: { label: string; value: string; onChange: (v: string) => void; unit?: string; placeholder?: string; keyboard?: 'numeric' | 'default' | 'numbers-and-punctuation'; maxLength?: number }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Txt size={12} color={t.ink2}>{label}</Txt>
      <View style={[styles.input, { borderColor: t.line, backgroundColor: t.surf }]}>
        <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} keyboardType={keyboard} maxLength={maxLength} placeholder={placeholder} placeholderTextColor={t.ink2} style={[styles.inputText, { color: t.ink }]} />
        {unit ? <Txt size={13} color={t.ink2}>{unit}</Txt> : null}
      </View>
    </View>
  );
}

/** État vide utile : dit ce qui manque et propose l'action qui le remplit (jamais une page vide avec un seul bouton décoratif). */
export function FitEmptyState({ title, line, action, onAction, compact }: { title: string; line: string; action?: string; onAction?: () => void; compact?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8, paddingVertical: compact ? 4 : 12, alignItems: 'flex-start' }}>
      <Txt size={14} weight="bold">{title}</Txt>
      <Txt size={13} lineHeight={18} color={t.ink2}>{line}</Txt>
      {action && onAction ? <FitButton small kind="secondary" label={action} onPress={onAction} style={{ marginTop: 2 }} /> : null}
    </View>
  );
}

/** Squelette de chargement (pulsation douce, figé si « Réduire les animations » est actif). */
export function FitSkeleton({ width = '100%', height = 16, radius = 8 }: { width?: number | `${number}%`; height?: number; radius?: number }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const o = useSharedValue(0.55);
  useEffect(() => {
    if (!reduced) o.set(withRepeat(withTiming(1, { duration: 800 }), -1, true));
  }, [reduced, o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View accessibilityLabel="Chargement" style={[{ width, height, borderRadius: radius, backgroundColor: t.track }, anim]} />;
}

/** Ligne « provenance » d'une mesure (Saisie manuelle, Santé, Estimation…). */
export function FitSource({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={[styles.source, { borderColor: t.line }]}>
      <Txt size={10} weight="semibold" color={t.ink2}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,11,12,0.52)' },
  kav: { flex: 1, justifyContent: 'flex-end', pointerEvents: 'box-none' },
  sheet: { borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden', maxHeight: '92%' },
  grabWrap: { alignItems: 'center', paddingTop: 8 },
  grab: { width: 38, height: 5, borderRadius: 9, opacity: 0.6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  close: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', borderRadius: 14, padding: 3, gap: 3 },
  segItem: { flex: 1, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  scaleItem: { flex: 1, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: { height: 50, borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  inputText: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: 'DMSans_400Regular' },
  source: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
});
