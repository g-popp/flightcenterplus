import type {
  Aircraft,
  CalendarEvent,
  DemoState,
  Defect,
  DocumentItem,
  Flight,
  FlightRole,
  FlightType,
  Invoice,
  License,
  NewsItem,
  Person,
  Reservation,
  Training,
  Transaction,
} from "./types";
import { addDays, isoDate, isoDateTime, minutesToTime, parseISO, startOfDay } from "./format";
import { ORG } from "./constants";
import { costBreakdown } from "./pricing";

export { ORG };

export const STATE_VERSION = 6;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Flotte nach dem Vorbild der echten Ressourcenliste; Preise und Zählerstände sind Demo-Werte.
export const fleet: Aircraft[] = [
  { id: "D-ERPE", type: "Cessna F172N", short: "C172", class: "SEP", group: "Schulung", seats: 4, pricePerHour: 239, status: "verfuegbar", hobbs: 9214.6, nextService: { name: "50-Std.-Kontrolle", dueAt: 9231.0, interval: 50 }, arcUntil: "2027-05-14", base: "EDFE", equipment: ["Garmin G5", "GTN 650", "ADS-B Out"], color: "#2563eb", year: 1978, fuel: "AvGas 100LL", cruiseKt: 110 },
  { id: "D-EMFE", type: "Aquila A211", short: "A211", class: "SEP", group: "Schulung", seats: 2, pricePerHour: 205, status: "wartung", statusNote: "Jahresnachprüfung in der Werft", hobbs: 3120.2, nextService: { name: "100-Std.-Kontrolle", dueAt: 3220.0, interval: 100 }, arcUntil: "2027-12-03", base: "EDFE", equipment: ["Garmin G5", "Garmin GTN 650", "Rotax 912S"], color: "#0891b2", year: 2012, fuel: "MoGas / AvGas", cruiseKt: 108 },
  { id: "D-EIBF", type: "Cessna C152", short: "C152", class: "SEP", group: "Schulung", seats: 2, pricePerHour: 189, status: "verfuegbar", hobbs: 12408.1, nextService: { name: "50-Std.-Kontrolle", dueAt: 12441.0, interval: 50 }, arcUntil: "2027-03-02", base: "EDFE", equipment: ["Mode-S Transponder", "GNS 430"], color: "#059669", year: 1981, fuel: "AvGas 100LL", cruiseKt: 95 },
  { id: "D-EIBG", type: "Cessna C152", short: "C152", class: "SEP", group: "Schulung", seats: 2, pricePerHour: 189, status: "verfuegbar", hobbs: 10877.4, nextService: { name: "100-Std.-Kontrolle", dueAt: 10893.0, interval: 100 }, arcUntil: "2027-06-21", base: "EDFE", equipment: ["Mode-S Transponder", "Garmin G5"], color: "#16a34a", year: 1979, fuel: "AvGas 100LL", cruiseKt: 95 },
  { id: "D-EJSN", type: "Cessna C152", short: "C152", class: "SEP", group: "Schulung", seats: 2, pricePerHour: 189, status: "verfuegbar", hobbs: 9930.0, nextService: { name: "50-Std.-Kontrolle", dueAt: 9969.0, interval: 50 }, arcUntil: "2027-01-30", base: "EDFE", equipment: ["Mode-S Transponder"], color: "#65a30d", year: 1980, fuel: "AvGas 100LL", cruiseKt: 95 },
  { id: "D-EIBH", type: "Cessna C152", short: "C152", class: "SEP", group: "Schulung", seats: 2, pricePerHour: 189, status: "wartung", statusNote: "Motorwechsel, voraussichtlich bis Mitte Dezember", hobbs: 13002.7, base: "EDFE", equipment: ["Mode-S Transponder"], color: "#4d7c0f", year: 1977, fuel: "AvGas 100LL", cruiseKt: 95 },
  { id: "D-ELSL", type: "Diamond DA40 NG", short: "DA40", class: "SEP", group: "Schulung", restriction: "Nicht für PPL-Schulung", seats: 4, pricePerHour: 279, status: "verfuegbar", hobbs: 4410.9, nextService: { name: "100-Std.-Kontrolle", dueAt: 4466.0, interval: 100 }, arcUntil: "2027-08-30", base: "EDFE", equipment: ["Garmin G1000 NXi", "GFC700 Autopilot"], color: "#7c3aed", year: 2016, fuel: "Jet A-1", cruiseKt: 130 },
  { id: "D-EEAX", type: "Cirrus SR20 G6", short: "SR20", class: "SEP", group: "Schulung", seats: 4, pricePerHour: 349, status: "verfuegbar", hobbs: 1820.3, nextService: { name: "100-Std.-Kontrolle", dueAt: 1880.0, interval: 100 }, arcUntil: "2027-04-11", base: "EDFE", equipment: ["Perspective+ Avionik", "CAPS Fallschirm", "Autopilot"], color: "#db2777", year: 2021, fuel: "AvGas 100LL", cruiseKt: 150 },
  { id: "D-EMFZ", type: "Cirrus SR20 G6", short: "SR20", class: "SEP", group: "Schulung", seats: 4, pricePerHour: 349, status: "verfuegbar", hobbs: 1544.8, nextService: { name: "50-Std.-Kontrolle", dueAt: 1561.0, interval: 50 }, arcUntil: "2027-02-19", base: "EDFE", equipment: ["Perspective+ Avionik", "CAPS Fallschirm", "Autopilot"], color: "#be185d", year: 2022, fuel: "AvGas 100LL", cruiseKt: 150 },
  { id: "D-EJDT", type: "Cessna C182T", short: "C182", class: "SEP", group: "Charter", seats: 4, pricePerHour: 319, status: "verfuegbar", hobbs: 5512.0, base: "EDFE", equipment: ["Garmin G1000", "KAP140 Autopilot"], color: "#ea580c", year: 2006, fuel: "AvGas 100LL", cruiseKt: 140 },
  { id: "D-EGSK", type: "Cirrus SR22T G7", short: "SR22T", class: "SEP", group: "Charter", seats: 5, pricePerHour: 459, status: "verfuegbar", hobbs: 410.4, base: "EDFE", equipment: ["Perspective+ Avionik", "Turbo", "Sauerstoff", "CAPS"], color: "#c2410c", year: 2024, fuel: "AvGas 100LL", cruiseKt: 180 },
  { id: "D-GAMU", type: "Piper PA-44-180T Turbo Seminole", short: "PA44", class: "MEP", group: "Schulung", seats: 4, pricePerHour: 469, status: "verfuegbar", hobbs: 6230.5, base: "EDFC", equipment: ["Zweimot", "IFR", "GNS 530W"], color: "#9333ea", year: 1981, fuel: "AvGas 100LL", cruiseKt: 160 },
  { id: "D-EIFR", type: "FNPT II · Cirrus", short: "SIM", class: "SIM", group: "Simulator", seats: 2, pricePerHour: 129, status: "verfuegbar", hobbs: 2870.0, base: "EDFE", equipment: ["Full Glass Cockpit", "Visual 180°"], color: "#475569" },
  { id: "D-EDAI", type: "FNPT II · DA40/DA42", short: "SIM", class: "SIM", group: "Simulator", seats: 2, pricePerHour: 119, status: "verfuegbar", hobbs: 3311.0, base: "EDFE", equipment: ["G1000", "Visual 180°"], color: "#64748b" },
];

