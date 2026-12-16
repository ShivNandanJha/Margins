import { useColorScheme } from 'react-native';
import type { LineType } from './core';

export const fonts = {
  regular: 'Inter-Regular', semi: 'Inter-SemiBold', bold: 'Inter-Bold',
  serif: 'Newsreader-Regular', italic: 'Newsreader-Italic', mono: 'JetBrainsMono-Regular',
};
export const TYPE_COLOR: Record<LineType, string> = { quote: '#B6E0FE', lyric: '#E5B8FF', oneliner: '#D9F45F' };

const light = {
  dark: false, bg: '#F7F5F2', card: '#FFFFFF', ink: '#141414', sub: '#77736C', line: '#1414141A',
  accent: '#5E5CE6', heart: '#FF3B5C', glass: '#FFFFFF99', glassEdge: '#FFFFFFCC', chip: '#14141410',
  glows: ['#FFD9B8', '#C9D6FF', '#E9C8FF'],
};
const dark: typeof light = {
  dark: true, bg: '#101012', card: '#1C1C1F', ink: '#FAF8F4', sub: '#9C98A6', line: '#FFFFFF1A',
  accent: '#8E8CFF', heart: '#FF5C77', glass: '#2A2A3080', glassEdge: '#FFFFFF26', chip: '#FFFFFF17',
  glows: ['#43287A', '#1E3A6B', '#6B2A4A'],
};
export type Palette = typeof light;
export const useTheme = (): Palette => (useColorScheme() === 'dark' ? dark : light);
