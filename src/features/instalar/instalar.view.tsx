// Pestaña «Instalar» que asoma arriba y se despliega con el botón para añadir la app a la pantalla de inicio.
import { useEffect, useState } from "preact/hooks";
import { isIOS, useInstall } from "./instalar.vm.js";

const ANDROID = [
  "Abre el menú del navegador (los <b>tres puntos</b> arriba a la derecha).",
  "Elige <b>Añadir a pantalla de inicio</b> o <b>Instalar app</b>.",
  "Confirma. Aparecerá el icono junto a tus apps.",
];
const IOS = [
  "Pulsa el botón <b>Compartir</b> del navegador (el cuadrado con una flecha hacia arriba). En los iPhone más nuevos está dentro de los <b>tres puntos</b> de abajo.",
  "Desliza hacia abajo y elige <b>Añadir a pantalla de inicio</b>.",
  "Pulsa <b>Añadir</b>. Aparecerá el icono junto a tus apps.",
];

export function Instalar() {
  const { visible, install } = useInstall();
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [peek, setPeek] = useState(true);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  if (!visible) return null;
  const steps = isIOS ? IOS : ANDROID;
  return (
    <div class={`drawer${open ? " open" : ""}${peek && !open ? " peek" : ""}`}>
      <div class="scrim" onClick={() => setOpen(false)} />
      <aside class="drawer-panel" aria-labelledby="handyTitle">
        <button class="drawer-tab" aria-expanded={open} onClick={() => { setOpen(true); setPeek(false); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M12 8.5v7M8.5 12h7" /></svg>
          <span>Instalar</span>
          <svg class="chev-d" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5l5 5 5-5" /></svg>
        </button>
        <div class="drawer-body" inert={!open}>
          <div class="drawer-head">
            <h2 id="handyTitle">Tenla siempre a mano</h2>
            <button class="drawer-close" aria-label="Cerrar" onClick={() => setOpen(false)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <p class="handy-text">Añádela a la pantalla de inicio y la abrirás como una app, sin buscar la dirección.</p>
          <button class="btn-main" onClick={async () => { if (!(await install())) setHelp(true); else setOpen(false); }}>Añadir a la pantalla de inicio</button>
          {help && <ol class="install-help">{steps.map((h) => <li key={h} dangerouslySetInnerHTML={{ __html: h }} />)}</ol>}
        </div>
      </aside>
    </div>
  );
}