const people: Person[] = [
  { id: "p1", firstName: "Max", lastName: "Mustermann", roles: ["Flugschüler"], email: "max.mustermann@example.de", phone: "+49 170 1234567", licenseStatus: "ok", since: 2026, hue: 212 },
  { id: "p2", firstName: "Julia", lastName: "Brandt", roles: ["Fluglehrer", "Pilot"], email: "j.brandt@example.de", phone: "+49 171 2345678", licenseStatus: "ok", since: 2012, hue: 330 },
  { id: "p3", firstName: "Thomas", lastName: "Keller", roles: ["Fluglehrer", "Vorstand"], email: "t.keller@example.de", phone: "+49 172 3456789", licenseStatus: "ok", since: 2004, hue: 150 },
  { id: "p10", firstName: "Miriam", lastName: "Wolf", roles: ["Fluglehrer", "Pilot"], email: "m.wolf@example.de", phone: "+49 177 8901234", licenseStatus: "bald", licenseNote: "FI-Berechtigung in 6 Wochen", since: 2009, hue: 300 },
  { id: "p4", firstName: "Lena", lastName: "Fischer", roles: ["Flugschüler"], email: "lena.f@example.de", phone: "+49 173 4567890", licenseStatus: "ok", since: 2026, hue: 40 },
  { id: "p5", firstName: "Can", lastName: "Yilmaz", roles: ["Pilot"], email: "c.yilmaz@example.de", phone: "+49 174 5678901", licenseStatus: "abgelaufen", licenseNote: "SEP-Berechtigung abgelaufen", since: 2016, hue: 0 },
  { id: "p6", firstName: "Sophie", lastName: "Wagner", roles: ["Pilot"], email: "sophie.wagner@example.de", phone: "+49 175 6789012", licenseStatus: "ok", since: 2021, hue: 270 },
  { id: "p9", firstName: "Jonas", lastName: "Becker", roles: ["Flugschüler"], email: "jonas.b@example.de", phone: "+49 176 7890123", licenseStatus: "ok", since: 2025, hue: 100 },
  { id: "p11", firstName: "Felix", lastName: "Neumann", roles: ["Flugschüler"], email: "f.neumann@example.de", phone: "+49 176 1112223", licenseStatus: "ok", since: 2026, hue: 180 },
  { id: "p12", firstName: "Laura", lastName: "Richter", roles: ["Pilot"], email: "l.richter@example.de", phone: "+49 160 3334445", licenseStatus: "ok", since: 2018, hue: 20 },
  { id: "p7", firstName: "Peter", lastName: "Hoffmann", roles: ["Werkstatt"], email: "werft@example.de", phone: "+49 6103 123456", licenseStatus: "ok", since: 2010, hue: 25 },
  { id: "p8", firstName: "Anna", lastName: "Schulz", roles: ["Verwaltung"], email: "buero@example.de", phone: "+49 6103 654321", licenseStatus: "ok", since: 2015, hue: 190 },
];

