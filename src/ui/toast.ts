import { useSyncExternalStore } from 'react';
let text = '';
let timer: ReturnType<typeof setTimeout>;
const subs = new Set<() => void>();
export function toast(t: string) {
  text = t; subs.forEach((s) => s()); clearTimeout(timer);
  timer = setTimeout(() => { text = ''; subs.forEach((s) => s()); }, 2200);
}
export const useToast = () => useSyncExternalStore((s) => { subs.add(s); return () => { subs.delete(s); }; }, () => text);
