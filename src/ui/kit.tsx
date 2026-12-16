import { BlurTargetView, BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { createContext, useContext, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { TYPE_LABEL, type Line, type LineType } from '../lib/core';
import { fonts, TYPE_COLOR, useTheme } from '../lib/theme';
import { ICONS, type IconName } from './icons';

export function Icon({ name, size = 20, color, filled }: { name: IconName; size?: number; color?: string; filled?: boolean }) {
  const t = useTheme(); const c = color ?? t.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill={filled ? c : 'none'} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function T({ children, v = 'body', style, numberOfLines }: { children: React.ReactNode; v?: 'title' | 'head' | 'body' | 'sub' | 'label' | 'quote'; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const t = useTheme();
  const variants = {
    title: { fontFamily: fonts.bold, fontSize: 32, color: t.ink, letterSpacing: -0.8 },
    head: { fontFamily: fonts.semi, fontSize: 17, color: t.ink, letterSpacing: -0.2 },
    body: { fontFamily: fonts.regular, fontSize: 15, color: t.ink },
    sub: { fontFamily: fonts.regular, fontSize: 13, color: t.sub },
    label: { fontFamily: fonts.semi, fontSize: 11, color: t.sub, letterSpacing: 0.8, textTransform: 'uppercase' as const },
    quote: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 26, color: t.ink },
  };
  return <Text style={[variants[v], style]} numberOfLines={numberOfLines}>{children}</Text>;
}

type ViewEl = React.ComponentRef<typeof View>;
const BlurCtx = createContext<React.RefObject<ViewEl | null> | null>(null);

/** Soft aurora background (the thing the glass blurs) with an iOS large-title header. */
export function Screen({ children, title, back, right, scroll = true, footer }: {
  children: React.ReactNode; title?: string; back?: boolean; right?: React.ReactNode; scroll?: boolean; footer?: React.ReactNode;
}) {
  const t = useTheme(); const inset = useSafeAreaInsets(); const target = useRef<ViewEl | null>(null);
  const header = (
    <View style={{ gap: 10, marginBottom: 14 }}>
      {(back || right) && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 }}>
          {back ? <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : <View />}
          <View style={{ flexDirection: 'row', gap: 8 }}>{right}</View>
        </View>
      )}
      {title ? <T v="title">{title}</T> : null}
    </View>
  );
  const pad = { paddingTop: inset.top + 8, paddingHorizontal: 18, paddingBottom: scroll ? inset.bottom + (footer ? 100 : 24) : 0 };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]} />
        <Svg width="100%" height="100%">
          <Defs>
            {t.glows.map((c, i) => (
              <RadialGradient key={i} id={`glow${i}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c} stopOpacity={0.85} />
                <Stop offset="1" stopColor={c} stopOpacity={0} />
              </RadialGradient>
            ))}
          </Defs>
          <Circle cx="12%" cy="8%" r={220} fill="url(#glow0)" />
          <Circle cx="96%" cy="34%" r={240} fill="url(#glow1)" />
          <Circle cx="8%" cy="82%" r={240} fill="url(#glow2)" />
        </Svg>
      </BlurTargetView>
      <BlurCtx.Provider value={target}>
        {scroll ? (
          <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">{header}{children}</ScrollView>
        ) : (
          <View style={[pad, { flex: 1 }]}>{header}{children}</View>
        )}
        {footer ? <View style={{ position: 'absolute', left: 18, right: 18, bottom: inset.bottom + 14 }}>{footer}</View> : null}
      </BlurCtx.Provider>
    </View>
  );
}

export function Glass({ children, style, radius = 24, intensity = 40 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; radius?: number; intensity?: number }) {
  const t = useTheme(); const target = useContext(BlurCtx);
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: t.glassEdge }, style]}>
      <BlurView intensity={intensity} tint={t.dark ? 'dark' : 'light'} blurTarget={target ?? undefined} blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: t.glass }]} />
      {children}
    </View>
  );
}

export function Press({ children, onPress, onLongPress, style, label }: { children: React.ReactNode; onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>; label?: string }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} delayLongPress={300}
      onPress={onPress}
      onLongPress={onLongPress && (() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onLongPress(); })}
      style={({ pressed }) => [style, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function IconButton({ name, onPress, label, filled, color }: { name: IconName; onPress: () => void; label: string; filled?: boolean; color?: string }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} label={label} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.glass, borderWidth: 1, borderColor: t.glassEdge, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={19} filled={filled} color={color} />
    </Press>
  );
}

export function Button({ title, onPress, kind = 'primary', disabled, icon }: { title: string; onPress: () => void; kind?: 'primary' | 'soft' | 'danger'; disabled?: boolean; icon?: IconName }) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.ink : kind === 'danger' ? t.heart : t.chip;
  const fg = kind === 'primary' ? t.bg : kind === 'danger' ? '#fff' : t.ink;
  return (
    <Press onPress={disabled ? undefined : onPress} label={title} style={{ backgroundColor: bg, opacity: disabled ? 0.35 : 1, borderRadius: 26, minHeight: 50, paddingHorizontal: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
      {icon ? <Icon name={icon} size={17} color={fg} /> : null}
      <T v="head" style={{ color: fg, fontSize: 15 }}>{title}</T>
    </Press>
  );
}

export function Chip({ label, on, onPress, color }: { label: string; on?: boolean; onPress?: () => void; color?: string }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} label={label} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: color ?? (on ? t.ink : t.chip) }}>
      <T style={{ fontFamily: fonts.semi, fontSize: 13, color: color ? '#141414' : on ? t.bg : t.ink }}>{label}</T>
    </Press>
  );
}

export const TypeBadge = ({ type }: { type: LineType }) => (
  <View style={{ backgroundColor: TYPE_COLOR[type], borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3 }}>
    <Text style={{ fontFamily: fonts.semi, fontSize: 11, color: '#141414' }}>{type === 'lyric' ? '♪ ' : ''}{TYPE_LABEL[type]}</Text>
  </View>
);

export function LineCard({ line, selected, onPress, onLongPress, onHeart }: { line: Line; selected?: boolean; onPress: () => void; onLongPress?: () => void; onHeart?: () => void }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} onLongPress={onLongPress} style={{ backgroundColor: t.card, borderRadius: 22, padding: 16, gap: 10, borderWidth: 1.5, borderColor: selected ? t.accent : t.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TypeBadge type={line.type} />
        {line.tags.slice(0, 2).map((tag) => <T key={tag} v="sub">#{tag}</T>)}
        <View style={{ flex: 1 }} />
        {selected ? <Icon name="check" color={t.accent} /> : onHeart && (
          <Pressable onPress={onHeart} hitSlop={12} accessibilityLabel="Favourite"><Icon name="heart" size={18} filled={line.favourite} color={line.favourite ? t.heart : t.sub} /></Pressable>
        )}
      </View>
      <T v="quote" numberOfLines={4}>{line.text}</T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <T v="sub" numberOfLines={1} style={{ flex: 1 }}>{[line.author, line.source].filter(Boolean).join(' · ')}</T>
        <T v="sub">{line.sample ? 'Sample' : `Shown ${line.shown}×`}</T>
      </View>
    </Press>
  );
}

export function Input(props: React.ComponentProps<typeof TextInput>) {
  const t = useTheme();
  return <TextInput placeholderTextColor={t.sub} underlineColorAndroid="transparent" {...props} style={[{ fontFamily: fonts.regular, fontSize: 15, color: t.ink, paddingVertical: 12, paddingHorizontal: 14 }, props.style]} />;
}

export function Group({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <View style={{ gap: 8, marginTop: 16 }}>
      {title ? <T v="label" style={{ marginLeft: 6 }}>{title}</T> : null}
      <Glass radius={20}>{children}</Glass>
    </View>
  );
}

export function Row({ label, value, onPress, right }: { label: string; value?: string; onPress?: () => void; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} label={label} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 16, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>
      <T style={{ flex: 1 }}>{label}</T>
      {value ? <T style={{ color: t.accent, maxWidth: 180 }} numberOfLines={1}>{value}</T> : null}
      {right ?? (onPress ? <Icon name="chevron" size={14} color={t.sub} /> : null)}
    </Press>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={() => onChange(!on)} style={{ width: 51, height: 31, borderRadius: 16, padding: 2, backgroundColor: on ? t.accent : t.chip, alignItems: on ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: 27, height: 27, borderRadius: 14, backgroundColor: '#fff', elevation: 2 }} />
    </Pressable>
  );
}

export function Segmented<V extends string>({ options, value, onChange }: { options: [V, string][]; value: V; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.chip, borderRadius: 14, padding: 3 }}>
      {options.map(([v, label]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={{ flex: 1, paddingVertical: 8, borderRadius: 11, alignItems: 'center', backgroundColor: v === value ? t.card : 'transparent' }}>
          <T style={{ fontFamily: fonts.semi, fontSize: 13 }}>{label}</T>
        </Pressable>
      ))}
    </View>
  );
}

export type DialogAction = { label: string; onPress?: () => void; danger?: boolean; selected?: boolean };
export type DialogState = { title: string; message?: string; actions: DialogAction[]; input?: { placeholder: string; onSubmit: (v: string) => void } } | null;

/** iOS-style alert / option picker. */
export function Dialog({ state, onClose }: { state: DialogState; onClose: () => void }) {
  const t = useTheme(); const [value, setValue] = useState('');
  const close = () => { setValue(''); onClose(); };
  return (
    <Modal visible={!!state} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <Pressable onPress={close} style={{ flex: 1, backgroundColor: '#00000066', justifyContent: 'center', padding: 36 }}>
        <Pressable style={{ backgroundColor: t.card, borderRadius: 22, overflow: 'hidden', maxHeight: '80%' }}>
          <View style={{ padding: 18, gap: 6, alignItems: 'center' }}>
            <T v="head">{state?.title}</T>
            {state?.message ? <T v="sub" style={{ textAlign: 'center' }}>{state.message}</T> : null}
          </View>
          {state?.input ? <Input autoFocus value={value} onChangeText={setValue} placeholder={state.input.placeholder} style={{ marginHorizontal: 14, marginBottom: 12, backgroundColor: t.chip, borderRadius: 12 }} /> : null}
          <ScrollView>
            {state?.actions.map((a) => (
              <Press key={a.label} label={a.label} onPress={() => { close(); a.onPress?.(); }} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>
                <T style={{ color: a.danger ? t.heart : t.accent, fontFamily: a.selected ? fonts.bold : fonts.regular }}>{a.label}{a.selected ? '  ✓' : ''}</T>
              </Press>
            ))}
            {state?.input ? (
              <Press label="Save" onPress={() => { const v = value; close(); state.input!.onSubmit(v); }} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>
                <T style={{ color: t.accent, fontFamily: fonts.bold }}>Save</T>
              </Press>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Toast({ text }: { text: string }) {
  const t = useTheme(); const inset = useSafeAreaInsets();
  if (!text) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: inset.top + 12, alignSelf: 'center', backgroundColor: t.ink, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <Icon name="check" size={16} color="#7CF0B0" />
      <T style={{ color: t.bg, fontFamily: fonts.semi }}>{text}</T>
    </View>
  );
}