/** Ablauf der bisherigen Ausbildung: [Tag relativ zu heute, Flugzeug, Ziel, Minuten, Landungen, Rolle, Flugart, Notiz, Lehrer] */
type Row = [number, string, string, number, number, FlightRole, FlightType, string, string?];
const history: Row[] = [
  [-182, "D-ERPE", "EDFE", 41, 2, "Dual", "SCH", "Schnupperflug", "p3"],
  [-170, "D-ERPE", "EDFE", 58, 1, "Dual", "S", "Ü 1–4 Einweisung, Wirkung der Steuer", "p2"],
  [-163, "D-ERPE", "EDFE", 62, 1, "Dual", "S", "Ü 5–6 Rollen, Geradeaus- und Horizontalflug", "p2"],
  [-155, "D-ERPE", "EDFE", 55, 1, "Dual", "S", "Ü 7–8 Steig- und Sinkflug", "p2"],
  [-149, "D-EIBG", "EDFE", 60, 1, "Dual", "S", "Ü 9 Kurven", "p2"],
  [-140, "D-EIBG", "EDFE", 52, 1, "Dual", "S", "Ü 10a/b Langsamflug, Überziehen", "p2"],
  [-133, "D-ERPE", "EDFE", 48, 1, "Dual", "S", "Ü 11 Trudelvermeidung", "p3"],
  [-121, "D-EMFE", "EDFE", 57, 6, "Dual", "S", "Ü 12–13 Platzrunden", "p2"],
  [-114, "D-EMFE", "EDFE", 63, 8, "Dual", "S", "Ü 13 Platzrunden, Touch & Go", "p2"],
  [-98, "D-EMFE", "EDFE", 51, 7, "Dual", "S", "Ü 13 Platzrunden, Notverfahren", "p2"],
  [-86, "D-EMFE", "EDFE", 46, 6, "Dual", "S", "Ü 13 Platzrunden, Seitenwind", "p10"],
  [-79, "D-EMFE", "EDFE", 34, 4, "Dual", "S", "Vorbereitung Alleinflug", "p2"],
  [-79, "D-EMFE", "EDFE", 21, 3, "Solo", "S", "Ü 14 Erster Alleinflug 🎉"],
  [-72, "D-EMFE", "EDFE", 68, 7, "Dual", "S", "Ü 15 Fortgeschrittene Kurven", "p2"],
  [-62, "D-EMFE", "EDFE", 57, 1, "Dual", "S", "Ü 16 Notlandeübungen", "p2"],
  [-57, "D-EMFE", "EDFE", 42, 5, "Solo", "S", "Platzrunden allein"],
  [-50, "D-EMFE", "EDFZ", 29, 1, "Dual", "S", "Ü 18a Navigation – Hinflug", "p2"],
  [-50, "D-EMFE", "EDFE", 21, 1, "Dual", "S", "Ü 18a Navigation – Rückflug", "p2"],
  [-40, "D-EMFE", "EDFU", 36, 1, "Dual", "S", "Ü 18a Navigation – Hinflug", "p2"],
  [-40, "D-EMFE", "EDFE", 20, 1, "Dual", "S", "Ü 18a Navigation – Rückflug", "p2"],
  [-32, "D-EMFE", "EDFB", 66, 1, "Dual", "S", "Ü 18b Orientierungsverlust, Ausweichen", "p2"],
  [-32, "D-EMFE", "EDFE", 40, 1, "Dual", "S", "Rückflug", "p2"],
  [-20, "D-EMFE", "EDFE", 110, 6, "Dual", "S", "Ü 17 Sicherheitslandung, Platzrunden", "p2"],
  [-9, "D-EIBG", "EDFE", 38, 4, "Solo", "S", "Platzrunden allein"],
];

