// Arranque: quién ha entrado y qué pantalla le toca.
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { get, post } from "./core/api.js";
import type { Person } from "./core/types.js";
import { defaultWeek, isMonday } from "./core/dates.js";
import { forgetPush } from "./core/push.js";
import { Login } from "./features/login/login.view.js";
import { Padres } from "./features/padres/padres.view.js";
import { Abuelos } from "./features/abuelos/abuelos.view.js";
import { Menu } from "./ui/menu.js";

function weekFromUrl(): string {
  const w = new URLSearchParams(location.search).get("w");
  return isMonday(w) ? w : defaultWeek();
}

function App() {
  const [me, setMe] = useState<Person | null | undefined>(undefined);
  const [offline, setOffline] = useState(false);
  const [start, setStart] = useState(weekFromUrl);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    get<{ me: Person }>("/api/auth?a=me")
      .then((j) => setMe(j.me))
      .catch((e) => { if (e && e.status === 0) setOffline(true); setMe(null); });
  }, []);

  function changeWeek(s: string) {
    setStart(s);
    history.replaceState(null, "", s === defaultWeek() ? "/" : `/?w=${s}`);
  }

  async function logout() {
    await forgetPush();
    await post("/api/auth?a=logout").catch(() => {});
    setMenu(false);
    setMe(null);
  }

  if (me === undefined) return <main class="screen"><p class="muted center">Cargando…</p></main>;
  if (!me) {
    return offline
      ? <main class="screen"><p class="msg-error center">Sin conexión. Prueba otra vez en un rato.</p></main>
      : <Login onIn={setMe} />;
  }
  return (
    <>
      {me.role === "padres"
        ? <Padres me={me} start={start} onWeek={changeWeek} onMenu={() => setMenu(true)} />
        : <Abuelos me={me} start={start} onWeek={changeWeek} onMenu={() => setMenu(true)} />}
      {menu && <Menu me={me} onClose={() => setMenu(false)} onLogout={logout} />}
    </>
  );
}

render(<App />, document.getElementById("app")!);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}
