export type Pending = { text: string; title: string; image: string | null; at: number };
let pending: Pending | null = null;
export const setPending = (p: Pending) => { pending = p; };
export const getPending = () => pending;
