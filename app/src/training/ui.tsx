/**
 * Éléments visuels du carnet d'entraînement, dans le design system V2 : en-tête d'écran empilé, tuiles de chiffres,
 * courbe de progression et histogramme (react-native-svg, aucun module natif).
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, font } from '@/theme/tokens';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { CloseIcon } from '@/components/Icons';

/** Heure courante rafraîchie toutes les `ms` millisecondes (chrono, minuteur de repos, « il y a 2 jours »). */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export const shortDate = (t: number) => {
  const d = new Date(t);
  return d.getDate() + ' ' + MONTHS[d.getMonth()];
};
export const longDate = (t: number) => {
  const d = new Date(t);
  return DAYS[d.getDay()].replace('.', '') + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0');
};

/** En-tête des écrans empilés : titre, sous-titre, bouton retour (ou fermer) et action à droite. */
export function StackHead({ title, sub, close, right }: { title: string; sub?: string; close?: boolean; right?: React.ReactNode }) {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.head, { paddingTop: insets.top + 8, backgroundColor: t.bg, borderBottomColor: t.line }]}>
      <Press
        accessibilityLabel={close ? 'Fermer' : 'Retour'}
        onPress={() => (router.canGoBack() ? router.back() : router.navigate('/(tabs)/defis'))}
        style={[styles.back, { backgroundColor: t.surf }]}
      >
        {close ? <CloseIcon size={14} color={t.ink} /> : <Txt size={22} weight="bold" lineHeight={24}>‹</Txt>}
      </Press>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Display size={21} numberOfLines={1}>{title}</Display>
        {sub ? <Txt size={12} color={t.ink2} numberOfLines={1}>{sub}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

/** Tuile chiffre clé (sur fond obsidienne ou surface). */
export function Tile({ value, label, accent, dark, inset }: { value: string; label: string; accent?: string; dark?: boolean; inset?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.tile, { backgroundColor: dark ? V2.graphite2 : inset ? t.bg : t.surf }]}>
      <Display size={value.length > 7 ? 15 : value.length > 5 ? 17 : 19} num color={accent ?? (dark ? V2.white : t.ink)} numberOfLines={1}>{value}</Display>
      <Txt size={11} lineHeight={13} color={dark ? V2.grey : t.ink2} numberOfLines={2}>{label}</Txt>
    </View>
  );
}

/** Bouton plein (lime = action principale). */
export function Btn({ label, onPress, tone = 'lime', small, disabled, a11y }: { label: string; onPress: () => void; tone?: 'lime' | 'ghost' | 'danger' | 'dark'; small?: boolean; disabled?: boolean; a11y?: string }) {
  const t = useTheme();
  const bg = tone === 'lime' ? V2.lime : tone === 'danger' ? (t.dark ? '#3A1714' : '#F8DEDB') : tone === 'dark' ? V2.graphite2 : t.surf;
  const ink = tone === 'lime' ? V2.obsidian : tone === 'danger' ? (t.dark ? '#FFB8AF' : '#7D1D14') : tone === 'dark' ? V2.white : t.ink;
  return (
    <Press
      haptic={tone === 'lime' ? 'medium' : 'light'}
      disabled={disabled}
      accessibilityLabel={a11y ?? label}
      onPress={onPress}
      style={[styles.btn, small && styles.btnSmall, { backgroundColor: bg, opacity: disabled ? 0.45 : 1, borderWidth: tone === 'ghost' ? 1 : 0, borderColor: t.line }]}
    >
      <Txt size={small ? 13 : 15} weight="bold" color={ink}>{label}</Txt>
    </Press>
  );
}

