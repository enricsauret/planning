export type Role = "padres" | "yayos" | "avis";
export type Who = "yayos" | "avis" | "nosotros";
export type Kids = "both" | "alex" | "marc";

export interface Person { id: number; name: string; role: Role }
export interface DayPlan { who: Who | null; kids: Kids }
export type WeekMap = Record<string, DayPlan>;

export interface SeenRow { id: number; name: string; role: Role; ok: boolean; push: boolean; wait: boolean }

export interface ParentWeek {
  start: string; version: number; draft: WeekMap; published: WeekMap | null; dirty: boolean; seen: SeenRow[];
}
export interface GrandWeek { start: string; version: number; published: WeekMap | null; seenByMe: boolean }
