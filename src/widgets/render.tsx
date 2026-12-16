import React from 'react';
import { FlexWidget, ImageWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { getMaterial3Theme } from '@pchmn/expo-material3-theme';
import { lengthBucket, matches, sourceLabel, TYPE_LABEL, type Line, type ThemeId, type WidgetConfig } from '../lib/core';
import { fonts } from '../lib/theme';
import { svg } from '../ui/icons';

export type WidgetSize = 'Medium' | 'Large' | 'Small';
export const WIDGET_NAMES: WidgetSize[] = ['Medium', 'Large', 'Small'];
export const WIDGET_SIZE: Record<WidgetSize, { width: number; height: number }> = {
  Medium: { width: 342, height: 162 }, Large: { width: 342, height: 342 }, Small: { width: 162, height: 162 },
};
export const THEMES: { id: ThemeId; name: string; hint: string }[] = [
  { id: 'editorial', name: 'Editorial', hint: 'Book-margin serif' },
  { id: 'lyric', name: 'Lyric', hint: 'Bold sans, gradient' },
  { id: 'mono', name: 'Mono', hint: 'Typewriter, flat' },
  { id: 'bare', name: 'Bare', hint: 'Text on wallpaper' },
  { id: 'art', name: 'Illustrated', hint: 'Grainy glow art' },
];

type Hex = `#${string}`;
type Skin = { from: Hex; to: Hex; ink: Hex; sub: Hex; button: Hex; edge: Hex; font: string; card: boolean };

export function skinFor(c: WidgetConfig, dark: boolean): Skin {
  const pick = (l: Hex, d: Hex) => (dark ? d : l);
  const base = {
    ink: pick('#141414', '#FAF8F4'), sub: pick('#141414A6', '#FFFFFF99'), button: pick('#1414140F', '#FFFFFF1F'),
    edge: pick('#FFFFFFD9', '#FFFFFF2E'), card: true,
  };
  let skin: Skin;
  switch (c.theme) {
    case 'lyric': skin = { ...base, from: pick('#FCE2E8', '#45318F'), to: pick('#DFD3FB', '#1C1636'), ink: pick('#221638', '#FFFFFF'), button: pick('#FFFFFF99', '#FFFFFF26'), font: fonts.bold }; break;
    case 'mono': skin = { ...base, from: pick('#F3F3F1', '#18181A'), to: pick('#F3F3F1', '#18181A'), font: fonts.mono }; break;
    case 'bare': skin = { ...base, from: '#00000000', to: '#00000000', edge: '#00000000', card: false, font: fonts.semi }; break;
    case 'art': skin = { ...base, from: '#00000000', to: '#00000000', ink: pick('#2A1712', '#FFFFFF'), sub: pick('#2A1712B3', '#FFFFFFB3'), button: pick('#FFFFFF80', '#FFFFFF26'), font: fonts.serif }; break;
    default: skin = { ...base, from: pick('#FFFDF9', '#202022'), to: pick('#F4F1EB', '#121213'), font: fonts.serif };
  }
  if (c.font !== 'theme') skin.font = { serif: fonts.serif, sans: fonts.semi, mono: fonts.mono }[c.font];
  if (c.wallpaper && skin.card && c.theme !== 'art') {
    try {
      const m = getMaterial3Theme()[dark ? 'dark' : 'light'];
      skin = { ...skin, from: m.primaryContainer as Hex, to: m.secondaryContainer as Hex, ink: m.onPrimaryContainer as Hex, sub: m.onSecondaryContainer as Hex };
    } catch { /* older Android: keep the theme colours */ }
  }
  return skin;
}

const SIZES = { Small: { short: 19, medium: 15, long: 13 }, Medium: { short: 23, medium: 17, long: 14 }, Large: { short: 31, medium: 25, long: 20 } };

export type WidgetProps = {
  size: WidgetSize; width: number; height: number; config: WidgetConfig; dark: boolean;
  line: Line | null; totalLines: number;
};

export function QuoteWidget({ size, width, height, config, dark, line, totalLines }: WidgetProps) {
  const s = skinFor(config, dark);
  const pad = size === 'Small' ? 16 : size === 'Medium' ? 18 : 24;
  const emptyText = totalLines === 0 ? 'Add your first line to start rotating on your home screen.'
    : `Nothing matches "${sourceLabel(config.source)}" yet. Add a line or change the filter.`;
  const text = line ? line.text : emptyText;
  const fontSize = line ? SIZES[size][lengthBucket(text)] : SIZES[size].long + 1;
  const footer = size === 'Small' ? 0 : size === 'Medium' ? 34 : 70;
  const maxLines = Math.max(2, Math.floor((height - pad * 2 - footer) / (fontSize * 1.35)));
  const open = line ? `margins://line/${line.id}` : 'margins://add';
  const shadow = s.card ? {} : { textShadowColor: (dark ? '#000000B3' : '#FFFFFFE6') as Hex, textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } };
  const credit = line && config.showAuthor ? [line.author, size === 'Large' ? line.source : ''].filter(Boolean).join(' · ') : '';

  const button = (icon: 'heart' | 'arrow-right', action: 'HEART' | 'NEXT', on = false) => (
    <FlexWidget
      clickAction={action} clickActionData={{ id: line?.id }}
      accessibilityLabel={action === 'NEXT' ? 'Next line' : on ? 'Remove favourite' : 'Favourite'}
      style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: s.button, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}
    >
      <SvgWidget svg={svg(icon, on ? '#FF3B5C' : s.ink, on)} style={{ width: 17, height: 17 }} />
    </FlexWidget>
  );

  const content = (
    <FlexWidget
      clickAction="OPEN_URI" clickActionData={{ uri: open }}
      style={{
        width: 'match_parent', height: 'match_parent', padding: pad, borderRadius: 28, justifyContent: 'space-between',
        ...(config.theme === 'art' ? { backgroundColor: (dark ? '#0A0F2F73' : '#FFF4EC40') as Hex } : {}),
        ...(s.card && config.theme !== 'art'
          ? { backgroundGradient: { from: s.from, to: s.to, orientation: 'TL_BR' as const }, borderWidth: 1, borderColor: s.edge }
          : {}),
      }}
    >
      {size === 'Large' ? (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <TextWidget text={line ? (line.type === 'lyric' ? '♪ LYRIC' : TYPE_LABEL[line.type].toUpperCase()) : 'EMPTY'} style={{ fontSize: 10, fontFamily: fonts.semi, color: s.ink, backgroundColor: s.button, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 5 }} />
          <TextWidget text="MARGINS" style={{ fontSize: 10, fontFamily: fonts.semi, color: s.sub, letterSpacing: 0.08 }} />
        </FlexWidget>
      ) : <FlexWidget style={{ width: 'match_parent' }} />}

      <FlexWidget style={{ width: 'match_parent', alignItems: config.align === 'center' ? 'center' : 'flex-start' }}>
        <TextWidget text={text} maxLines={maxLines} truncate="END" style={{ fontSize, fontFamily: s.font, color: s.ink, textAlign: config.align, ...shadow }} />
      </FlexWidget>

      {size === 'Small' ? <FlexWidget style={{ width: 'match_parent' }} /> : (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <FlexWidget style={{ flex: 1 }}>
            <TextWidget
              text={line ? credit : totalLines === 0 ? '+ Tap to quick add' : `Filter: ${sourceLabel(config.source)}`}
              maxLines={1} truncate="END"
              style={{ fontSize: 12, fontFamily: s.font === fonts.serif ? fonts.italic : fonts.regular, color: s.sub, ...shadow }}
            />
          </FlexWidget>
          {line ? button('heart', 'HEART', line.favourite) : null}
          {line ? button('arrow-right', 'NEXT') : null}
        </FlexWidget>
      )}
    </FlexWidget>
  );

  if (config.theme !== 'art') return content;
  return (
    <OverlapWidget style={{ width: 'match_parent', height: 'match_parent' }}>
      <ImageWidget image={dark ? require('../../assets/art/moon.jpg') : require('../../assets/art/orb.jpg')} imageWidth={width} imageHeight={height} resizeMode="cover" radius={28} />
      {content}
    </OverlapWidget>
  );
}

/** What a placed widget should draw: both variants when it follows the phone's light/dark setting. */
export function representation(p: Omit<WidgetProps, 'dark'>) {
  const { mode } = p.config;
  if (mode !== 'auto') return <QuoteWidget {...p} dark={mode === 'dark'} />;
  return { light: <QuoteWidget {...p} dark={false} />, dark: <QuoteWidget {...p} dark /> };
}

export const poolSize = (lines: Line[], c: WidgetConfig) => lines.filter((l) => matches(l, c.source)).length;
