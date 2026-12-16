import { getShareExtensionKey } from 'expo-share-intent';

// Share-sheet launches arrive as a special URL; send them to the home route and let the layout handle them.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try { return path.includes(`dataUrl=${getShareExtensionKey()}`) ? '/' : path; }
  catch { return '/'; }
}
