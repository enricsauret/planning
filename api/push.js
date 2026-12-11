// Notificaciones de este móvil.
//   GET  /api/push?a=key                         → clave pública
//   POST /api/push?a=on   {endpoint, keys:{p256dh, auth}}
//   POST /api/push?a=off  {endpoint}
import { db, send, fail, body, sameOrigin, me } from "./_lib.js";

export default async function handler(req, res) {
  const a = (req.query && req.query.a) || "";
  try {
    if (req.method === "GET" && a === "key") return send(res, 200, { key: process.env.VAPID_PUBLIC_KEY || "" });
    if (req.method !== "POST" || !sameOrigin(req)) return fail(res, 405, "bad_request");
    const who = await me(req);
    if (!who) return fail(res, 401, "no_session");
    const b = await body(req);
    const endpoint = typeof b.endpoint === "string" && b.endpoint.startsWith("https://") && b.endpoint.length < 1000 ? b.endpoint : null;
    if (!endpoint) return fail(res, 400, "bad_endpoint");
    if (a === "on") {
      const k = b.keys || {};
      if (typeof k.p256dh !== "string" || typeof k.auth !== "string") return fail(res, 400, "bad_keys");
      await db()`
        insert into push_subs (endpoint, person_id, p256dh, auth) values (${endpoint}, ${who.id}, ${k.p256dh}, ${k.auth})
        on conflict (endpoint) do update set person_id = excluded.person_id, p256dh = excluded.p256dh, auth = excluded.auth`;
      return send(res, 200, { ok: true });
    }
    if (a === "off") {
      await db()`delete from push_subs where endpoint = ${endpoint} and person_id = ${who.id}`;
      return send(res, 200, { ok: true });
    }
    return fail(res, 404, "unknown");
  } catch (e) {
    console.error("push", e);
    return fail(res, 500, "server");
  }
}
