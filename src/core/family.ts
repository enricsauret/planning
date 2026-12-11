// Nombres y colores de la familia.
import type { Kids, Who } from "./types.js";

export const KIDS: Record<Exclude<Kids, "both">, string> = { alex: "Àlex", marc: "Marc" };

export const COUPLE: Record<Who, { name: string; ini: string; cls: string }> = {
  yayos: { name: "Yayos", ini: "Y", cls: "yayos" },
  avis: { name: "Avis", ini: "A", cls: "avis" },
  nosotros: { name: "Nosotros", ini: "N", cls: "nosotros" },
};

export const kidsText = (k: Kids) => (k === "both" ? "los dos" : KIDS[k]);
export const otherKid = (k: Kids) => (k === "alex" ? KIDS.marc : k === "marc" ? KIDS.alex : "");
export const initial = (name: string) => name.trim().charAt(0).toUpperCase();
