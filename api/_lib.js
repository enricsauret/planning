// Lo común del servidor: base de datos, sesión, fechas y notificaciones.
// Variables en Vercel: DATABASE_URL (Neon), VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET.
import { neon } from "@neondatabase/serverless";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import webpush from "web-push";

let _sql = null;
export function db() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL en Vercel");
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}

export const KIDS = { alex: "Àlex", marc: "Marc" };
export const GRANDS = ["yayos", "avis"];

// ---------- Respuestas ----------
export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}
export const fail = (res, status, error) => send(res, status, { error });

export async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { return {}; }
}

// Las peticiones que cambian algo solo se aceptan desde la propia web
export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

// ---------- Sesión ----------
const COOKIE = "sess";
const hash = (x) => createHash("sha256").update(x).digest("hex");

function readCookie(req) {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) return decodeURIComponent(v.join("="));
  }
  return null;
}

// Al entrar se cierra la sesión anterior de ese móvil (si la había) y se limpian las que llevan un año sin usarse:
// como se pide el PIN cada vez que se abre la app, si no se borraran se irían acumulando.
export async function newSession(req, res, personId) {
  const token = randomBytes(32).toString("base64url");
  const old = readCookie(req);
  const sql = db();
  if (old) await sql`delete from sessions where token_hash = ${hash(old)}`;
  await sql`delete from sessions where last_seen < now() - interval '1 year'`;
  await sql`insert into sessions (token_hash, person_id) values (${hash(token)}, ${personId})`;
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`);
}

export async function endSession(req, res) {
  const token = readCookie(req);
  if (token) await db()`delete from sessions where token_hash = ${hash(token)}`;
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

// Quién hace la petición (o null)
export async function me(req) {
  const token = readCookie(req);
  if (!token) return null;
  const h = hash(token);
  const [row] = await db()`
    select p.id, p.name, p.role, s.last_seen < now() - interval '1 day' as stale
    from sessions s join people p on p.id = s.person_id where s.token_hash = ${h}`;
  if (!row) return null;
  // «Último uso» se apunta como mucho una vez al día (no hace falta escribir en cada petición)
  if (row.stale) await db()`update sessions set last_seen = now() where token_hash = ${h}`;
  return { id: row.id, name: row.name, role: row.role };
}

export function sameSecret(got, want) {
  if (!want || typeof got !== "string") return false;
  return timingSafeEqual(Buffer.from(hash(got)), Buffer.from(hash(want)));
}

// ---------- Fechas (siempre en hora de Madrid) ----------
const fmtDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
export const todayMadrid = () => fmtDay.format(new Date());
export function hourMadrid() {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
}
export const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
export function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekday = (iso) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7; // 0 = lunes
export const mondayOf = (iso) => addDays(iso, -weekday(iso));
export const weekDays = (start) => [0, 1, 2, 3, 4].map((i) => addDays(start, i));

const DAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const dayName = (iso) => DAY_NAMES[weekday(iso)];
export function weekLabel(start) {
  const end = addDays(start, 4);
  const [, m1, d1] = start.split("-").map(Number);
  const [, m2, d2] = end.split("-").map(Number);
  return m1 === m2 ? `${d1} – ${d2} ${MONTHS[m2 - 1]}` : `${d1} ${MONTHS[m1 - 1]} – ${d2} ${MONTHS[m2 - 1]}`;
}
export function kidsText(kids) {
  return kids === "both" ? "los dos" : KIDS[kids] || "";
}

// ---------- Notificaciones ----------
let vapidReady = false;
function vapid() {
  if (vapidReady) return true;
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails("mailto:enricsauret@users.noreply.github.com", pub, priv);
  vapidReady = true;
  return true;
}

// Envía a todos los móviles de esas personas; build(person) da {title, body, url}.
// ttl: segundos que el aviso espera si el móvil está apagado o sin conexión (pasado ese tiempo ya no se entrega).
export async function notify(personIds, build, ttl = 60 * 60 * 12) {
  if (!personIds.length || !vapid()) return 0;
  const subs = await db()`
    select s.endpoint, s.p256dh, s.auth, p.id, p.name, p.role
    from push_subs s join people p on p.id = s.person_id
    where s.person_id = any(${personIds})`;
  const gone = [];
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(build(s)), { TTL: ttl, urgency: "normal" });
      sent++;
    } catch (e) {
      if (e && (e.statusCode === 404 || e.statusCode === 410)) gone.push(s.endpoint);
      else console.error("notify", e && e.statusCode, e && e.body);
    }
  }));
  if (gone.length) await db()`delete from push_subs where endpoint = any(${gone})`;
  return sent;
}
