import { loader } from "../ui/loader.js";

// Llamadas al servidor (/api/*). La sesión va en una cookie que pone el servidor.
export class ApiError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  loader.show(init?.method === "POST" ? "Guardando…" : "Cargando…");
  try { return await send<T>(path, init); } finally { loader.hide(); }
}

async function send<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin", ...init });
  } catch {
    throw new ApiError(0, "offline");
  }
  let data: unknown = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string } | null)?.error || "server");
  return data as T;
}

export const get = <T>(path: string) => call<T>(path);
// Sin spinner: para lo que se hace por detrás y el usuario no espera (p. ej. reapuntar los avisos al abrir)
export const postQuiet = <T>(path: string, payload: unknown = {}) =>
  send<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
export const post = <T>(path: string, payload: unknown = {}) =>
  call<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
