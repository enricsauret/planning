// Menú sencillo: avisos de este móvil y salir.
import { useEffect, useState } from "preact/hooks";
import type { Person } from "../core/types.js";
import { pushStatus, enablePush, type PushStatus } from "../core/push.js";

const PUSH_TEXT: Record<PushStatus, string> = {
  on: "Avisos activados en este móvil",
  off: "Activar avisos en este móvil",
  blocked: "Avisos bloqueados: actívalos en los ajustes del navegador",
  unsupported: "Este navegador no admite avisos",
  unconfigured: "Avisos aún sin configurar",
};

export function Menu({ me, onClose, onLogout }: { me: Person; onClose: () => void; onLogout: () => void }) {
  const [push, setPush] = useState<PushStatus | null>(null);
  useEffect(() => { pushStatus().then(setPush).catch(() => setPush("unsupported")); }, []);
  return (
    <div class="sheet-wrap" onClick={onClose}>
      <div class="sheet" role="dialog" aria-label="Menú" onClick={(e) => e.stopPropagation()}>
        <div class="grip" aria-hidden="true" />
        <h2 class="sheet-title">{me.name}</h2>
        {push && (
          <button class={push === "on" ? "btn-line" : "btn-dark"} disabled={push !== "off"}
            onClick={async () => setPush(await enablePush().catch(() => "unsupported" as const))}>
            {PUSH_TEXT[push]}
          </button>
        )}
        <button class="btn-text" onClick={onLogout}>Salir</button>
      </div>
    </div>
  );
}
