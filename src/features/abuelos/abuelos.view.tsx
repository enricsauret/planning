// Pantalla de yayos y avis: lo de hoy, su semana y el botón «Visto».
import { useCallback, useEffect, useState } from "preact/hooks";
import { get, post } from "../../core/api.js";
import type { DayPlan, GrandWeek, Kids, Person, Who } from "../../core/types.js";
import { today, weekDays, shortDay, longDay, dayNum, mondayOf, weekday } from "../../core/dates.js";
import { KIDS, COUPLE, otherKid, initial } from "../../core/family.js";
import { WeekHeader } from "../../ui/week-header.js";
import { Check, House } from "../../ui/icons.js";

export function Abuelos({ me, start, onWeek, onLogout }: { me: Person; start: string; onWeek: (s: string) => void; onLogout: () => void }) {
  const [week, setWeek] = useState<GrandWeek | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const role = me.role as "yayos" | "avis";
  const t = today();

  const load = useCallback(async () => {
    try { setWeek(await get<GrandWeek>(`/api/plan?a=week&start=${start}`)); setError(""); }
    catch { setError("No se ha podido cargar. Revisa la conexión."); }
  }, [start]);
  useEffect(() => { setWeek(null); load(); }, [load]);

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

      {showToday && <Hero plan={todayPlan} role={role} day={t} />}

      <WeekHeader start={start} onChange={onWeek} />
      {error && <p class="msg-error">{error}</p>}
      {week && !pub && <div class="card muted">Aún no hay planning para esta semana.</div>}
      {pub && (
        <div class="days">
          {weekDays(start).map((d) => <GDay key={d} day={d} plan={pub[d]} role={role} isToday={d === t} />)}
        </div>
      )}

      <div class="bottom">
        {pub && week && (week.seenByMe ? (
          <div class="btn-done big"><Check size={22} />Visto · ya lo saben</div>
        ) : (
          <button class={`btn-role big ${role}-bg`} disabled={busy} onClick={markSeen}><Check size={22} />Visto, cuenta conmigo</button>
        ))}
        <button class="btn-text" onClick={onLogout}>Salir</button>
      </div>
    </main>
  );
}

const kidList = (k: Kids) => (k === "both" ? (["alex", "marc"] as const) : ([k] as const));

function KidChips({ kids, big }: { kids: Kids; big?: boolean }) {
  return (
    <span class={`kids${big ? " big" : ""}`}>
      {kidList(kids).map((k) => (
        <span key={k} class="kid"><span class="kid-av">{initial(KIDS[k])}</span><span class="kid-name">{KIDS[k]}</span></span>
      ))}
    </span>
  );
}

// Lo de hoy en grande, con el color de quien los recoge (macizo si sois vosotros)
function Hero({ plan, role, day }: { plan?: DayPlan; role: "yayos" | "avis"; day: string }) {
  const who: Who | null = plan?.who ?? null;
  const mine = who === role;
  const cls = mine ? `${role}-bg` : who && who !== "nosotros" ? `${who}-tint` : "free";
  return (
    <section class={`hero ${cls}`}>
      <div class="hero-tag">Hoy · {longDay(day)} {dayNum(day)}</div>
      {mine && plan ? (
        <>
          <div class="hero-big">Hoy vais vosotros</div>
          <KidChips kids={plan.kids} big />
          {plan.kids !== "both" && <div class="hero-sub">A {otherKid(plan.kids)} lo recogen sus padres</div>}
        </>
      ) : who && who !== "nosotros" && plan ? (
        <>
          <div class="hero-big">Hoy van {who === "yayos" ? "los yayos" : "els avis"}</div>
          <KidChips kids={plan.kids} big />
        </>
      ) : (
        <div class="hero-big">{who === "nosotros" ? "Hoy los recogen sus padres" : "Hoy no os toca"}</div>
      )}
    </section>
  );
}

// Una tarjeta de día, de solo lectura (como la de los padres): macizo si os toca a vosotros, tono suave si toca a otros
function GDay({ day, plan, role, isToday }: { day: string; plan?: DayPlan; role: "yayos" | "avis"; isToday: boolean }) {
  const who = plan?.who ?? null;
  const mine = who === role;
  const cls = !who ? "missing" : mine ? `m-${who}` : `t-${who}`;
  const name = who && who !== "nosotros" ? (mine ? "Vosotros" : COUPLE[who].name) : "";
  return (
    <div class={`day ro ${cls}${isToday ? " today" : ""}${!who ? " plain" : ""}`}>
      <span class="date">
        <span class="dname">{isToday ? "Hoy" : shortDay(day)}</span>
        <span class="dnum">{dayNum(day)}</span>
      </span>
      <span class="slot">
        {!plan || !who ? (
          <span class="pill none-pill"><span class="avatar sm grey-bg">?</span><b>Sin planificar</b></span>
        ) : who === "nosotros" ? (
          <span class="pill free"><House />Los recogen sus padres</span>
        ) : plan.kids === "both" ? (
          <span class={`pill ${who}-tint`}><span class={`avatar sm ${who}-bg`}>{COUPLE[who].ini}</span><b>{name}</b><span class="small">recogen a los dos</span></span>
        ) : (
          <span class="split">
            <span class={`pill ${who}-tint`}><span class={`avatar sm ${who}-bg`}>{COUPLE[who].ini}</span><b>{name} · {KIDS[plan.kids]}</b></span>
            <span class="pill free"><span class="avatar sm nosotros-bg">P</span><b>Padres · {otherKid(plan.kids)}</b></span>
          </span>
        )}
      </span>
    </div>
  );
}
