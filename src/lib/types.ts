export type AircraftStatus = "verfuegbar" | "wartung" | "grounded";
export type AircraftClass = "SEP" | "MEP" | "SIM";

export interface Aircraft {
  id: string; // Kennzeichen, z. B. D-ERPE
  type: string;
  short: string;
  class: AircraftClass;
  group: "Schulung" | "Charter" | "Simulator";
  restriction?: string; // z. B. „nicht für PPL-Schulung“
  seats: number;
  pricePerHour: number; // nass, in EUR (Demo-Werte)
  status: AircraftStatus;
  statusNote?: string;
  hobbs: number; // Zählerstand in Stunden
  nextService?: { name: string; dueAt: number; interval: number };
  arcUntil?: string;
  base: string;
  equipment: string[];
  color: string;
  year?: number;
  fuel?: string;
  cruiseKt?: number;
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
  reportedBy: string;
  date: string;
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
  hue: number;
}

export type ReservationPurpose = "Schulung" | "Alleinflug" | "Privatflug" | "Checkflug" | "Simulator" | "Wartung";

export interface Reservation {
  id: string;
  aircraftId: string;
  pilotId: string;
  instructorId?: string;
  start: string; // yyyy-mm-ddTHH:mm (Ortszeit)
  end: string;
  purpose: ReservationPurpose;
  kind: "Reservierung" | "Anfrage";
  plannedMinutes?: number;
  freeSeats?: number;
  note?: string;
}

/** Flugarten wie in der Altanwendung, aber mit Klartext. */
export type FlightType = "S" | "SOB" | "NTF" | "N" | "C" | "SCH" | "PP" | "Ü" | "P";

export type FlightRole = "Dual" | "Solo" | "PIC";

export interface Flight {
  id: string;
  date: string; // yyyy-mm-dd
  aircraftId: string;
  pilotId: string;
  instructorId?: string;
  from: string;
  to: string;
  offBlock: string; // HH:mm Ortszeit
  takeoff: string;
  landing: string;
  onBlock: string;
  minutes: number; // Flugzeit
  blockMinutes: number;
  landings: number;
  type: FlightType;
  role: FlightRole;
  distanceKm?: number;
  hobbsStart: number;
  hobbsEnd: number;
  cost: number;
  note?: string;
}

export type TransactionKind = "flug" | "gebuehr" | "lastschrift" | "ueberweisung" | "gutschein" | "landung";

export interface Transaction {
  id: string;
  date: string;
  account: "Personenkonto" | "Akontozahlung";
  text: string;
  detail?: string;
  invoiceNo?: string;
  amount: number; // negativ = Belastung
  kind: TransactionKind;
}

export interface Invoice {
  id: string;
  no: string;
  date: string;
  title: "Flugabrechnung" | "Gebührenabrechnung" | "Rechnung | Gutschein";
  amount: number;
  directDebit: boolean;
  status: "bezahlt" | "offen";
  lines: { text: string; amount: number }[];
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
  issued?: string;
  expires: string | null;
  kind: "lizenz" | "berechtigung" | "medical" | "zuep" | "freigabe" | "funk" | "sprache";
}

export type LessonStatus = "erledigt" | "aktuell" | "offen";

export interface Lesson {
  id: string;
  code: string; // z. B. „Ü 13“
  title: string;
  status: LessonStatus;
  date?: string;
  instructorId?: string;
  flights?: number;
  comment?: string;
}

export interface TrainingModule {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface TheorySubject {
  id: string;
  name: string;
  progress: number; // 0..1
  passed?: string; // Datum der bestandenen Prüfung
}

export interface Training {
  program: string;
  started: string;
  instructorId: string;
  modules: TrainingModule[];
  theory: TheorySubject[];
  theoryExam?: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  folder: "Pilot's Info" | "Ausbildungsunterlagen" | "Checklisten" | "Handbücher" | "Preislisten";
  size: string;
  updated: string;
  aircraftId?: string;
  isNew?: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  text: string;
  date: string;
  author: string;
}

export interface DemoState {
  version: number;
  meId: string;
  releasedAircraft: string[]; // Flugfreigaben des Schülers (allein buchbar)
  aircraft: Aircraft[];
  people: Person[];
  reservations: Reservation[];
  flights: Flight[];
  defects: Defect[];
  transactions: Transaction[];
  invoices: Invoice[];
  events: CalendarEvent[];
  licenses: License[];
  training: Training;
  documents: DocumentItem[];
  news: NewsItem[];
  notifications: { id: string; text: string; date: string; read: boolean; href?: string }[];
}
