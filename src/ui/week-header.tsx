import { addDays, weekLabel } from "../core/dates.js";
import { Prev, Next } from "./icons.js";

export function WeekHeader({ start, onChange, over, onMenu }: {
  start: string; onChange: (s: string) => void; over: string; onMenu: () => void;
}) {
  return (
    <header class="week-head">
      <div>
        <div class="over">{over}</div>
        <h1>{weekLabel(start)}</h1>
      </div>
      <div class="row gap8">
        <button class="round" aria-label="Semana anterior" onClick={() => onChange(addDays(start, -7))}><Prev /></button>
        <button class="round" aria-label="Semana siguiente" onClick={() => onChange(addDays(start, 7))}><Next /></button>
        <button class="round" aria-label="Menú" onClick={onMenu}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </div>
    </header>
  );
}
