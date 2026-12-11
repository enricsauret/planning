// Entrar con PIN, salir y saber quién eres.
//   GET  /api/auth?a=people   → lista de personas para la pantalla de entrar (solo nombre y grupo)
//   GET  /api/auth?a=me       → quién soy (401 si no he entrado)
//   POST /api/auth?a=login    {id, pin}
//   POST /api/auth?a=logout
import { db, send, fail, body, sameOrigin, newSession, endSession, me } from "./_lib.js";

const MAX_FAILS = 5;
const LOCK_MIN = 15;

export default async function handler(req, res) {
  const a = (req.query && req.query.a) || "";
  try {
    if (req.method === "GET" && a === "people") {
      const rows = await db()`select id, name, role from people order by case role when 'yayos' then 1 when 'avis' then 2 else 3 end, id`;
      return send(res, 200, { people: rows });
    }
    if (req.method === "GET" && a === "me") {
      const who = await me(req);
      return who ? send(res, 200, { me: who }) : fail(res, 401, "no_session");
    }
    if (req.method !== "POST" || !sameOrigin(req)) return fail(res, 405, "bad_request");

    if (a === "logout") {
      await endSession(req, res);
      return send(res, 200, { ok: true });
    }
    if (a === "login") {
      const { id, pin } = await body(req);
      if (!Number.isInteger(id) || typeof pin !== "string" || !/^[0-9]{4}$/.test(pin)) return fail(res, 400, "bad_pin");
      const sql = db();
      const [p] = await sql`select id, name, role, locked_until > now() as locked from people where id = ${id}`;
      if (!p) return fail(res, 400, "bad_pin");
      if (p.locked) return fail(res, 429, "locked");
      const [{ ok }] = await sql`select check_pin(${id}, ${pin}) as ok`;
      if (!ok) {
        // Se suma en la base de datos (no a partir de lo leído) para que dos intentos a la vez cuenten los dos
        const [{ failed }] = await sql`update people set failed = failed + 1 where id = ${id} returning failed`;
        if (failed >= MAX_FAILS) {
          await sql`update people set failed = 0, locked_until = now() + make_interval(mins => ${LOCK_MIN}) where id = ${id}`;
          return fail(res, 429, "locked");
        }
        return fail(res, 400, "bad_pin");
      }
      await sql`update people set failed = 0, locked_until = null where id = ${id}`;
      await newSession(req, res, id);
      return send(res, 200, { me: { id: p.id, name: p.name, role: p.role } });
    }
    return fail(res, 404, "unknown");
  } catch (e) {
    console.error("auth", e);
    return fail(res, 500, "server");
  }
}
