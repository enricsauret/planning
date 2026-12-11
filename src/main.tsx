// Arranque: quién ha entrado y qué pantalla le toca.
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { get, post } from "./core/api.js";
import type { Person } from "./core/types.js";
import { defaultWeek, isMonday } from "./core/dates.js";
import { disablePush } from "./core/push.js";
import { Login } from "./features/login/login.view.js";
import { Padres } from "./features/padres/padres.view.js";
import { Abuelos } from "./features/abuelos/abuelos.view.js";
import { Avisos } from "./features/avisos/avisos.view.js";
import { Instalar } from "./features/instalar/instalar.view.js";

const LOCK_AFTER_MS = 60 * 60 * 1000;

function weekFromUrl(): string {
  const w = new URLSearchParams(location.search).get("w");
  return isMonday(w) ? w : defaultWeek();
}

function App() {
  const [me, setMe] = useState<Person | null | undefined>(undefined);
  const [offline, setOffline] = useState(false);
  const [start, setStart] = useState(weekFromUrl);
  // Bloqueo con PIN: siempre al abrir la app; y al volver, solo si ha estado más de 1 hora en segundo plano
  const [locked, setLocked] = useState(true);

  useEffect(() => {
    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= LOCK_AFTER_MS) { setLocked(true); hiddenAt = 0; }
      else hiddenAt = 0;
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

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
    await disablePush();
    await post("/api/auth?a=logout").catch(() => {});
    setMe(null);
  }

  let screen;
  if (me === undefined) screen = <main class="screen" />;
  else if (!me) {
    screen = offline
      ? <main class="screen"><p class="msg-error center">Sin conexión. Prueba otra vez en un rato.</p></main>
      : <Login onIn={(p) => { setMe(p); setLocked(false); }} />;
  } else {
    screen = me.role === "padres"
      ? <Padres key={me.id} me={me} start={start} onWeek={changeWeek} onLogout={logout} />
      : <Abuelos key={me.id} me={me} start={start} onWeek={changeWeek} />;
  }
  return (
    <>
      <Instalar />
      {screen}
      {me && <Avisos key={me.id} />}
      {me && locked && (
        <div class="lock"><Login lockedFor={me} onIn={(p) => { setMe(p); setLocked(false); }} /></div>
      )}
    </>
  );
}

render(<App />, document.getElementById("app")!);

if ("serviceWorker" in navigator) {
  // Si ya había una versión y llega otra, se recarga sola una vez para usar la nueva
  const had = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!had || reloaded) return;
    reloaded = true;
    location.reload();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then((reg) => {
      // Al volver a la app (la gente la deja abierta en segundo plano) se mira si hay versión nueva
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  });
}
