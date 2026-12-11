// Botón flotante de avisos (icono y texto), abajo a la derecha: activa o desactiva las notificaciones en este móvil.
import { useEffect, useState } from "preact/hooks";
import { pushStatus, enablePush, disablePush, type PushStatus } from "../../core/push.js";

export function Avisos() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [ring, setRing] = useState(false);

  useEffect(() => {
    pushStatus().then(setStatus).catch(() => setStatus("unsupported"));
  }, []);
  // Si los avisos no están activados, la campana suena un momento al abrir
  useEffect(() => {
    if (status !== "off") return;
    const t = setTimeout(() => setRing(true), 800);
    return () => clearTimeout(t);
  }, [status]);

  if (!status || status === "unsupported" || status === "unconfigured") return null;
  const on = status === "on";
  const blocked = status === "blocked";
  const label = busy ? "Un momento…" : blocked ? "Avisos bloqueados" : on ? "Avisos activados" : "Avisos desactivados";
  const aria = blocked ? "Avisos bloqueados: actívalos en los ajustes del navegador" : on ? "Avisos activados. Pulsa para desactivarlos" : "Activar avisos";

  async function toggle() {
    setBusy(true);
    try { setStatus(on ? await disablePush() : await enablePush()); }
    catch { setStatus(await pushStatus().catch(() => "unsupported" as const)); }
    finally { setBusy(false); }
  }

  return (
    <button class={`fab fab-bell${on ? " on" : ""}${ring && !on ? " ring" : ""}`} aria-pressed={on} aria-label={aria} title={aria}
      disabled={busy || blocked} onClick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5" /><path d="M10 19.5a2 2 0 0 0 4 0" /></svg>
      <span aria-hidden="true">{label}</span>
    </button>
  );
}
