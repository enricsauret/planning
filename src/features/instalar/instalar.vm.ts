// Instalar la web como app (pestaña que asoma arriba, como en la app del ascensor). Solo en el móvil y si aún no está instalada.
import { useEffect, useState } from "preact/hooks";

interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<unknown> }

const ua = navigator.userAgent;
export const isIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isMobile = isIOS || /android/i.test(ua);
const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const chromium = "BeforeInstallPromptEvent" in window || "onbeforeinstallprompt" in window;

const KEY = "installed";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* nada */ } };

// El aviso del navegador puede llegar antes de pintar nada: se escucha desde el principio
let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const ping = () => listeners.forEach((f) => f());
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e as InstallPrompt;
  write("0"); // si Chrome ofrece instalar, es que no lo está (p. ej. se desinstaló)
  ping();
});
window.addEventListener("appinstalled", () => { write("1"); deferred = null; ping(); });
if (standalone) write("1");

export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);
  // Chrome y derivados: solo si el navegador avisa de que se puede instalar. Otros navegadores: con los pasos.
  const visible = !standalone && isMobile && read() !== "1" && (chromium ? !!deferred : true);
  async function install(): Promise<boolean> {
    if (!deferred) return false; // sin diálogo del navegador: se enseñan los pasos
    deferred.prompt();
    try { await deferred.userChoice; } catch { /* cancelado */ }
    deferred = null;
    ping();
    return true;
  }
  return { visible, install };
}
