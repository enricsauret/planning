// El planning de la semana.
//   GET  /api/plan?a=week&start=YYYY-MM-DD  → la semana (los padres ven también el borrador y quién lo ha visto)
//   POST /api/plan?a=day      {day, who, kids}   (padres) guarda un día, sin avisar
//   POST /api/plan?a=publish  {start}            (padres) envía la semana y avisa a yayos y avis
//   POST /api/plan?a=seen     {start}            (yayos y avis) «Visto»
//   POST /api/plan?a=nudge    {start, id?}       (padres) avisa a quien aún no ha dado el «Visto» (a uno o a todos)
import {
  db, send, fail, body, sameOrigin, me, isDate, weekday, weekDays, weekLabel, dayName, kidsText, notify, GRANDS,
} from "./_lib.js";

const WHO = ["yayos", "avis", "nosotros"];
const KIDS = ["both", "alex", "marc"];

// Días de la semana tal como están en el borrador: {"2026-12-14": {who, kids}}
async function draft(start) {
  const days = weekDays(start);
  const rows = await db()`select to_char(day, 'YYYY-MM-DD') as day, who, kids from days where day = any(${days}::date[])`;
  const out = {};
  for (const r of rows) out[r.day] = { who: r.who, kids: r.kids };
  return out;
}

const same = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {});
function normalize(map, start) {
  const out = {};
  for (const d of weekDays(start)) {
    const v = map && map[d];
    if (v && v.who) out[d] = { who: v.who, kids: v.who !== "nosotros" ? v.kids : "both" };
  }
  return out;
}

export default async function handler(req, res) {
  const a = (req.query && req.query.a) || "";
  try {
    const who = await me(req);
    if (!who) return fail(res, 401, "no_session");
    const sql = db();
    const isParent = who.role === "padres";

    if (req.method === "GET" && a === "week") {
      const start = req.query.start;
      if (!isDate(start) || weekday(start) !== 0) return fail(res, 400, "bad_week");
      const [w] = await sql`select version, published from weeks where week_start = ${start}`;
      const version = w ? w.version : 0;
      const published = w && w.published ? w.published : null;
      if (isParent) {
        const d = normalize(await draft(start), start);
        const people = await sql`
          select p.id, p.name, p.role, (s.version is not null and s.version = ${version}) as ok,
                 exists (select 1 from push_subs x where x.person_id = p.id) as push,
                 (p.nudged_at is not null and p.nudged_at > now() - interval '2 hours') as wait
          from people p left join seen s on s.person_id = p.id and s.week_start = ${start}
          where p.role in ('yayos', 'avis') order by case p.role when 'yayos' then 1 else 2 end, p.id`;
        return send(res, 200, { start, version, draft: d, published, dirty: !same(d, normalize(published, start)), seen: people });
      }
      const [s] = await sql`select version from seen where week_start = ${start} and person_id = ${who.id}`;
      return send(res, 200, { start, version, published, seenByMe: !!(s && version > 0 && s.version === version) });
    }

    if (req.method !== "POST" || !sameOrigin(req)) return fail(res, 405, "bad_request");
    const b = await body(req);

    if (a === "day") {
      if (!isParent) return fail(res, 403, "forbidden");
      const { day, kids } = b;
      const w = b.who;
      if (!isDate(day) || weekday(day) > 4) return fail(res, 400, "bad_day");
      if (w !== null && !WHO.includes(w)) return fail(res, 400, "bad_who");
      const k = w && w !== "nosotros" && KIDS.includes(kids) ? kids : "both";
      await sql`
        insert into days (day, who, kids, updated_at) values (${day}, ${w}, ${k}, now())
        on conflict (day) do update set who = excluded.who, kids = excluded.kids, updated_at = now()`;
      return send(res, 200, { ok: true });
    }

    if (a === "publish") {
      if (!isParent) return fail(res, 403, "forbidden");
      const { start } = b;
      if (!isDate(start) || weekday(start) !== 0) return fail(res, 400, "bad_week");
      const snap = normalize(await draft(start), start);
      // Sin cambios respecto a lo enviado: no se reenvía (evita avisar otra vez y borrar los «Visto» por un doble toque)
      const [prev] = await sql`select version, published from weeks where week_start = ${start}`;
      if (prev && prev.version > 0 && same(snap, normalize(prev.published, start))) return send(res, 200, { ok: true, version: prev.version });
      const [w] = await sql`
        insert into weeks (week_start, version, published, sent_at) values (${start}, 1, ${JSON.stringify(snap)}::jsonb, now())
        on conflict (week_start) do update set version = weeks.version + 1, published = excluded.published, sent_at = now()
        returning version`;
      const grands = await sql`select id from people where role in ('yayos', 'avis')`;
      const label = weekLabel(start);
      await notify(grands.map((g) => g.id), (p) => {
        const mine = Object.entries(snap).filter(([, v]) => v.who === p.role)
          .map(([d, v]) => `${dayName(d)} (${kidsText(v.kids)})`);
        const title = w.version === 1 ? `Planning de la semana ${label}` : `Cambios en el planning ${label}`;
        const bodyText = mine.length ? `Os toca: ${mine.join(", ")}. Entra y dale a «Visto».` : "Esta semana no os toca ningún día. Entra y dale a «Visto».";
        return { title, body: bodyText, url: `/?w=${start}`, tag: `week-${start}` };
      });
      return send(res, 200, { ok: true, version: w.version });
    }

    if (a === "seen") {
      if (!GRANDS.includes(who.role)) return fail(res, 403, "forbidden");
      const { start } = b;
      if (!isDate(start) || weekday(start) !== 0) return fail(res, 400, "bad_week");
      const [w] = await sql`select version from weeks where week_start = ${start}`;
      if (!w || !w.version) return fail(res, 400, "not_published");
      await sql`
        insert into seen (week_start, person_id, version, seen_at) values (${start}, ${who.id}, ${w.version}, now())
        on conflict (week_start, person_id) do update set version = excluded.version, seen_at = now()`;
      return send(res, 200, { ok: true });
    }

    if (a === "nudge") {
      if (!isParent) return fail(res, 403, "forbidden");
      const { start, id } = b;
      if (!isDate(start) || weekday(start) !== 0) return fail(res, 400, "bad_week");
      const [w] = await sql`select version from weeks where week_start = ${start}`;
      if (!w || !w.version) return fail(res, 400, "not_published");
      const only = Number.isInteger(id) ? id : null;
      const rows = await sql`
        select p.id, p.name,
               exists (select 1 from push_subs x where x.person_id = p.id) as push,
               (p.nudged_at is not null and p.nudged_at > now() - interval '2 hours') as wait
        from people p left join seen s on s.person_id = p.id and s.week_start = ${start}
        where p.role in ('yayos', 'avis') and s.version is distinct from ${w.version}
          and (${only}::int is null or p.id = ${only}::int)`;
      const ids = rows.filter((r) => r.push && !r.wait).map((r) => r.id);
      if (!ids.length) return send(res, 200, { ok: true, sent: 0 });
      const label = weekLabel(start);
      const sent = await notify(ids, () => ({
        title: "Falta tu «Visto»",
        body: `Mira el planning de la semana ${label} y dale a «Visto».`,
        url: `/?w=${start}`,
        tag: `nudge-${start}`,
      }));
      await sql`update people set nudged_at = now() where id = any(${ids})`;
      return send(res, 200, { ok: true, sent });
    }

    return fail(res, 404, "unknown");
  } catch (e) {
    console.error("plan", e);
    return fail(res, 500, "server");
  }
}
