// Pantalla de los padres: planificar la semana y ver quién lo ha visto.
import { useState } from "preact/hooks";
import type { DayPlan, Kids, Person, SeenRow, Who } from "../../core/types.js";
import { today, weekDays, shortDay, longDay, dayNum, monthName } from "../../core/dates.js";
import { COUPLE, KIDS, kidsText, otherKid, initial } from "../../core/family.js";
import { WeekHeader } from "../../ui/week-header.js";
import { Bell, Check, Pencil } from "../../ui/icons.js";
import { usePadres } from "./padres.vm.js";

export function Padres({ start, onWeek, onLogout }: { me: Person; start: string; onWeek: (s: string) => void; onLogout: () => void }) {
  const { week, error, sending, saveDay, publish, nudge } = usePadres(start);
  const [editing, setEditing] = useState<string | null>(null);
  const t = today();

  const hasDraft = !!week && Object.keys(week.draft).length > 0;
  const missing = week ? weekDays(start).filter((d) => !week.draft[d]).length : 0;

  return (
    <main class="screen">
      <WeekHeader start={start} onChange={onWeek} />
      {error && <p class="msg-error">{error}</p>}
      {week && (
        <>
          {week.dirty ? (
            <div class="card warn row gap12">
              <span class="warn-ink"><Pencil /></span>
              <div>
                <div class="strong warn-ink">Sin enviar</div>
                <div class="small warn-ink2">{week.version ? "Yayos y avis aún no ven estos cambios" : "Yayos y avis aún no ven esta semana"}</div>
              </div>
            </div>
          ) : week.version > 0 ? (
            <SeenCard week={week} onNudge={nudge} />
          ) : (
            <div class="card muted small">Toca un día para decidir quién va. Cuando acabes, pulsa «Planificar y avisar».</div>
          )}

          <div class="days">
            {weekDays(start).map((d) => <DayRow key={d} day={d} plan={week.draft[d]} isToday={d === t} onClick={() => setEditing(d)} />)}
          </div>

          <div class="bottom">
            {week.dirty || (!week.version && hasDraft) ? (
              <>
                {missing > 0 && <p class="small muted center">{missing === 1 ? "Queda 1 día sin decidir" : `Quedan ${missing} días sin decidir`}</p>}
                <button class="btn-dark big" disabled={sending} onClick={publish}><Bell />{sending ? "Enviando…" : "Planificar y avisar"}</button>
              </>
            ) : week.version > 0 ? (
              <div class="btn-done"><Check />Planning enviado</div>
            ) : null}
            <button class="btn-text" onClick={onLogout}>Salir</button>
          </div>
        </>
      )}
      {editing && week && (
        <EditSheet day={editing} plan={week.draft[editing]} onClose={() => setEditing(null)}
          onSave={(who, kids) => { saveDay(editing, who, kids); setEditing(null); }} />
      )}
    </main>
  );
}

function SeenCard({ week, onNudge }: { week: { seen: SeenRow[] }; onNudge: (id?: number) => Promise<number> }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const ok = week.seen.filter((s) => s.ok).length;
  const missing = week.seen.filter((s) => !s.ok);
  const canNudge = missing.filter((s) => s.push && !s.wait);

  async function nudge(id?: number) {
    setBusy(true); setNote("");
    const sent = await onNudge(id);
    setNote(sent > 0 ? "Aviso enviado" : "No se ha podido avisar a nadie");
    setBusy(false);
  }

  return (
    <div class="card">
      <div class="row between">
        <div>
          <div class="strong">Lo han visto {ok} de {week.seen.length}</div>
          <div class="small muted">{missing.length ? `Falta ${joinNames(missing.map((m) => m.name))}` : "Todos lo han visto"}</div>
        </div>
        <div class="faces">
          {week.seen.map((s) => (
            <span key={s.id} class={`face ${s.role}-bg${s.ok ? "" : " off"}`} title={s.name}>
              {initial(s.name)}{s.ok && <span class="tick"><Check size={9} /></span>}
            </span>
          ))}
        </div>
      </div>
      {missing.length > 0 && (
        <div class="nudges">
          {missing.map((m) => (
            <div class="nudge-row" key={m.id}>
              <span class="strong">{m.name}</span>
              <button class="pill-btn" disabled={busy || !m.push || m.wait} onClick={() => nudge(m.id)}>
                <Bell />{!m.push ? "Sin avisos" : m.wait ? "Avisado" : "Avisar"}
              </button>
            </div>
          ))}
          {canNudge.length > 1 && <button class="btn-line" disabled={busy} onClick={() => nudge()}><Bell />Avisar a los que faltan</button>}
          {note && <p class="small muted center">{note}</p>}
        </div>
      )}
    </div>
  );
}

