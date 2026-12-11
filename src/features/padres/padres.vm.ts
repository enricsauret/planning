// Lógica de la pantalla de los padres (sin pintar nada).
import { useCallback, useEffect, useState } from "preact/hooks";
import { get, post } from "../../core/api.js";
import type { DayPlan, Kids, ParentWeek, Who } from "../../core/types.js";
import { useOnResume } from "../../ui/resume.js";

export function usePadres(start: string) {
  const [week, setWeek] = useState<ParentWeek | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setWeek(await get<ParentWeek>(`/api/plan?a=week&start=${start}`));
      setError("");
    } catch {
      setError("No se ha podido cargar. Revisa la conexión.");
    }
  }, [start]);

  useEffect(() => { setWeek(null); load(); }, [load]);
  useOnResume(load);

  async function saveDay(day: string, who: Who | null, kids: Kids) {
    // Se pinta ya y se guarda por detrás
    setWeek((w) => {
      if (!w) return w;
      const draft = { ...w.draft };
      if (who) draft[day] = { who, kids: who === "nosotros" ? "both" : kids } as DayPlan;
      else delete draft[day];
      return { ...w, draft, dirty: true };
    });
    try {
      await post("/api/plan?a=day", { day, who, kids });
    } catch {
      setError("No se ha podido guardar el día. Prueba otra vez.");
    }
    load();
  }

  async function publish() {
    setSending(true);
    try {
      await post("/api/plan?a=publish", { start });
      await load();
    } catch {
      setError("No se ha podido enviar. Prueba otra vez.");
    } finally {
      setSending(false);
    }
  }

  // Avisa a quien falta (a una persona o a todas). Devuelve cuántos móviles han recibido el aviso.
  async function nudge(id?: number): Promise<number> {
    try {
      const j = await post<{ sent: number }>("/api/plan?a=nudge", { start, id });
      await load();
      return j.sent;
    } catch {
      setError("No se ha podido avisar. Prueba otra vez.");
      return 0;
    }
  }

  return { week, error, sending, saveDay, publish, nudge };
}
