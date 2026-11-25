export type AircraftStatus = "verfuegbar" | "wartung" | "grounded";
export type AircraftClass = "SEP" | "MEP" | "TMG";

export interface Aircraft {
  id: string; // Kennzeichen, z. B. D-EFCP
  type: string;
  short: string;
  class: AircraftClass;
  seats: number;
  pricePerHour: number; // nass, in EUR
  status: AircraftStatus;
  statusNote?: string;
  hobbs: number; // Zählerstand in Stunden
  nextService: { name: string; dueAt: number; interval: number };
  arcUntil: string; // ISO-Datum
  base: string;
  equipment: string[];
  color: string; // Akzentfarbe für Kalender
  year: number;
  fuel: string;
  cruiseKt: number;
  burnLph: number;
}

export type DefectSeverity = "gering" | "mittel" | "flugrelevant";
export type DefectStatus = "offen" | "in Arbeit" | "behoben";

export interface Defect {
  id: string;
  aircraftId: string;
  title: string;
  description?: string;
  severity: DefectSeverity;
  status: DefectStatus;
  reportedBy: string; // Person-ID
  date: string; // ISO
}

export type PersonRole = "Pilot" | "Flugschüler" | "Fluglehrer" | "Vorstand" | "Werkstatt" | "Verwaltung";

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  roles: PersonRole[];
  email: string;
  phone: string;
  licenseStatus: "ok" | "bald" | "abgelaufen";
  licenseNote?: string;
  since: number;
  hue: number; // für Avatarfarbe
}

export type ReservationPurpose = "Privatflug" | "Schulung" | "Checkflug" | "Wartung";

export interface Reservation {
  id: string;
  aircraftId: string;
  pilotId: string;
  instructorId?: string;
  start: string; // ISO Datum + Uhrzeit
  end: string;
  purpose: ReservationPurpose;
  note?: string;
}

export type FlightRole = "PIC" | "Dual" | "FI";

export interface Flight {
  id: string;
  date: string; // ISO-Datum (yyyy-mm-dd)
  aircraftId: string;
  pilotId: string;
  instructorId?: string;
  from: string;
  to: string;
  offBlock: string; // HH:mm
  onBlock: string; // HH:mm
  minutes: number; // Blockzeit
  landings: number;
  role: FlightRole;
  night?: boolean;
  hobbsStart: number;
  hobbsEnd: number;
  cost: number;
  note?: string;
}

export type TransactionKind = "flug" | "beitrag" | "einzahlung" | "gebuehr" | "treibstoff" | "schulung";

export interface Transaction {
  id: string;
  date: string;
  text: string;
  detail?: string;
  amount: number; // negativ = Belastung
  kind: TransactionKind;
}

export type EventCategory = "Theorie" | "Veranstaltung" | "Dienst" | "Seminar" | "Briefing";

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  location: string;
  category: EventCategory;
  participants: number;
  capacity?: number;
  joined: boolean;
  description?: string;
}

export interface License {
  id: string;
  name: string;
  detail: string;
  issued: string;
  expires: string | null;
  kind: "lizenz" | "berechtigung" | "medical" | "sprache" | "funk";
}

export type LessonStatus = "erledigt" | "aktuell" | "offen";

export interface Lesson {
  id: string;
  title: string;
  kind: "Theorie" | "Flug" | "Simulator" | "Prüfung";
  status: LessonStatus;
  date?: string;
  instructorId?: string;
  minutes?: number;
  comment?: string;
}

export interface TrainingModule {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface Training {
  program: string;
  started: string;
  instructorId: string;
  modules: TrainingModule[];
}

export interface DocumentItem {
  id: string;
  title: string;
  category: "Handbücher" | "Checklisten" | "Preislisten" | "Verträge" | "Formulare" | "Rundschreiben";
  size: string;
  updated: string;
  aircraftId?: string;
  isNew?: boolean;
}

export interface DemoState {
  version: number;
  meId: string;
  aircraft: Aircraft[];
  people: Person[];
  reservations: Reservation[];
  flights: Flight[];
  defects: Defect[];
  transactions: Transaction[];
  events: CalendarEvent[];
  licenses: License[];
  training: Training;
  documents: DocumentItem[];
  notifications: { id: string; text: string; date: string; read: boolean; href?: string }[];
}
