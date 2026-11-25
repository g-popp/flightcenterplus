import type { FlightType, ReservationPurpose } from "./types";

export const ORG = {
  name: "Motorflugschule Egelsbach",
  short: "MFS",
  base: "EDFE",
  baseName: "Egelsbach",
  lat: 49.9608,
  lon: 8.6436,
  instructorRate: 72, // EUR pro Stunde (Demo-Wert)
};

/** Flugarten – häufige zuerst. Kürzel bleiben für Abrechnung/Export erhalten. */
export const FLIGHT_TYPES: { code: FlightType; label: string; hint: string; common?: boolean }[] = [
  { code: "S", label: "Schulflug", hint: "Ausbildung mit Fluglehrer oder Alleinflug", common: true },
  { code: "N", label: "Privatflug", hint: "Charter ohne Fluglehrer", common: true },
  { code: "C", label: "Checkflug", hint: "Überprüfung durch Fluglehrer", common: true },
  { code: "SOB", label: "Schulflug ohne FI-Berechnung", hint: "z. B. überwachter Alleinflug" },
  { code: "NTF", label: "Schulung Nachtflug", hint: "NVFR-Ausbildung" },
  { code: "Ü", label: "Auffrischungsschulung", hint: "Übungsflug mit Fluglehrer" },
  { code: "PP", label: "Praktische Prüfung", hint: "Prüfungsflug mit Prüfer" },
  { code: "P", label: "Passagierflug", hint: "Mitnahme von Passagieren" },
  { code: "SCH", label: "Schnupperflug", hint: "Erster Flug / Probestunde" },
];

export const flightTypeLabel = (c: FlightType) => FLIGHT_TYPES.find((t) => t.code === c)?.label ?? c;

export const PURPOSES: { value: ReservationPurpose; label: string; needsInstructor?: boolean }[] = [
  { value: "Schulung", label: "Schulung mit Fluglehrer", needsInstructor: true },
  { value: "Alleinflug", label: "Alleinflug (Solo)" },
  { value: "Simulator", label: "Simulator-Training", needsInstructor: true },
  { value: "Checkflug", label: "Checkflug", needsInstructor: true },
  { value: "Privatflug", label: "Privatflug / Charter" },
];

export const AIRFIELDS: Record<string, string> = {
  EDFE: "Egelsbach",
  EDFB: "Reichelsheim",
  EDFC: "Aschaffenburg",
  EDFU: "Mainbullau",
  EDFZ: "Mainz-Finthen",
  EDFM: "Mannheim",
  EDRY: "Speyer",
  EDFV: "Worms",
  EDGS: "Siegerland",
  EDFQ: "Allendorf/Eder",
  EDFH: "Frankfurt-Hahn",
  EDQT: "Haßfurt",
  EDFG: "Gelnhausen",
  EDGF: "Fulda-Jossa",
};

export const airfieldName = (icao: string) => AIRFIELDS[icao] ?? icao;

/** Mindestanforderungen PPL(A) nach FCL.210.A (vereinfacht). */
export const PPL_REQUIREMENTS = {
  totalMin: 45 * 60,
  dualMin: 25 * 60,
  soloMin: 10 * 60,
  soloXcMin: 5 * 60,
};
