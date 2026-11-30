import type { DemoState, Flight, License, Reservation, Transaction } from "./types";
import { addDays, daysBetween, parseISO, startOfDay, formatTime } from "./format";
import { ORG, PURPOSES } from "./constants";
import { sunTimes } from "./sun";

export const byId = <T extends { id: string }>(list: T[], id?: string) => list.find((x) => x.id === id);

export function personName(state: DemoState, id?: string, short = false) {
  const p = byId(state.people, id);
  if (!p) return "–";
  return short ? `${p.firstName} ${p.lastName[0]}.` : `${p.firstName} ${p.lastName}`;
}

export function balance(state: DemoState, account: Transaction["account"] = "Personenkonto") {
  return Math.round(state.transactions.filter((t) => t.account === account).reduce((s, t) => s + t.amount, 0) * 100) / 100;
}

export function myReservations(state: DemoState, now = new Date()) {
  return state.reservations
    .filter((r) => (r.pilotId === state.meId || r.instructorId === state.meId) && parseISO(r.end) >= now)
    .sort((a, b) => a.start.localeCompare(b.start));
}

export type LicenseState = "ok" | "bald" | "abgelaufen" | "unbefristet";

export function licenseState(l: License, now = new Date()): { state: LicenseState; days: number | null } {
  if (!l.expires) return { state: "unbefristet", days: null };
  const days = daysBetween(now, parseISO(l.expires));
  if (days < 0) return { state: "abgelaufen", days };
  if (days <= 60) return { state: "bald", days };
  return { state: "ok", days };
}

export const myFlights = (state: DemoState) => state.flights.filter((f) => f.pilotId === state.meId);

const sum = (fs: Flight[], k: "minutes" | "landings" | "blockMinutes") => fs.reduce((s, f) => s + f[k], 0);

/** Trainingsstand wie in der Altanwendung: Starts und Flugzeit in festen Zeiträumen. */
export function trainingMatrix(state: DemoState, now = new Date()) {
  const fs = myFlights(state);
  const t = startOfDay(now);
  const periods = [
    { label: "90 Tage", from: addDays(t, -90) },
    { label: "6 Monate", from: addDays(t, -182) },
    { label: "1 Jahr", from: addDays(t, -365) },
    { label: "2 Jahre", from: addDays(t, -730) },
  ];
  return periods.map((p) => {
    const sel = fs.filter((f) => parseISO(f.date) >= p.from);
    return { label: p.label, starts: sum(sel, "landings"), minutes: sum(sel, "minutes"), flights: sel.length };
  });
}

const isXc = (f: Flight) => f.from !== f.to || f.from !== ORG.base;

/** Fortschritt gegenüber den PPL(A)-Mindestanforderungen. */
export function pplProgress(state: DemoState) {
  const fs = myFlights(state);
  const dual = fs.filter((f) => f.role === "Dual");
  const solo = fs.filter((f) => f.role === "Solo");
  return {
    total: sum(fs, "minutes"),
    dual: sum(dual, "minutes"),
    solo: sum(solo, "minutes"),
    soloXc: sum(solo.filter(isXc), "minutes"),
    landings: sum(fs, "landings"),
    block: sum(fs, "blockMinutes"),
    flights: fs.length,
  };
}

export interface Check {
  level: "error" | "warn" | "ok";
  text: string;
}

const hhmm = (iso: string) => iso.slice(11, 16);