function buildFlights(today: Date, aircraft: Aircraft[]): Flight[] {
  const r = rng(7);
  const hobbs: Record<string, number> = Object.fromEntries(aircraft.map((a) => [a.id, a.hobbs]));
  const flights: Flight[] = [];
  // Rückwärts durchlaufen, damit die Zählerstände zum aktuellen Stand passen
  for (let i = history.length - 1; i >= 0; i--) {
    const [day, ac, to, minutes, landings, role, type, note, fi] = history[i];
    const sameDayEarlier = history.filter((h, j) => j < i && h[0] === day);
    const prev = history[i - 1];
    const from = sameDayEarlier.length && prev ? prev[2] : ORG.base;
    const startMin = (sameDayEarlier.length ? 15 * 60 : 10 * 60 + Math.round(r() * 12) * 15) + sameDayEarlier.reduce((s, h) => s + h[3] + 40, 0);
    const offBlock = startMin;
    const takeoff = offBlock + 10 + Math.round(r() * 5);
    const landing = takeoff + minutes;
    const onBlock = landing + 6 + Math.round(r() * 4);
    const block = onBlock - offBlock;
    const hobbsTime = Math.round((block / 60) * 10) / 10;
    const end = hobbs[ac];
    const start = Math.round((end - hobbsTime) * 10) / 10;
    hobbs[ac] = start;
    const f: Flight = {
      id: `f${i}`,
      date: isoDate(addDays(today, day)),
      aircraftId: ac,
      pilotId: "p1",
      instructorId: fi,
      from,
      to,
      offBlock: minutesToTime(offBlock),
      takeoff: minutesToTime(takeoff),
      landing: minutesToTime(landing),
      onBlock: minutesToTime(onBlock),
      minutes,
      blockMinutes: block,
      landings,
      type,
      role,
      hobbsStart: start,
      hobbsEnd: end,
      cost: 0,
      note,
    };
    f.cost = costBreakdown(f, aircraft.find((a) => a.id === ac)).total;
    flights.push(f);
  }
  return flights; // neueste zuerst
}

function at(day: Date, h: number, m = 0) {
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return isoDateTime(d);
}

function buildReservations(today: Date): Reservation[] {
  const t = startOfDay(today);
  const d = (n: number) => addDays(t, n);
  const mine: Reservation[] = [
    { id: "r-me1", aircraftId: "D-ERPE", pilotId: "p1", instructorId: "p2", start: at(d(0), 13), end: at(d(0), 15, 45), purpose: "Schulung", kind: "Reservierung", plannedMinutes: 90, note: "Ü 18c Funknavigation" },
    { id: "r-me2", aircraftId: "D-ERPE", pilotId: "p1", instructorId: "p2", start: at(d(1), 14, 30), end: at(d(1), 17), purpose: "Schulung", kind: "Reservierung", plannedMinutes: 90, note: "Überlandflug EDFE – EDFB – EDFU" },
    { id: "r-me3", aircraftId: "D-ERPE", pilotId: "p1", start: at(d(2), 14), end: at(d(2), 17), purpose: "Alleinflug", kind: "Reservierung", plannedMinutes: 60, note: "Platzrunden allein" },
    { id: "r-me4", aircraftId: "D-EIFR", pilotId: "p1", instructorId: "p3", start: at(d(6), 18), end: at(d(6), 20), purpose: "Simulator", kind: "Anfrage", plannedMinutes: 90, note: "Ü 19 Grundlagen Instrumentenflug" },
  ];
  const maint: Reservation[] = [
    { id: "r-w1", aircraftId: "D-EMFE", pilotId: "p7", start: at(d(-18), 0), end: at(d(8), 17), purpose: "Wartung", kind: "Reservierung", note: "Jahresnachprüfung" },
    { id: "r-w2", aircraftId: "D-EIBH", pilotId: "p7", start: at(d(-22), 0), end: at(d(12), 23, 59), purpose: "Wartung", kind: "Reservierung", note: "Motorwechsel" },
  ];
  const all = [...mine, ...maint];
  const r = rng(99);
  const pilots = ["p4", "p5", "p6", "p9", "p11", "p12", "p2", "p3", "p10"];
  const students = ["p4", "p9", "p11"];
  const fis = ["p2", "p3", "p10"];
  const bookable = fleet.filter((a) => a.status === "verfuegbar");
  let n = 0;
  for (let day = -2; day <= 14; day++) {
    for (const ac of bookable) {
      const busy = ac.group === "Schulung" && ac.class === "SEP" && !ac.restriction;
      const blocks = ac.group === "Simulator" ? Math.floor(r() * 2.5) : busy ? 2 + Math.floor(r() * 3) : Math.floor(r() * 2.5);
      let cursor = 8 * 60 + Math.round(r() * 3) * 30;
      for (let b = 0; b < blocks; b++) {
        const len = (ac.group === "Simulator" ? 2 : 1.5 + Math.round(r() * 3) * 0.5) * 60 + (r() < 0.25 ? 30 : 0);
        const s = cursor;
        const e = s + len;
        if (e > 19 * 60 + 30) break;
        cursor = e + Math.round(r() * 2) * 30;
        const start = at(d(day), Math.floor(s / 60), s % 60);
        const end = at(d(day), Math.floor(e / 60), e % 60);
        const clash = all.some((x) => x.aircraftId === ac.id && x.start < end && x.end > start);
        if (clash) continue;
        const isStudent = r() < 0.5 && ac.group !== "Charter";
        const pilot = isStudent ? students[Math.floor(r() * students.length)] : pilots[Math.floor(r() * pilots.length)];
        const fi = isStudent || ac.group === "Simulator" ? fis[Math.floor(r() * fis.length)] : undefined;
        const fiBusy = fi && all.some((x) => (x.instructorId === fi || x.pilotId === fi) && x.start < end && x.end > start);
        const pilotBusy = all.some((x) => x.pilotId === pilot && x.start < end && x.end > start);
        if (pilotBusy) continue;
        all.push({
          id: `r${n++}`,
          aircraftId: ac.id,
          pilotId: pilot,
          instructorId: fiBusy ? undefined : fi,
          start,
          end,
          purpose: ac.group === "Simulator" ? "Simulator" : isStudent ? (fiBusy ? "Alleinflug" : "Schulung") : "Privatflug",
          kind: "Reservierung",
        });
      }
    }
  }
  return all;
}

