// Hoja desde abajo «Tenla siempre a mano»: sale cada vez que se abre la web en el móvil (si aún no está instalada).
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

// `ready`: ya se puede enseñar (la persona ha entrado y no hay pantalla de PIN encima)
export function Instalar({ ready }: { ready: boolean }) {
  const { visible, install } = useInstall();
  const [shown, setShown] = useState(false);   // se enseña una vez por apertura
  const [closed, setClosed] = useState(false);
  const [help, setHelp] = useState(false);

  // Sale un momento después de entrar, para que no tape la pantalla de golpe
  useEffect(() => {
    if (!ready || !visible || shown) return;
    const t = setTimeout(() => setShown(true), 700);
    return () => clearTimeout(t);
  }, [ready, visible, shown]);

  if (!shown || closed || !visible) return null;
  const steps = isIOS ? IOS : ANDROID;
  return (
    <div class="sheet-wrap" onClick={() => setClosed(true)}>
      <aside class="sheet" role="dialog" aria-labelledby="handyTitle" onClick={(e) => e.stopPropagation()}>
        <div class="grip" />
        <h2 class="sheet-title" id="handyTitle">Tenla siempre a mano</h2>
        <p class="handy-text">Añádela a la pantalla de inicio y la abrirás como una app, sin buscar la dirección.</p>
        {help && <ol class="install-help">{steps.map((h) => <li key={h} dangerouslySetInnerHTML={{ __html: h }} />)}</ol>}
        {!help && <button class="btn-dark" onClick={async () => { if (!(await install())) setHelp(true); else setClosed(true); }}>Añadir a la pantalla de inicio</button>}
        <button class="btn-text" onClick={() => setClosed(true)}>{help ? "Entendido" : "Ahora no"}</button>
      </aside>
    </div>
  );
}
