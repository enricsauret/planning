// Aviso de las 12:00 (de lunes a viernes) a la pareja que recoge hoy.
// Lo llama el cron de Vercel dos veces (10 y 11 UTC, por el cambio de hora); en el plan gratuito puede
// llegar en cualquier minuto de esa hora, así que solo se envía si en Madrid son las 12 y una vez al día.
import { db, send, fail, sameSecret, todayMadrid, hourMadrid, mondayOf, weekday, kidsText, notify } from "./_lib.js";

export default async function handler(req, res) {
  const auth = req.headers.authorization || "";
  if (!sameSecret(auth.replace(/^Bearer /, ""), process.env.CRON_SECRET)) return fail(res, 401, "no");
  try {
    const today = todayMadrid();
    if (weekday(today) > 4) return send(res, 200, { skipped: "weekend" });
    if (hourMadrid() !== 12) return send(res, 200, { skipped: "hour" });
    const sql = db();
    const [w] = await sql`select published from weeks where week_start = ${mondayOf(today)}`;
    const entry = w && w.published ? w.published[today] : null;
    if (!entry || !["yayos", "avis"].includes(entry.who)) return send(res, 200, { skipped: "nobody" });
    const claimed = await sql`insert into daily_sent (day) values (${today}) on conflict do nothing returning day`;
    if (!claimed.length) return send(res, 200, { skipped: "already" });
    const people = await sql`select id from people where role = ${entry.who}`;
    const sent = await notify(people.map((p) => p.id), () => ({
      title: `Hoy recogéis a ${kidsText(entry.kids)}`,
      body: "Recordatorio del planning de la semana",
      url: "/",
      tag: `today-${today}`,
    }), 60 * 60 * 4); // si el móvil está apagado, como mucho hasta las 16:00
    return send(res, 200, { sent });
  } catch (e) {
    console.error("daily", e);
    return fail(res, 500, "server");
  }
}