function buildDefects(today: Date): Defect[] {
  const t = startOfDay(today);
  return [
    { id: "m1", aircraftId: "D-ERPE", title: "Linkes Landelicht flackert", description: "Beim Rollen in der Dämmerung aufgefallen, evtl. Wackelkontakt.", severity: "mittel", status: "offen", reportedBy: "p6", date: isoDate(addDays(t, -3)) },
    { id: "m2", aircraftId: "D-EIBF", title: "Kratzer an der Tür rechts", severity: "gering", status: "offen", reportedBy: "p5", date: isoDate(addDays(t, -12)) },
    { id: "m3", aircraftId: "D-EIBH", title: "Öldruck schwankt", description: "Motorwechsel beauftragt.", severity: "flugrelevant", status: "in Arbeit", reportedBy: "p3", date: isoDate(addDays(t, -24)) },
    { id: "m4", aircraftId: "D-EIBG", title: "Headset-Buchse rechts knackt", severity: "gering", status: "offen", reportedBy: "p1", date: isoDate(addDays(t, -9)) },
    { id: "m5", aircraftId: "D-ERPE", title: "Sitzverstellung Pilotensitz schwergängig", severity: "gering", status: "behoben", reportedBy: "p2", date: isoDate(addDays(t, -40)) },
  ];
}