const joinNames = (n: string[]) => (n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`);

function DayRow({ day, plan, isToday, onClick }: { day: string; plan?: DayPlan; isToday: boolean; onClick: () => void }) {
  const unassigned = !plan || !plan.who;
  return (
    <button class={`day ro edit${unassigned ? " missing" : ` t-${plan!.who}`}${isToday ? " today" : ""}`} onClick={onClick}
      aria-label={`${longDay(day)} ${dayNum(day)}: editar`}>
      <span class="date">
        <span class="dname">{isToday ? "Hoy" : shortDay(day)}</span>
        <span class="dnum">{dayNum(day)}</span>
      </span>
      <span class="slot">
        {unassigned ? (
          <span class="pill none-pill"><span class="avatar sm grey-bg">?</span><span class="ptxt"><b>Sin asignar</b> - Falta decidir</span></span>
        ) : plan!.who === "nosotros" ? (
          <span class="pill free"><span class="avatar sm nosotros-bg">N</span><span class="ptxt"><b>Nosotros</b> - Recogemos a los dos</span></span>
        ) : plan!.kids === "both" ? (
          <span class={`pill ${plan!.who}-tint`}><span class={`avatar sm ${plan!.who}-bg`}>{COUPLE[plan!.who!].ini}</span><span class="ptxt"><b>{COUPLE[plan!.who!].name}</b> - Recogen a los dos</span></span>
        ) : (
          <span class={`pill ${plan!.who}-tint`}><span class={`avatar sm ${plan!.who}-bg`}>{COUPLE[plan!.who!].ini}</span><span class="ptxt"><b>{COUPLE[plan!.who!].name}</b> - {kidsText(plan!.kids)}</span></span>
        )}
      </span>
    </button>
  );
}

function EditSheet({ day, plan, onClose, onSave }: {
  day: string; plan?: DayPlan; onClose: () => void; onSave: (who: Who | null, kids: Kids) => void;
}) {
  const [who, setWho] = useState<Who | null>(plan?.who ?? null);
  const [kids, setKids] = useState<Kids>(plan?.kids ?? "both");
  const note = kids === "both" ? "Recogen a los dos." : `A ${otherKid(kids)} lo recogemos nosotros.`;
  return (
    <div class="sheet-wrap" onClick={onClose}>
      <div class="sheet" role="dialog" aria-label={`Editar ${longDay(day)}`} onClick={(e) => e.stopPropagation()}>
        <div class="grip" aria-hidden="true" />
        <div>
          <div class="over">{cap(longDay(day))}</div>
          <h2 class="sheet-title">{dayNum(day)} {monthName(day)}</h2>
        </div>
        <div class="card">
          <div class="strong mb12">¿Quién va?</div>
          <div class="grid3">
            {(["yayos", "avis", "nosotros"] as Who[]).map((w) => (
              <button key={w} class={`choice${who === w ? " on" : ""}`} aria-pressed={who === w} onClick={() => setWho(w)}>
                <span class={`avatar ${w}-bg`}>{COUPLE[w].ini}</span>{COUPLE[w].name}
              </button>
            ))}
          </div>
        </div>
        {who && who !== "nosotros" && (
          <div class="card">
            <div class="strong mb12">¿A quién recoge{who === "yayos" ? "n los yayos" : "n els avis"}?</div>
            <div class="col gap8">
              {([["both", "Los dos"], ["alex", `Solo ${KIDS.alex}`], ["marc", `Solo ${KIDS.marc}`]] as [Kids, string][]).map(([k, label]) => (
                <button key={k} class={`option${kids === k ? " on" : ""}`} aria-pressed={kids === k} onClick={() => setKids(k)}>{label}</button>
              ))}
            </div>
            <p class="small muted mt8">{note}</p>
          </div>
        )}
        {who === "nosotros" && <div class="card small">Ese día los recogemos nosotros.</div>}
        <button class="btn-dark" disabled={!who} onClick={() => onSave(who, kids)}>Guardar</button>
        {plan?.who && <button class="btn-text" onClick={() => onSave(null, "both")}>Dejar sin asignar</button>}
        <p class="small muted center">Se avisará al pulsar «Planificar y avisar»</p>
      </div>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