/** Prüft eine Reservierung live – Konflikte, Freigaben, Fluglehrer, Tageslicht. */
export function checkReservation(state: DemoState, r: Omit<Reservation, "id">, ignoreId?: string): Check[] {
  const checks: Check[] = [];
  const s = parseISO(r.start);
  const e = parseISO(r.end);
  if (!(e > s)) {
    checks.push({ level: "error", text: "Das Ende muss nach dem Beginn liegen." });
    return checks;
  }
  if (e < new Date()) checks.push({ level: "error", text: "Der Zeitraum liegt in der Vergangenheit." });

  const overlaps = state.reservations.filter(
    (x) => x.id !== ignoreId && x.aircraftId === r.aircraftId && parseISO(x.start) < e && parseISO(x.end) > s,
  );
  for (const o of overlaps) {
    checks.push({
      level: "error",
      text:
        o.purpose === "Wartung"
          ? `${r.aircraftId} ist in diesem Zeitraum in der Wartung (${o.note ?? "gesperrt"}).`
          : `${r.aircraftId} ist bereits von ${hhmm(o.start)} bis ${hhmm(o.end)} reserviert.`,
    });
  }

  const ac = byId(state.aircraft, r.aircraftId);
  if (ac?.status === "grounded") checks.push({ level: "error", text: `${ac.id} ist gesperrt: ${ac.statusNote ?? "flugrelevanter Mangel"}.` });

  const me = byId(state.people, state.meId);
  const isStudent = me?.roles.includes("Flugschüler");
  const purpose = PURPOSES.find((p) => p.value === r.purpose);

  if (r.pilotId === state.meId && ac) {
    if (purpose?.needsInstructor && !r.instructorId)
      checks.push({ level: "error", text: "Bitte einen Fluglehrer auswählen." });
    if (isStudent) {
      if (ac.class === "MEP") checks.push({ level: "error", text: `${ac.type} ist zweimotorig und nicht Teil der PPL-Ausbildung.` });
      if (ac.restriction) checks.push({ level: "error", text: `${ac.id}: ${ac.restriction}.` });
      if (ac.group === "Charter") checks.push({ level: "error", text: `${ac.id} ist ein Charterflugzeug und erst mit Lizenz buchbar.` });
      if (r.purpose === "Alleinflug" && !state.releasedAircraft.includes(ac.id))
        checks.push({ level: "error", text: `Für ${ac.id} liegt keine Alleinflug-Freigabe vor.` });
      if (r.purpose === "Privatflug") checks.push({ level: "error", text: "Privatflüge sind erst mit Lizenz möglich." });
    }
    const medical = state.licenses.find((l) => l.kind === "medical");
    if (medical?.expires && parseISO(medical.expires) < e)
      checks.push({ level: "error", text: "Das Medical ist zum Flugzeitpunkt nicht mehr gültig." });
  }

  if (r.instructorId) {
    const busy = state.reservations.find(
      (x) =>
        x.id !== ignoreId &&
        (x.instructorId === r.instructorId || x.pilotId === r.instructorId) &&
        parseISO(x.start) < e &&
        parseISO(x.end) > s,
    );
    if (busy)
      checks.push({ level: "error", text: `${personName(state, r.instructorId)} ist von ${hhmm(busy.start)} bis ${hhmm(busy.end)} schon verplant.` });
  }

  if (ac && ac.group !== "Simulator") {
    const sun = sunTimes(s, ORG.lat, ORG.lon);
    if (e > sun.dusk && r.purpose !== "Wartung")
      checks.push({ level: "warn", text: `Ende nach der Abenddämmerung (${formatTime(sun.dusk)} Uhr). Für VFR bei Nacht ist eine NVFR-Berechtigung nötig.` });
    if (s < sun.dawn) checks.push({ level: "warn", text: `Beginn vor der Morgendämmerung (${formatTime(sun.dawn)} Uhr).` });
  }

  if (!checks.some((c) => c.level === "error")) checks.unshift({ level: "ok", text: r.instructorId ? "Flugzeug und Fluglehrer sind verfügbar." : `${r.aircraftId} ist verfügbar.` });
  return checks;
}

export function serviceRemaining(hobbs: number, dueAt: number) {
  return Math.round((dueAt - hobbs) * 10) / 10;
}

export function instructors(state: DemoState) {
  return state.people.filter((p) => p.roles.includes("Fluglehrer"));
}

/** Flugbereitschaft: Status von Medical, ZÜP und Flugfreigabe. */
export function flightReadiness(state: DemoState, now = new Date()) {
  const items = state.licenses
    .filter((l) => ["medical", "zuep", "freigabe"].includes(l.kind))
    .map((l) => ({ license: l, ...licenseState(l, now) }));
  const worst = items.some((i) => i.state === "abgelaufen") ? "abgelaufen" : items.some((i) => i.state === "bald") ? "bald" : "ok";
  return { items, worst };
}

export function trainingProgress(state: DemoState) {
  const lessons = state.training.modules.flatMap((m) => m.lessons);
  const done = lessons.filter((l) => l.status === "erledigt").length;
  const current = lessons.find((l) => l.status === "aktuell");
  const theory = state.training.theory.reduce((s, t) => s + t.progress, 0) / state.training.theory.length;
  return { done, total: lessons.length, practice: done / lessons.length, theory, current };
}