function buildFinance(today: Date, flights: Flight[], aircraft: Aircraft[]) {
  const t = startOfDay(today);
  const tx: Transaction[] = [];
  const invoices: Invoice[] = [];
  let no = 202601000;
  let bn = 12547400;
  const start = addDays(t, -186);

  // Gebühren zu Ausbildungsbeginn
  const fee: Invoice = {
    id: "i-fee",
    no: String(no++),
    date: isoDate(start),
    title: "Gebührenabrechnung",
    amount: 1450,
    directDebit: true,
    status: "bezahlt",
    lines: [
      { text: "Ausbildungsgebühr PPL(A) – Theorie & Lehrmaterial", amount: 1200 },
      { text: "Aufnahmegebühr", amount: 250 },
    ],
  };
  invoices.push(fee);
  tx.push(
    { id: `b${bn++}`, date: fee.date, account: "Personenkonto", text: "Gebührenabrechnung", detail: "Ausbildungsgebühr PPL(A)", invoiceNo: fee.no, amount: -1200, kind: "gebuehr" },
    { id: `b${bn++}`, date: fee.date, account: "Personenkonto", text: "Gebührenabrechnung", detail: "Aufnahmegebühr", invoiceNo: fee.no, amount: -250, kind: "gebuehr" },
    { id: `b${bn++}`, date: isoDate(addDays(start, 2)), account: "Personenkonto", text: `Lastschrift RE ${fee.no} – 1. Teil`, amount: 650, kind: "lastschrift" },
    { id: `b${bn++}`, date: isoDate(addDays(start, 30)), account: "Personenkonto", text: `Lastschrift RE ${fee.no} – 2. Teil`, amount: 400, kind: "lastschrift" },
    { id: `b${bn++}`, date: isoDate(addDays(start, 60)), account: "Personenkonto", text: `Lastschrift RE ${fee.no} – 3. Teil`, amount: 400, kind: "lastschrift" },
  );

  // Flugabrechnungen je Flugtag
  const days = [...new Set(flights.map((f) => f.date))].sort();
  days.forEach((day, idx) => {
    const fs = flights.filter((f) => f.date === day).reverse();
    const lines: Invoice["lines"] = [];
    for (const f of fs) {
      const c = costBreakdown(f, aircraft.find((a) => a.id === f.aircraftId));
      lines.push({ text: `${f.aircraftId} · ${f.from} → ${f.to} · ${c.hobbs.toFixed(1).replace(".", ",")} h`, amount: c.aircraft });
      if (c.instructor) lines.push({ text: `Fluglehrer · ${f.minutes} min`, amount: c.instructor });
      if (c.landings) lines.push({ text: `Landeentgelt · ${f.landings}×`, amount: c.landings });
    }
    const amount = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
    const date = isoDate(addDays(parseISO(day), 1));
    const last = idx === days.length - 1;
    const inv: Invoice = { id: `i-${day}`, no: String(no++), date, title: "Flugabrechnung", amount, directDebit: true, status: last ? "offen" : "bezahlt", lines };
    invoices.push(inv);
    for (const f of fs) {
      tx.push({ id: `b${bn++}`, date, account: "Personenkonto", text: "Flugabrechnung", detail: `${f.aircraftId} · ${f.note ?? ""}`.trim(), invoiceNo: inv.no, amount: -f.cost, kind: "flug" });
    }
    if (!last) tx.push({ id: `b${bn++}`, date: isoDate(addDays(parseISO(date), 3)), account: "Personenkonto", text: `Lastschrift RE ${inv.no}`, amount, kind: "lastschrift" });
  });

  // Akontozahlung (Vorauszahlung für die Prüfung)
  tx.push(
    { id: `b${bn++}`, date: isoDate(addDays(t, -14)), account: "Akontozahlung", text: "Überweisung Akonto Prüfungsflug", amount: 500, kind: "ueberweisung" },
  );

  return {
    transactions: tx.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    invoices: invoices.sort((a, b) => b.date.localeCompare(a.date)),
  };
}

function buildEvents(today: Date): CalendarEvent[] {
  const t = startOfDay(today);
  const d = (n: number) => addDays(t, n);
  return [
    { id: "e1", title: "Theorie: Navigation", start: at(d(1), 18, 30), end: at(d(1), 21), location: "Schulungsraum 1", category: "Theorie", participants: 9, capacity: 14, joined: true, description: "Koppelnavigation, Windrechnung, Kursberechnung mit dem Navigationsrechner." },
    { id: "e2", title: "Sicherheitsbriefing Winterbetrieb", start: at(d(3), 19), end: at(d(3), 20, 30), location: "Clubheim", category: "Briefing", participants: 23, capacity: 40, joined: false, description: "Vereisung, Vorwärmen, kurze Tage – Pflichttermin für alle Charterpiloten und Alleinflieger." },
    { id: "e3", title: "Theorie: Meteorologie", start: at(d(8), 18, 30), end: at(d(8), 21), location: "Schulungsraum 1", category: "Theorie", participants: 11, capacity: 14, joined: true },
    { id: "e4", title: "Funk-Workshop BZF", start: at(d(10), 10), end: at(d(10), 15), location: "Schulungsraum 2", category: "Seminar", participants: 6, capacity: 10, joined: false, description: "Sprechfunkübungen mit Simulation, Vorbereitung auf die BZF-Prüfung." },
    { id: "e5", title: "Weihnachtsfeier der Flugschule", start: at(d(17), 18), end: at(d(17), 23), location: "Hangar 2", category: "Veranstaltung", participants: 47, joined: true, description: "Mit Jahresrückblick und Ehrung der Freiflieger 2026." },
    { id: "e6", title: "Neujahrsfliegen", start: at(d(37), 11), end: at(d(37), 16), location: "Vorfeld EDFE", category: "Veranstaltung", participants: 18, joined: false },
  ];
}

function buildLicenses(today: Date): License[] {
  const t = startOfDay(today);
  return [
    { id: "l1", name: "Flugschüler PPL(A)", detail: "Ausbildung nach EASA Part-FCL", issued: isoDate(addDays(t, -186)), expires: null, kind: "lizenz" },
    { id: "l2", name: "Medical Klasse 2 / LAPL", detail: "Flugmedizinisches Tauglichkeitszeugnis", issued: isoDate(addDays(t, -200)), expires: isoDate(addDays(t, 684)), kind: "medical" },
    { id: "l3", name: "ZÜP", detail: "Zuverlässigkeitsüberprüfung nach § 7 LuftSiG", issued: isoDate(addDays(t, -190)), expires: isoDate(addDays(t, 1740)), kind: "zuep" },
    { id: "l4", name: "Flugfreigabe Alleinflug", detail: "Freigegeben für Aquila A211, Cessna C152, Cessna F172N", issued: isoDate(addDays(t, -79)), expires: null, kind: "freigabe" },
    { id: "l5", name: "BZF I", detail: "Flugfunkzeugnis – Prüfung ausstehend", expires: null, kind: "funk" },
  ];
}

