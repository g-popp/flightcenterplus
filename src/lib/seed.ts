import type {
  Aircraft,
  CalendarEvent,
  DemoState,
  Defect,
  DocumentItem,
  Flight,
  License,
  Person,
  Reservation,
  Training,
  Transaction,
} from "./types";
import { addDays, isoDate, isoDateTime, minutesToTime, startOfDay } from "./format";

export const ORG = {
  name: "Motorflugschule Demo",
  base: "EDFE",
  baseName: "Egelsbach",
  instructorRate: 68, // EUR pro Stunde
};

export const STATE_VERSION = 3;

/** Deterministischer Zufallsgenerator, damit die Demo-Daten stabil sind. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const aircraft: Aircraft[] = [
  {
    id: "D-EFCP",
    type: "Cessna 172S Skyhawk",
    short: "C172",
    class: "SEP",
    seats: 4,
    pricePerHour: 239,
    status: "verfuegbar",
    hobbs: 4812.4,
    nextService: { name: "50-Std.-Kontrolle", dueAt: 4831.0, interval: 50 },
    arcUntil: "2027-05-14",
    base: ORG.base,
    equipment: ["Garmin G1000", "Autopilot KAP140", "ADS-B Out"],
    color: "#2563eb",
    year: 2011,
    fuel: "AvGas 100LL",
    cruiseKt: 122,
    burnLph: 34,
  },
  {
    id: "D-EKLM",
    type: "Piper PA-28-181 Archer III",
    short: "PA28",
    class: "SEP",
    seats: 4,
    pricePerHour: 219,
    status: "verfuegbar",
    hobbs: 7321.9,
    nextService: { name: "100-Std.-Kontrolle", dueAt: 7398.0, interval: 100 },
    arcUntil: "2027-02-02",
    base: ORG.base,
    equipment: ["GNS 430W", "Moving Map", "ADS-B Out"],
    color: "#059669",
    year: 2001,
    fuel: "AvGas 100LL",
    cruiseKt: 118,
    burnLph: 36,
  },
  {
    id: "D-ESTU",
    type: "Diamond DA40 NG",
    short: "DA40",
    class: "SEP",
    seats: 4,
    pricePerHour: 259,
    status: "verfuegbar",
    hobbs: 2190.3,
    nextService: { name: "100-Std.-Kontrolle", dueAt: 2208.0, interval: 100 },
    arcUntil: "2027-08-30",
    base: ORG.base,
    equipment: ["Garmin G1000 NXi", "GFC700 Autopilot", "Jet-A1 Diesel"],
    color: "#7c3aed",
    year: 2018,
    fuel: "Jet A-1",
    cruiseKt: 135,
    burnLph: 22,
  },
  {
    id: "D-EAVN",
    type: "Cessna 152",
    short: "C152",
    class: "SEP",
    seats: 2,
    pricePerHour: 169,
    status: "wartung",
    statusNote: "100-Std.-Kontrolle in der Werft, voraussichtlich bis übermorgen",
    hobbs: 11208.7,
    nextService: { name: "100-Std.-Kontrolle", dueAt: 11210.0, interval: 100 },
    arcUntil: "2026-12-19",
    base: ORG.base,
    equipment: ["Garmin G5", "Mode-S Transponder"],
    color: "#d97706",
    year: 1979,
    fuel: "AvGas 100LL",
    cruiseKt: 95,
    burnLph: 22,
  },
  {
    id: "D-GFLY",
    type: "Diamond DA42 Twin Star",
    short: "DA42",
    class: "MEP",
    seats: 4,
    pricePerHour: 449,
    status: "verfuegbar",
    hobbs: 3540.1,
    nextService: { name: "50-Std.-Kontrolle", dueAt: 3589.0, interval: 50 },
    arcUntil: "2027-04-11",
    base: ORG.base,
    equipment: ["Garmin G1000", "GFC700 Autopilot", "IFR", "Known Icing: nein"],
    color: "#db2777",
    year: 2009,
    fuel: "Jet A-1",
    cruiseKt: 150,
    burnLph: 38,
  },
];

const people: Person[] = [
  { id: "p1", firstName: "Max", lastName: "Mustermann", roles: ["Pilot", "Flugschüler"], email: "max.mustermann@example.de", phone: "+49 170 1234567", licenseStatus: "bald", licenseNote: "Medical läuft bald ab", since: 2019, hue: 212 },
  { id: "p2", firstName: "Julia", lastName: "Brandt", roles: ["Fluglehrer", "Pilot"], email: "j.brandt@example.de", phone: "+49 171 2345678", licenseStatus: "ok", since: 2012, hue: 330 },
  { id: "p3", firstName: "Thomas", lastName: "Keller", roles: ["Fluglehrer", "Vorstand"], email: "t.keller@example.de", phone: "+49 172 3456789", licenseStatus: "ok", since: 2004, hue: 150 },
  { id: "p4", firstName: "Lena", lastName: "Fischer", roles: ["Flugschüler"], email: "lena.f@example.de", phone: "+49 173 4567890", licenseStatus: "ok", since: 2026, hue: 40 },
  { id: "p5", firstName: "Can", lastName: "Yilmaz", roles: ["Pilot"], email: "c.yilmaz@example.de", phone: "+49 174 5678901", licenseStatus: "abgelaufen", licenseNote: "SEP-Berechtigung abgelaufen", since: 2016, hue: 0 },
  { id: "p6", firstName: "Sophie", lastName: "Wagner", roles: ["Pilot"], email: "sophie.wagner@example.de", phone: "+49 175 6789012", licenseStatus: "ok", since: 2021, hue: 270 },
  { id: "p7", firstName: "Peter", lastName: "Hoffmann", roles: ["Werkstatt"], email: "werft@example.de", phone: "+49 6103 123456", licenseStatus: "ok", since: 2010, hue: 25 },
  { id: "p8", firstName: "Anna", lastName: "Schulz", roles: ["Verwaltung", "Vorstand"], email: "buero@example.de", phone: "+49 6103 654321", licenseStatus: "ok", since: 2015, hue: 190 },
  { id: "p9", firstName: "Jonas", lastName: "Becker", roles: ["Flugschüler"], email: "jonas.b@example.de", phone: "+49 176 7890123", licenseStatus: "ok", since: 2025, hue: 100 },
  { id: "p10", firstName: "Miriam", lastName: "Wolf", roles: ["Pilot", "Fluglehrer"], email: "m.wolf@example.de", phone: "+49 177 8901234", licenseStatus: "bald", licenseNote: "FI-Berechtigung in 6 Wochen", since: 2009, hue: 300 },
];

const destinations = ["EDFM", "EDFZ", "EDRY", "EDFQ", "EDGS", "EDTY", "EDMA", "EDNY", "EDFH", "EDRZ", "EDKB", "EDFV"];

function buildFlights(today: Date): Flight[] {
  const r = rng(42);
  const flights: Flight[] = [];
  const hobbs: Record<string, number> = Object.fromEntries(aircraft.map((a) => [a.id, a.hobbs]));
  // Rückwärts generieren, damit Zählerstände konsistent zum aktuellen Stand sind
  let day = addDays(startOfDay(today), -2);
  let i = 0;
  while (i < 46) {
    day = addDays(day, -Math.ceil(1 + r() * 8));
    const pool = aircraft.filter((a) => a.class === "SEP");
    const ac = pool[Math.floor(r() * pool.length)];
    const local = r() < 0.35;
    const minutes = local ? 30 + Math.round(r() * 40) : 55 + Math.round(r() * 110);
    const startMin = 8 * 60 + Math.round(r() * 8) * 60 + Math.round(r() * 3) * 15;
    const hobbsTime = Math.round((minutes / 60 - 0.1) * 10) / 10;
    const end = hobbs[ac.id];
    const start = Math.round((end - hobbsTime) * 10) / 10;
    hobbs[ac.id] = start;
    const isTraining = i < 6 && r() < 0.8; // NVFR-Schulung in letzter Zeit
    const role = isTraining ? "Dual" : "PIC";
    const to = local ? ORG.base : destinations[Math.floor(r() * destinations.length)];
    const landings = local ? 3 + Math.floor(r() * 5) : 1 + (r() < 0.3 ? 1 : 0);
    const cost =
      Math.round((hobbsTime * ac.pricePerHour + (role === "Dual" ? (minutes / 60) * ORG.instructorRate : 0)) * 100) / 100;
    flights.push({
      id: `f${i}`,
      date: isoDate(day),
      aircraftId: ac.id,
      pilotId: "p1",
      instructorId: role === "Dual" ? "p2" : undefined,
      from: ORG.base,
      to,
      offBlock: minutesToTime(startMin),
      onBlock: minutesToTime(startMin + minutes),
      minutes,
      landings,
      role,
      night: isTraining,
      hobbsStart: start,
      hobbsEnd: end,
      cost,
      note: isTraining ? "NVFR-Ausbildung" : local ? "Platzrunden" : undefined,
    });
    i++;
  }
  return flights;
}

function at(day: Date, h: number, m = 0) {
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return isoDateTime(d);
}

function buildReservations(today: Date): Reservation[] {
  const t = startOfDay(today);
  const d = (n: number) => addDays(t, n);
  return [
    { id: "r1", aircraftId: "D-EFCP", pilotId: "p6", start: at(d(0), 8), end: at(d(0), 10, 30), purpose: "Privatflug" },
    { id: "r2", aircraftId: "D-EKLM", pilotId: "p4", instructorId: "p3", start: at(d(0), 9), end: at(d(0), 11), purpose: "Schulung", note: "Platzrunden, Ziellandungen" },
    { id: "r3", aircraftId: "D-ESTU", pilotId: "p1", instructorId: "p2", start: at(d(0), 16, 30), end: at(d(0), 19), purpose: "Schulung", note: "NVFR – Nachtflug Überland" },
    { id: "r4", aircraftId: "D-GFLY", pilotId: "p10", start: at(d(0), 13), end: at(d(0), 16), purpose: "Checkflug" },
    { id: "r5", aircraftId: "D-EFCP", pilotId: "p9", instructorId: "p2", start: at(d(0), 12), end: at(d(0), 14), purpose: "Schulung" },
    { id: "r6", aircraftId: "D-EAVN", pilotId: "p7", start: at(d(-1), 7), end: at(d(2), 18), purpose: "Wartung", note: "100-Std.-Kontrolle" },
    { id: "r7", aircraftId: "D-EFCP", pilotId: "p1", start: at(d(2), 10), end: at(d(2), 14), purpose: "Privatflug", note: "Ausflug nach Speyer (EDRY)" },
    { id: "r8", aircraftId: "D-EKLM", pilotId: "p5", start: at(d(1), 10), end: at(d(1), 12), purpose: "Privatflug" },
    { id: "r9", aircraftId: "D-ESTU", pilotId: "p6", start: at(d(1), 14), end: at(d(1), 17), purpose: "Privatflug" },
    { id: "r10", aircraftId: "D-EKLM", pilotId: "p9", instructorId: "p3", start: at(d(3), 9), end: at(d(3), 11), purpose: "Schulung" },
    { id: "r11", aircraftId: "D-ESTU", pilotId: "p1", instructorId: "p2", start: at(d(5), 17), end: at(d(5), 19, 30), purpose: "Schulung", note: "NVFR – Platzrunden Nacht" },
    { id: "r12", aircraftId: "D-GFLY", pilotId: "p3", start: at(d(4), 8), end: at(d(4), 18), purpose: "Privatflug", note: "Reise nach Friedrichshafen" },
    { id: "r13", aircraftId: "D-EFCP", pilotId: "p4", instructorId: "p2", start: at(d(1), 8, 30), end: at(d(1), 10, 30), purpose: "Schulung" },
    { id: "r14", aircraftId: "D-EKLM", pilotId: "p6", start: at(d(6), 11), end: at(d(6), 15), purpose: "Privatflug" },
    { id: "r15", aircraftId: "D-EFCP", pilotId: "p10", start: at(d(3), 15), end: at(d(3), 17), purpose: "Privatflug" },
  ];
}

function buildDefects(today: Date): Defect[] {
  const t = startOfDay(today);
  return [
    { id: "m1", aircraftId: "D-EFCP", title: "Linkes Landelicht flackert", description: "Beim Rollen in der Dämmerung aufgefallen, Wackelkontakt?", severity: "mittel", status: "offen", reportedBy: "p6", date: isoDate(addDays(t, -3)) },
    { id: "m2", aircraftId: "D-EKLM", title: "Kratzer an der Cockpit-Haube rechts", severity: "gering", status: "offen", reportedBy: "p5", date: isoDate(addDays(t, -12)) },
    { id: "m3", aircraftId: "D-EAVN", title: "Öldruckanzeige schwankt", description: "Wird im Rahmen der 100-Std.-Kontrolle geprüft.", severity: "flugrelevant", status: "in Arbeit", reportedBy: "p3", date: isoDate(addDays(t, -2)) },
    { id: "m4", aircraftId: "D-ESTU", title: "Headset-Buchse hinten links ohne Funktion", severity: "gering", status: "offen", reportedBy: "p1", date: isoDate(addDays(t, -20)) },
    { id: "m5", aircraftId: "D-EFCP", title: "Sitzverstellung Pilotensitz schwergängig", severity: "gering", status: "behoben", reportedBy: "p2", date: isoDate(addDays(t, -40)) },
  ];
}

function buildTransactions(today: Date, flights: Flight[]): Transaction[] {
  const t = startOfDay(today);
  const tx: Transaction[] = flights.slice(0, 14).map((f) => ({
    id: `t-${f.id}`,
    date: f.date,
    text: `Flug ${f.aircraftId} · ${f.from} → ${f.to}`,
    detail: `${(f.hobbsEnd - f.hobbsStart).toFixed(1)} h Zähler${f.role === "Dual" ? " + Fluglehrer" : ""}`,
    amount: -f.cost,
    kind: f.role === "Dual" ? "schulung" : "flug",
  }));
  const monthStart = new Date(t.getFullYear(), t.getMonth(), 1);
  tx.push(
    { id: "t-b1", date: isoDate(monthStart), text: "Mitgliedsbeitrag " + monthStart.toLocaleDateString("de-DE", { month: "long" }), amount: -45, kind: "beitrag" },
    { id: "t-b2", date: isoDate(new Date(t.getFullYear(), t.getMonth() - 1, 1)), text: "Mitgliedsbeitrag Vormonat", amount: -45, kind: "beitrag" },
    { id: "t-e1", date: isoDate(addDays(t, -9)), text: "Einzahlung SEPA-Lastschrift", amount: 1000, kind: "einzahlung" },
    { id: "t-e2", date: isoDate(addDays(t, -41)), text: "Einzahlung Überweisung", amount: 1500, kind: "einzahlung" },
    { id: "t-g1", date: isoDate(addDays(t, -25)), text: "Landegebühr EDNY (Fremdplatz)", amount: -28.5, kind: "gebuehr" },
    { id: "t-tr", date: isoDate(addDays(t, -33)), text: "Tankgutschrift EDFM (42 l)", detail: "Beleg eingereicht", amount: 117.6, kind: "treibstoff" },
  );
  return tx.sort((a, b) => b.date.localeCompare(a.date));
}

function buildEvents(today: Date): CalendarEvent[] {
  const t = startOfDay(today);
  const d = (n: number) => addDays(t, n);
  return [
    { id: "e1", title: "Theorie: Navigation & Flugplanung", start: at(d(1), 18, 30), end: at(d(1), 21), location: "Schulungsraum 1", category: "Theorie", participants: 9, capacity: 14, joined: true, description: "Koppelnavigation, Windrechnung, Kraftstoffplanung." },
    { id: "e2", title: "Sicherheitsbriefing Winterbetrieb", start: at(d(3), 19), end: at(d(3), 20, 30), location: "Clubheim", category: "Briefing", participants: 23, capacity: 40, joined: false, description: "Vereisung, Vorwärmen, kurze Tage – Pflichttermin für alle Charterpiloten." },
    { id: "e3", title: "Flugleiterdienst", start: at(d(6), 9), end: at(d(6), 17), location: "Turm " + ORG.base, category: "Dienst", participants: 1, capacity: 2, joined: false },
    { id: "e4", title: "Weihnachtsfeier der Flugschule", start: at(d(17), 18), end: at(d(17), 23), location: "Hangar 2", category: "Veranstaltung", participants: 47, joined: true, description: "Mit Jahresrückblick und Ehrung der Freiflieger 2026." },
    { id: "e5", title: "Auffrischungsseminar FI(A)", start: at(d(10), 9), end: at(d(11), 17), location: "Online", category: "Seminar", participants: 12, capacity: 20, joined: false },
    { id: "e6", title: "Theorie: Meteorologie", start: at(d(8), 18, 30), end: at(d(8), 21), location: "Schulungsraum 1", category: "Theorie", participants: 11, capacity: 14, joined: true },
    { id: "e7", title: "Neujahrsfliegen", start: at(d(37), 11), end: at(d(37), 16), location: "Vorfeld " + ORG.base, category: "Veranstaltung", participants: 18, joined: false },
  ];
}

function buildLicenses(today: Date): License[] {
  const t = startOfDay(today);
  return [
    { id: "l1", name: "PPL(A)", detail: "Privatpilotenlizenz Flugzeug, DE.FCL.12345", issued: "2019-08-21", expires: null, kind: "lizenz" },
    { id: "l2", name: "SEP (land)", detail: "Klassenberechtigung einmotorige Kolbenmotorflugzeuge", issued: "2025-08-02", expires: isoDate(addDays(t, 252)), kind: "berechtigung" },
    { id: "l3", name: "Medical Klasse 2", detail: "Flugmedizinisches Tauglichkeitszeugnis, AME Dr. Lang", issued: "2024-12-10", expires: isoDate(addDays(t, 23)), kind: "medical" },
    { id: "l4", name: "Sprachvermerk Englisch", detail: "Level 4 (ICAO)", issued: "2022-03-14", expires: isoDate(addDays(t, 470)), kind: "sprache" },
    { id: "l5", name: "BZF I", detail: "Beschränkt gültiges Flugfunkzeugnis I", issued: "2018-11-02", expires: null, kind: "funk" },
  ];
}

function buildTraining(today: Date): Training {
  const t = startOfDay(today);
  const past = (n: number) => isoDate(addDays(t, -n));
  return {
    program: "Nachtflugberechtigung NVFR",
    started: past(48),
    instructorId: "p2",
    modules: [
      {
        id: "m-theo",
        title: "Theorie",
        lessons: [
          { id: "t1", title: "Nachtflug-Grundlagen & Rechtliches", kind: "Theorie", status: "erledigt", date: past(45), instructorId: "p2", minutes: 120 },
          { id: "t2", title: "Physiologie & Sehen bei Nacht", kind: "Theorie", status: "erledigt", date: past(44), instructorId: "p2", minutes: 90 },
          { id: "t3", title: "Meteorologie & Navigation bei Nacht", kind: "Theorie", status: "erledigt", date: past(38), instructorId: "p3", minutes: 120 },
          { id: "t4", title: "Notverfahren bei Nacht", kind: "Theorie", status: "erledigt", date: past(31), instructorId: "p2", minutes: 90 },
        ],
      },
      {
        id: "m-inst",
        title: "Instrumentenflug-Grundlagen",
        lessons: [
          { id: "i1", title: "Basic Instrument Flying – Lage & Kurven", kind: "Simulator", status: "erledigt", date: past(28), instructorId: "p2", minutes: 60, comment: "Saubere Kurven nach Instrumenten, Scan noch etwas langsam." },
          { id: "i2", title: "Ungewöhnliche Fluglagen", kind: "Flug", status: "erledigt", date: past(21), instructorId: "p2", minutes: 55 },
        ],
      },
      {
        id: "m-night",
        title: "Nachtflugausbildung",
        lessons: [
          { id: "n1", title: "Platzrunden bei Nacht – Dual", kind: "Flug", status: "erledigt", date: past(12), instructorId: "p2", minutes: 70, comment: "Sehr gute Landungen, Anflugwinkel konstant." },
          { id: "n2", title: "Überlandflug bei Nacht – Dual (≥ 27 NM)", kind: "Flug", status: "aktuell", instructorId: "p2", minutes: 90 },
          { id: "n3", title: "Platzrunden bei Nacht – Solo (5 Starts/Landungen)", kind: "Flug", status: "offen" },
          { id: "n4", title: "Abschlussbesprechung & Eintragung", kind: "Prüfung", status: "offen" },
        ],
      },
    ],
  };
}

const documents: DocumentItem[] = [
  { id: "d1", title: "Flughandbuch (POH) Cessna 172S", category: "Handbücher", size: "18,4 MB", updated: "2025-03-02", aircraftId: "D-EFCP" },
  { id: "d2", title: "AFM Diamond DA40 NG", category: "Handbücher", size: "22,1 MB", updated: "2024-11-19", aircraftId: "D-ESTU" },
  { id: "d3", title: "Pilot's Operating Handbook PA-28-181", category: "Handbücher", size: "15,7 MB", updated: "2023-06-08", aircraftId: "D-EKLM" },
  { id: "d4", title: "Checkliste C172S (Kurzfassung)", category: "Checklisten", size: "420 KB", updated: "2026-02-10", aircraftId: "D-EFCP" },
  { id: "d5", title: "Checkliste DA40 NG", category: "Checklisten", size: "380 KB", updated: "2026-01-21", aircraftId: "D-ESTU" },
  { id: "d6", title: "Checkliste DA42 inkl. Notverfahren", category: "Checklisten", size: "610 KB", updated: "2025-09-30", aircraftId: "D-GFLY" },
  { id: "d7", title: "Preisliste Charter & Schulung 2026", category: "Preislisten", size: "160 KB", updated: "2026-01-01", isNew: true },
  { id: "d8", title: "Charterbedingungen & Flugbetriebsordnung", category: "Verträge", size: "290 KB", updated: "2026-04-15" },
  { id: "d9", title: "Ausbildungsvertrag NVFR", category: "Verträge", size: "210 KB", updated: "2026-09-12" },
  { id: "d10", title: "Formular Tankbeleg-Erstattung", category: "Formulare", size: "90 KB", updated: "2025-05-05" },
  { id: "d11", title: "Rundschreiben: Winterbetrieb & Vorwärmen", category: "Rundschreiben", size: "120 KB", updated: "2026-11-18", isNew: true },
  { id: "d12", title: "Masse & Schwerpunkt Rechner (Excel)", category: "Formulare", size: "75 KB", updated: "2026-03-03" },
];

export function createSeed(now = new Date()): DemoState {
  const today = startOfDay(now);
  const flights = buildFlights(today);
  return {
    version: STATE_VERSION,
    meId: "p1",
    aircraft: aircraft.map((a) => ({ ...a })),
    people,
    reservations: buildReservations(today),
    flights,
    defects: buildDefects(today),
    transactions: buildTransactions(today, flights),
    events: buildEvents(today),
    licenses: buildLicenses(today),
    training: buildTraining(today),
    documents,
    notifications: [
      { id: "n1", text: "Dein Medical läuft in 23 Tagen ab.", date: isoDate(today), read: false, href: "/profil" },
      { id: "n2", text: "Julia Brandt hat deine Schulung heute 16:30 bestätigt.", date: isoDate(today), read: false, href: "/reservierung" },
      { id: "n3", text: "Neues Rundschreiben: Winterbetrieb & Vorwärmen", date: isoDate(addDays(today, -7)), read: true, href: "/dokumente" },
    ],
  };
}
