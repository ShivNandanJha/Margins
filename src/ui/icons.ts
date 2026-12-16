// One set of icon paths, used by both the app (react-native-svg) and the widgets (SvgWidget).
const heart = 'M12 20s-7.5-4.6-9.2-9.3C1.6 7.3 3.8 4.5 7 4.5c2 0 3.7 1.1 5 3 1.3-1.9 3-3 5-3 3.2 0 5.4 2.8 4.2 6.2C19.500 15.400 12 20 12 20Z';
export const ICONS = {
  heart, 'arrow-right': 'M5 12h14M13 6l6 6-6 6', plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4', gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  widgets: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h16v7H4z', back: 'M15 5l-7 7 7 7', chevron: 'M9 5l7 7-7 7', check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', share: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 10h8M8 14h5',
} as const;
export type IconName = keyof typeof ICONS;
export const svg = (name: IconName, color: string, filled = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${ICONS[name]}" fill="${filled ? color : 'none'}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