function buildTraining(today: Date, flights: Flight[]): Training {
  const t = startOfDay(today);
  const past = (n: number) => isoDate(addDays(t, -n));
  const L = (code: string, title: string, status: Training["modules"][number]["lessons"][number]["status"], daysAgo?: number, comment?: string, instructorId = "p2") => ({
    id: code,
    code,
    title,
    status,
    date: daysAgo !== undefined ? past(daysAgo) : undefined,
    instructorId: status === "offen" ? undefined : instructorId,
    flights: daysAgo !== undefined ? Math.max(1, flights.filter((f) => f.note?.includes(code)).length) : undefined,
    comment,
  });
  return {
    program: "PPL(A) gem. EASA Part-FCL",
    started: past(186),
    instructorId: "p2",
    theoryExam: isoDate(addDays(t, 52)),
    modules: [
      {
        id: "g",
        title: "Grundlagen",
        lessons: [
          L("Ü 1", "Einweisung in das Flugzeug", "erledigt", 170),
          L("Ü 2", "Vorbereitung und Maßnahmen nach dem Flug", "erledigt", 170),
          L("Ü 3", "Flugerfahrung", "erledigt", 170),
          L("Ü 4", "Wirkung der Steuer", "erledigt", 170),
          L("Ü 5", "Rollen", "erledigt", 163),
          L("Ü 6", "Geradeaus- und Horizontalflug", "erledigt", 163),
          L("Ü 7", "Steigflug", "erledigt", 155),
          L("Ü 8", "Sinkflug", "erledigt", 155),
          L("Ü 9", "Kurven", "erledigt", 149, "Koordination gut, auf Höhe achten."),
        ],
      },
      {
        id: "p",
        title: "Start, Landung & Platzrunde",
        lessons: [
          L("Ü 10a", "Langsamflug", "erledigt", 140),
          L("Ü 10b", "Überziehen", "erledigt", 140),
          L("Ü 11", "Vermeiden von Trudeln", "erledigt", 133, undefined, "p3"),
          L("Ü 12", "Start und Steigflug in den Gegenanflug", "erledigt", 121),
          L("Ü 13", "Platzrunde, Anflug und Landung", "erledigt", 86, "Landungen konstant, Seitenwind bis 10 kt sicher.", "p10"),
        ],
      },
      {
        id: "s",
        title: "Alleinflug & Fortgeschrittenes",
        lessons: [
          L("Ü 14", "Erster Alleinflug", "erledigt", 79, "Glückwunsch zum ersten Alleinflug!"),
          L("Ü 15", "Fortgeschrittene Kurven", "erledigt", 72),
          L("Ü 16", "Notlandung ohne Motorleistung", "erledigt", 62),
          L("Ü 17", "Sicherheitslandung", "erledigt", 20),
        ],
      },
      {
        id: "n",
        title: "Navigation",
        lessons: [
          L("Ü 18a", "Navigation", "erledigt", 40, "Flugdurchführung sauber, Flugplanung vorab noch genauer."),
          L("Ü 18b", "Navigation bei Problemen", "erledigt", 32),
          L("Ü 18c", "Funknavigation", "aktuell"),
          L("Ü 19", "Grundlagen des Instrumentenflugs", "offen"),
          L("XC", "Allein-Überlandflug 270 km mit 2 Landungen", "offen"),
        ],
      },
      {
        id: "x",
        title: "Prüfung",
        lessons: [
          L("PV", "Prüfungsvorbereitung & Checkflug", "offen"),
          L("PP", "Praktische Prüfung", "offen"),
        ],
      },
    ],
    theory: [
      { id: "th1", name: "Luftrecht", progress: 1, passed: past(30) },
      { id: "th2", name: "Menschliches Leistungsvermögen", progress: 1, passed: past(30) },
      { id: "th3", name: "Meteorologie", progress: 0.65 },
      { id: "th4", name: "Kommunikation", progress: 1, passed: past(30) },
      { id: "th5", name: "Grundlagen des Fliegens", progress: 0.8 },
      { id: "th6", name: "Betriebliche Verfahren", progress: 0.45 },
      { id: "th7", name: "Flugleistung und Flugplanung", progress: 0.35 },
      { id: "th8", name: "Allgemeine Luftfahrzeugkunde", progress: 0.7 },
      { id: "th9", name: "Navigation", progress: 0.25 },
    ],
  };
}

