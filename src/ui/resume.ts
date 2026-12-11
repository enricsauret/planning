import { useEffect } from "preact/hooks";

// Al volver a la app (estaba en segundo plano) se ejecuta `fn`: así se ven los cambios que hayan hecho otros
// mientras tanto y el «Hoy» correcto si ha cambiado el día.
export function useOnResume(fn: () => void) {
  useEffect(() => {
    const f = () => { if (!document.hidden) fn(); };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [fn]);
}