/** Courbe de progression : un point par séance. Étiquettes min/max à gauche, première et dernière date en bas. */
export function LineChart({ points, width, height = 170, unit = '', color: colorIn, fmt }: { points: { at: number; v: number }[]; width: number; height?: number; unit?: string; color?: string; fmt: (n: number) => string }) {
  const t = useTheme();
  const color = colorIn ?? (t.dark ? V2.lime : '#5E8000');
  const L = 44;
  const R = 10;
  const T = 12;
  const B = 24;
  const w = Math.max(10, width - L - R);
  const h = height - T - B;
  if (points.length === 0) return null;
  const vs = points.map((p) => p.v);
  let min = Math.min(...vs);
  let max = Math.max(...vs);
  if (max === min) {
    min = Math.max(0, min - 1);
    max = max + 1;
  }
  const pad = (max - min) * 0.12;
  min = Math.max(0, min - pad);
  max = max + pad;
  const x = (i: number) => L + (points.length === 1 ? w / 2 : (i / (points.length - 1)) * w);
  const y = (v: number) => T + h - ((v - min) / (max - min)) * h;
  const d = points.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  const area = d + ` L ${x(points.length - 1).toFixed(1)} ${T + h} L ${x(0).toFixed(1)} ${T + h} Z`;
  const best = vs.indexOf(Math.max(...vs));
  const grid = [0, 0.5, 1].map((k) => min + (max - min) * k);
  const label = { fontFamily: font.medium, fontSize: 10, fill: t.ink2 } as const;
  return (
    <Svg width={width} height={height} accessibilityLabel={'Courbe : de ' + fmt(vs[0]) + unit + ' à ' + fmt(vs[vs.length - 1]) + unit}>
      {grid.map((g, i) => (
        <React.Fragment key={i}>
          <Line x1={L} x2={L + w} y1={y(g)} y2={y(g)} stroke={t.line} strokeWidth={1} />
          <SvgText x={L - 6} y={y(g) + 3} textAnchor="end" {...label}>{fmt(g)}</SvgText>
        </React.Fragment>
      ))}
      <Path d={area} fill={color} opacity={0.12} />
      <Path d={d} stroke={color} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <Circle key={i} cx={x(i)} cy={y(p.v)} r={i === best ? 5.5 : 3.5} fill={i === best ? V2.gold : color} stroke={t.surf} strokeWidth={1.5} />
      ))}
      <SvgText x={L} y={height - 6} {...label}>{shortDate(points[0].at)}</SvgText>
      {points.length > 1 ? <SvgText x={L + w} y={height - 6} textAnchor="end" {...label}>{shortDate(points[points.length - 1].at)}</SvgText> : null}
    </Svg>
  );
}

/** Histogramme vertical (semaines). La dernière barre = semaine en cours, en lime. */
export function Bars({ values, labels, width, height = 140, fmt }: { values: number[]; labels: string[]; width: number; height?: number; fmt: (n: number) => string }) {
  const t = useTheme();
  const T = 16;
  const B = 20;
  const h = height - T - B;
  const max = Math.max(1, ...values);
  const n = values.length;
  const gap = 6;
  const bw = Math.max(4, (width - gap * (n - 1)) / n);
  const label = { fontFamily: font.medium, fontSize: 10, fill: t.ink2 } as const;
  return (
    <Svg width={width} height={height}>
      {values.map((v, i) => {
        const bh = v > 0 ? Math.max(3, (v / max) * h) : 2;
        const xx = i * (bw + gap);
        const cur = i === n - 1;
        return (
          <React.Fragment key={i}>
            <Rect x={xx} y={T + h - bh} width={bw} height={bh} rx={Math.min(6, bw / 2)} fill={v > 0 ? (cur ? V2.lime : t.dark ? '#4A5160' : '#AEB5C0') : t.track} />
            {v > 0 && (cur || v === max) ? <SvgText x={xx + bw / 2} y={T + h - bh - 4} textAnchor="middle" {...label} fill={t.ink}>{fmt(v)}</SvgText> : null}
            <SvgText x={xx + bw / 2} y={height - 5} textAnchor="middle" {...label} fontFamily={cur ? font.bold : font.medium}>{labels[i]}</SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tile: { flex: 1, minWidth: 0, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  btn: { height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnSmall: { height: 38, borderRadius: 14, paddingHorizontal: 12 },
});
