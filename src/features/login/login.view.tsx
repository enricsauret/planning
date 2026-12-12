// Entrar: primero quién eres y luego tu PIN de 4 números.
import { useEffect, useRef, useState } from "preact/hooks";
import { get, post, ApiError } from "../../core/api.js";
import type { Person } from "../../core/types.js";
import { initial } from "../../core/family.js";
import { Backspace } from "../../ui/icons.js";

const GROUPS: { role: Person["role"]; title: string }[] = [
  { role: "yayos", title: "Yayos" }, { role: "avis", title: "Avis" }, { role: "padres", title: "Padres" },
];

// Vibración muy corta al pulsar (si el móvil la permite)
const tap = () => { try { navigator.vibrate?.(8); } catch { /* nada */ } };

// Cuenta la pulsación en cuanto el dedo toca la tecla (no al soltarlo), para no perder toques rápidos.
// El clic con detail 0 es el del teclado (Enter o espacio), que también debe funcionar.
const onTap = (fn: () => void) => ({
  onPointerDown: (e: PointerEvent) => { e.preventDefault(); fn(); },
  onClick: (e: MouseEvent) => { if (e.detail === 0) fn(); },
});

// Con `lockedFor` empieza pidiendo el PIN de esa persona (bloqueo al abrir o tras una hora en segundo plano); «Volver» deja elegir a otra.
export function Login({ onIn, lockedFor }: { onIn: (p: Person) => void; lockedFor?: Person }) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState("");
  const [who, setWho] = useState<Person | null>(lockedFor ?? null);
  const [pin, setPinState] = useState("");
  const [busy, setBusy] = useState(false);
  // El PIN también se guarda en una referencia: con toques muy seguidos, la pantalla aún no se ha repintado y se perdería alguno
  const pinRef = useRef("");
  const setPin = (v: string) => { pinRef.current = v; setPinState(v); };

  useEffect(() => {
    get<{ people: Person[] }>("/api/auth?a=people").then((j) => setPeople(j.people)).catch(() => setError("No se puede conectar. Prueba otra vez en un rato."));
  }, []);

  async function tryPin(full: string) {
    if (!who) return;
    setBusy(true);
    try {
      const j = await post<{ me: Person }>("/api/auth?a=login", { id: who.id, pin: full });
      onIn(j.me);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      setError(code === "locked" ? "Demasiados intentos. Espera 15 minutos." : code === "offline" ? "Sin conexión." : "PIN incorrecto");
      setPin("");
    } finally {
      setBusy(false);
    }
  }

  function press(n: string) {
    if (busy || pinRef.current.length >= 4) return;
    setError("");
    const next = pinRef.current + n;
    setPin(next);
    if (next.length === 4) tryPin(next);
  }

  if (!who) {
    return (
      <main class="screen login">
        <div class="brand" aria-hidden="true"><span class="sq avis-bg" /><span class="sq yayos-bg" /></div>
        <h1 class="center">¿Quién eres?</h1>
        {error && <p class="msg-error center">{error}</p>}
        {people && GROUPS.map((g) => {
          const list = people.filter((p) => p.role === g.role);
          if (!list.length) return null;
          return (
            <section class="who-group" key={g.role}>
              <h2 class="label">{g.title}</h2>
              <div class="who-list">
                {list.map((p) => (
                  <button key={p.id} class="who-btn" onClick={() => { setWho(p); setPin(""); setError(""); }}>
                    <span class={`avatar ${p.role}-bg`}>{initial(p.name)}</span>{p.name}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    );
  }

  return (
    <main class="screen login">
      <div class="brand" aria-hidden="true"><span class="sq avis-bg" /><span class="sq yayos-bg" /></div>
      <h1 class="center">Hola, {who.name}</h1>
      <p class="muted center big">Escribe tu PIN de 4 números</p>
      <div class="dots" aria-label={`${pin.length} de 4 números`}>
        {[0, 1, 2, 3].map((i) => <span key={i} class={i < pin.length ? "dot on" : "dot"} />)}
      </div>
      <p class="msg-error center" role="alert">{error}</p>
      <div class="keypad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => <button key={n} class="key" {...onTap(() => { tap(); press(n); })}>{n}</button>)}
        <button class="key ghost small" onClick={() => setWho(null)}>Volver</button>
        <button class="key" {...onTap(() => { tap(); press("0"); })}>0</button>
        <button class="key ghost" aria-label="Borrar" {...onTap(() => { tap(); setPin(pinRef.current.slice(0, -1)); })}><Backspace /></button>
      </div>
      <p class="muted center">¿No te acuerdas? Pídenos el PIN</p>
    </main>
  );
}
