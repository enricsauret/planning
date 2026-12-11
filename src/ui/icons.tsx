// Iconos de trazo (decorativos: el texto del botón o su aria-label dice qué hacen).
const S = { fill: "none", stroke: "currentColor", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" } as const;

export const Prev = () => <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2.2" {...S}><path d="M15 6l-6 6 6 6" /></svg>;
export const Next = () => <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2.2" {...S}><path d="M9 6l6 6-6 6" /></svg>;
export const Check = ({ size = 18 }: { size?: number }) =>
  <svg width={size} height={size} viewBox="0 0 24 24" stroke-width="2.6" {...S}><path d="M5 12l5 5 9-10" /></svg>;
export const Bell = () =>
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" {...S}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>;
export const House = () =>
  <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" {...S}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>;
export const Pencil = () =>
  <svg width="22" height="22" viewBox="0 0 24 24" stroke-width="2" {...S}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>;
export const Backspace = () =>
  <svg width="26" height="26" viewBox="0 0 24 24" stroke-width="2" {...S}><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" /><path d="M17 9l-5 6M12 9l5 6" /></svg>;