const documents: DocumentItem[] = [
  { id: "d1", title: "Solo Test Cessna C172", folder: "Ausbildungsunterlagen", size: "320 KB", updated: "2026-07-29", aircraftId: "D-ERPE" },
  { id: "d2", title: "Solo Test Cessna C152", folder: "Ausbildungsunterlagen", size: "310 KB", updated: "2026-07-29", aircraftId: "D-EIBF" },
  { id: "d3", title: "Solo Test Aquila A211", folder: "Ausbildungsunterlagen", size: "290 KB", updated: "2026-07-29", aircraftId: "D-EMFE" },
  { id: "d4", title: "Solo Test Cirrus SR20", folder: "Ausbildungsunterlagen", size: "350 KB", updated: "2026-07-29", aircraftId: "D-EEAX" },
  { id: "d5", title: "Garmin G5 Benutzerhandbuch", folder: "Handbücher", size: "6,1 MB", updated: "2026-03-06" },
  { id: "d6", title: "Flughandbuch Aquila A211", folder: "Handbücher", size: "14,2 MB", updated: "2025-02-14", aircraftId: "D-EMFE" },
  { id: "d7", title: "Pilot's Operating Handbook F172N", folder: "Handbücher", size: "11,8 MB", updated: "2024-10-01", aircraftId: "D-ERPE" },
  { id: "d8", title: "Checkliste Cessna F172N", folder: "Checklisten", size: "410 KB", updated: "2026-02-10", aircraftId: "D-ERPE" },
  { id: "d9", title: "Checkliste Cessna C152", folder: "Checklisten", size: "380 KB", updated: "2026-02-10", aircraftId: "D-EIBF" },
  { id: "d10", title: "Checkliste Aquila A211", folder: "Checklisten", size: "360 KB", updated: "2026-01-21", aircraftId: "D-EMFE" },
  { id: "d11", title: "Preisliste Charter & Schulung 2026", folder: "Preislisten", size: "160 KB", updated: "2026-01-01" },
  { id: "d12", title: "Platzrunde & Lärmschutz EDFE", folder: "Pilot's Info", size: "1,2 MB", updated: "2026-04-15" },
  { id: "d13", title: "Rundschreiben: Winterbetrieb & Vorwärmen", folder: "Pilot's Info", size: "120 KB", updated: "2026-11-18", isNew: true },
  { id: "d14", title: "Flugbetriebshandbuch der Flugschule", folder: "Pilot's Info", size: "2,4 MB", updated: "2026-05-02" },
];

function buildNews(today: Date): NewsItem[] {
  const t = startOfDay(today);
  return [
    { id: "nw1", title: "Winterbetrieb ab 1. Dezember", text: "Bitte beachtet die neuen Vorwärmzeiten und das Rundschreiben in den Dokumenten. Flugzeuge stehen ab sofort im beheizten Hangar 2.", date: isoDate(addDays(t, -6)), author: "p3" },
    { id: "nw2", title: "D-EMFE zurück ab nächster Woche", text: "Die Jahresnachprüfung der Aquila ist fast abgeschlossen. Die Maschine ist voraussichtlich ab dem 3.12. wieder buchbar.", date: isoDate(addDays(t, -2)), author: "p7" },
  ];
}

export function createSeed(now = new Date()): DemoState {
  const today = startOfDay(now);
  const aircraft = fleet.map((a) => ({ ...a }));
  const flights = buildFlights(today, aircraft);
  const { transactions, invoices } = buildFinance(today, flights, aircraft);
  return {
    version: STATE_VERSION,
    meId: "p1",
    releasedAircraft: ["D-EMFE", "D-EIBF", "D-EIBG", "D-EJSN", "D-EIBH", "D-ERPE"],
    aircraft,
    people,
    reservations: buildReservations(today),
    flights,
    defects: buildDefects(today),
    transactions,
    invoices,
    events: buildEvents(today),
    licenses: buildLicenses(today),
    training: buildTraining(today, flights),
    documents,
    news: buildNews(today),
    notifications: [
      { id: "n1", text: "Julia Brandt hat deine Schulung heute um 13:00 bestätigt.", date: isoDate(today), read: false, href: "/reservierung" },
      { id: "n2", text: "Neue Flugabrechnung verfügbar.", date: isoDate(addDays(today, -8)), read: false, href: "/finanzen" },
      { id: "n3", text: "Neues Rundschreiben: Winterbetrieb & Vorwärmen", date: isoDate(addDays(today, -7)), read: true, href: "/dokumente" },
    ],
  };
}
