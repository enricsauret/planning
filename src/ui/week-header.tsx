import { addDays, defaultWeek, weekLabel } from "../core/dates.js";
import { Prev, Next } from "./icons.js";

// Flechas pegadas a la fecha y, si no estás en la semana actual, botón para volver a ella
export function WeekHeader({ start, onChange }: { start: string; onChange: (s: string) => void }) {
  const current = defaultWeek();
  return (
    <header class="week-head">
      {start !== current && <button class="pill-btn" onClick={() => onChange(current)}>Esta semana</button>}
      <div class="row gap8 week-nav">
        <button class="round" aria-label="Semana anterior" onClick={() => onChange(addDays(start, -7))}><Prev /></button>
        <h1>{weekLabel(start)}</h1>
        <button class="round" aria-label="Semana siguiente" onClick={() => onChange(addDays(start, 7))}><Next /></button>
      </div>
    </header>
  );
}
