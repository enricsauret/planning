// Notificaciones en este móvil.
import { get, post, postQuiet } from "./api.js";

export type PushStatus = "on" | "off" | "blocked" | "unsupported" | "unconfigured";

function urlBase64ToUint8Array(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

let keyPromise: Promise<string> | null = null;
const publicKey = () =>
  (keyPromise ??= get<{ key: string }>("/api/push?a=key").then((j) => j.key || "").catch(() => ""));

// Marca de «el usuario los ha quitado a propósito» (en este móvil): evita reactivarlos solos.
const OFF_KEY = "avisosOff";
const wantsOff = () => { try { return localStorage.getItem(OFF_KEY) === "1"; } catch { return false; } };
const setOff = (v: boolean) => { try { v ? localStorage.setItem(OFF_KEY, "1") : localStorage.removeItem(OFF_KEY); } catch { /* nada */ } };

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function pushStatus(): Promise<PushStatus> {
  if (!supported()) return "unsupported";
  if (!(await publicKey())) return "unconfigured";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // El permiso sigue dado pero el navegador ha perdido la suscripción (pasa en Android): se renueva sin preguntar
  if (!sub && Notification.permission === "granted" && !wantsOff()) {
    try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(await publicKey()) }); }
    catch { sub = null; }
  }
  if (sub && Notification.permission === "granted") {
    // Se vuelve a guardar por si en este móvil ha entrado otra persona
    const j = sub.toJSON();
    postQuiet("/api/push?a=on", { endpoint: j.endpoint, keys: j.keys }).catch(() => {});
    return "on";
  }
  return "off";
}

export async function enablePush(): Promise<PushStatus> {
  if (!supported()) return "unsupported";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return pushStatus();
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(await publicKey()) });
  const j = sub.toJSON();
  await post("/api/push?a=on", { endpoint: j.endpoint, keys: j.keys });
  setOff(false);
  return "on";
}

// Desactivar (o al salir): este móvil deja de recibir avisos
export async function disablePush(): Promise<PushStatus> {
  if (!supported()) return "unsupported";
  setOff(true);
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) { await post("/api/push?a=off", { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
  } catch { /* nada */ }
  return pushStatus();
}
