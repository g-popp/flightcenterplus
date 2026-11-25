// Sonnenauf-/-untergang und bürgerliche Dämmerung (NOAA-Näherung, genau auf ~1–2 min).

const rad = Math.PI / 180;

function dayOfYear(d: Date) {
  const start = Date.UTC(d.getFullYear(), 0, 0);
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86_400_000);
}

/** Liefert UTC-Minuten nach Mitternacht für das Ereignis bei gegebener Sonnenhöhe (Grad). */
function eventUtcMinutes(date: Date, lat: number, lon: number, altitude: number, rising: boolean) {
  const n = dayOfYear(date);
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const cosH =
    (Math.sin(altitude * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  const h = Math.acos(Math.max(-1, Math.min(1, cosH))) / rad;
  return 720 - 4 * (lon + (rising ? h : -h)) - eqTime;
}

function toLocalDate(date: Date, utcMinutes: number) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0));
  d.setUTCMinutes(Math.round(utcMinutes));
  return d;
}

export function sunTimes(date: Date, lat: number, lon: number) {
  return {
    dawn: toLocalDate(date, eventUtcMinutes(date, lat, lon, -6, true)),
    sunrise: toLocalDate(date, eventUtcMinutes(date, lat, lon, -0.833, true)),
    sunset: toLocalDate(date, eventUtcMinutes(date, lat, lon, -0.833, false)),
    dusk: toLocalDate(date, eventUtcMinutes(date, lat, lon, -6, false)),
  };
}

export function formatUtc(d: Date) {
  return `${d.getUTCHours().toString().padStart(2, "0")}:${d.getUTCMinutes().toString().padStart(2, "0")}`;
}
