// Pantalla de yayos y avis: lo de hoy, su semana y el botón «Visto».
import { useCallback, useEffect, useState } from "preact/hooks";
import { get, post } from "../../core/api.js";
import type { GrandWeek, Person } from "../../core/types.js";
import { today, weekDays, shortDay, longDay, dayNum, mondayOf, weekday } from "../../core/dates.js";
import { kidsText, otherKid, initial } from "../../core/family.js";
import { pushStatus, enablePush, type PushStatus } from "../../core/push.js";
import { WeekHeader } from "../../ui/week-header.js";
import { Bell, Check } from "../../ui/icons.js";

export function Abuelos({ me, start, onWeek, onMenu }: { me: Person; start: string; onWeek: (s: string) => void; onMenu: () => void }) {
  const [week, setWeek] = useState<GrandWeek | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [push, setPush] = useState<PushStatus | null>(null);
  const role = me.role as "yayos" | "avis";
  const t = today();

  const load = useCallback(async () => {
    try { setWeek(await get<GrandWeek>(`/api/plan?a=week&start=${start}`)); setError(""); }
    catch { setError("No se ha podido cargar. Revisa la conexión."); }
  }, [start]);
  useEffect(() => { setWeek(null); load(); }, [load]);
  useEffect(() => { pushStatus().then(setPush).catch(() => setPush("unsupported")); }, []);

  async function markSeen() {
    setBusy(true);
    try { await post("/api/plan?a=seen", { start }); await load(); }
    catch { setError("No se ha podido guardar. Prueba otra vez."); }
    finally { setBusy(false); }
  }

  const pub = week?.published || null;
  const showToday = !!pub && mondayOf(t) === start && weekday(t) < 5;
  const todayPlan = pub ? pub[t] : undefined;

  return (
    <main class="screen">
      <div class="row gap12 hello">
        <span class={`avatar lg ${role}-bg`}>{initial(me.name)}</span>
        <div><div class="muted">Hola,</div><div class="h1">{me.name}</div></div>
      </div>

      {push === "off" && (
        <button class="card push-ask" onClick={async () => setPush(await enablePush().catch(() => "unsupported" as const))}>
          <Bell /><span><b>Activa los avisos</b><br /><span class="small">Para enterarte cuando haya planning o cambios</span></span>
        </button>
      )}

      {showToday && (
        <div class="today-card">
          <div class="over light">Hoy · {longDay(t)} {dayNum(t)}</div>
          {todayPlan?.who === role ? (
            <>
              <div class="today-big">Recogéis a {todayPlan.kids === "both" ? "los dos" : kidsText(todayPlan.kids)}</div>
              {todayPlan.kids !== "both" && <div class="light2">A {otherKid(todayPlan.kids)} lo recogen sus padres</div>}
            </>
          ) : (
            <div class="today-big">{todayPlan?.who && todayPlan.who !== "nosotros"
              ? `Hoy no os toca: van ${todayPlan.who === "yayos" ? "los yayos" : "els avis"}`
              : "Hoy no os toca"}</div>
          )}
        </div>
      )}

      <WeekHeader start={start} onChange={onWeek} over="Vuestra semana" onMenu={onMenu} />
      {error && <p class="msg-error">{error}</p>}
      {!week && !error && <p class="muted">Cargando…</p>}
      {week && !pub && <div class="card muted">Aún no hay planning para esta semana.</div>}
      {pub && (
        <div class="card col gap10">
          {weekDays(start).map((d) => {
            const p = pub[d];
            const mine = p && p.who === role;
            return (
              <div key={d} class={`wrow${d === t ? " is-today" : ""}`}>
                <span class="wday">{d === t ? "Hoy" : shortDay(d)}</span>
                {mine ? <span class={`wmine ${role}-ink`}><span class={`dot-s ${role}-bg`} />{p.kids === "both" ? "Los dos" : kidsText(p.kids)}</span>
                  : <span class="muted">Nada</span>}
              </div>
            );
          })}
        </div>
      )}

      {pub && week && (
        <div class="bottom">
          {week.seenByMe ? (
            <div class="btn-done big"><Check size={22} />Visto · ya lo saben</div>
          ) : (
            <button class={`btn-role big ${role}-bg`} disabled={busy} onClick={markSeen}><Check size={22} />Visto, cuenta conmigo</button>
          )}
        </div>
      )}
    </main>
  );
}
