import type { Aircraft, Flight } from "./types";
import { ORG } from "./constants";

export const LANDING_FEE_FIRST = 10.2;
export const LANDING_FEE_TOUCH = 5.1;

export interface CostBreakdown {
  aircraft: number;
  instructor: number;
  landings: number;
  total: number;
  hobbs: number;
}

/** Kostenaufstellung eines Fluges (Demo-Preislogik). */
export function costBreakdown(
  f: Pick<Flight, "hobbsStart" | "hobbsEnd" | "minutes" | "role" | "landings" | "type">,
  ac: Pick<Aircraft, "pricePerHour"> | undefined,
): CostBreakdown {
  const hobbs = Math.max(0, Math.round((f.hobbsEnd - f.hobbsStart) * 10) / 10);
  const aircraft = ac ? hobbs * ac.pricePerHour : 0;
  const instructor = f.role === "Dual" && f.type !== "SOB" ? (f.minutes / 60) * ORG.instructorRate : 0;
  const landings = f.landings > 0 ? LANDING_FEE_FIRST + (f.landings - 1) * LANDING_FEE_TOUCH : 0;
  const r = (n: number) => Math.round(n * 100) / 100;
  return { aircraft: r(aircraft), instructor: r(instructor), landings: r(landings), total: r(aircraft + instructor + landings), hobbs };
}
