import type { Language } from '../types';

export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface PrayerTimeEntry {
  name: PrayerName;
  labelEn: string;
  labelMl: string;
  date: Date;
  formatted: string;
}

export interface DailyPrayerSchedule {
  prayers: PrayerTimeEntry[];
  nextPrayer: PrayerTimeEntry | null;
  minutesToNext: number;
  approachingPrayer: PrayerTimeEntry | null; // Within 20 minutes
}

export interface QiblaInfo {
  bearingDegrees: number;
  cardinal: string;
  distanceKm: number;
}

const KAABA_LAT = 21.422487;
const KAABA_LON = 39.826206;

const deg2rad = (d: number) => (d * Math.PI) / 180;
const rad2deg = (r: number) => (r * 180) / Math.PI;
const fixAngle = (a: number) => ((a % 360) + 360) % 360;
const fixHour = (a: number) => ((a % 24) + 24) % 24;

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(deg2rad(g)) + 0.02 * Math.sin(deg2rad(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const ra = rad2deg(Math.atan2(Math.cos(deg2rad(e)) * Math.sin(deg2rad(L)), Math.cos(deg2rad(L)))) / 15;
  const decl = rad2deg(Math.asin(Math.sin(deg2rad(e)) * Math.sin(deg2rad(L))));
  const eqTime = q / 15 - fixHour(ra);
  return { decl, eqTime };
}

function hourAngleForElevation(lat: number, decl: number, elevationDeg: number): number {
  const term =
    (Math.sin(deg2rad(elevationDeg)) - Math.sin(deg2rad(lat)) * Math.sin(deg2rad(decl))) /
    (Math.cos(deg2rad(lat)) * Math.cos(deg2rad(decl)));
  const clamped = Math.max(-1, Math.min(1, term));
  return rad2deg(Math.acos(clamped)) / 15;
}

function hoursToDate(baseDate: Date, decimalHours: number): Date {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);
  const totalMinutes = Math.round(decimalHours * 60);
  d.setMinutes(totalMinutes);
  return d;
}

function formatTime(date: Date, lang: Language): string {
  if (lang === 'ml') {
    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const hour12 = hours % 12 || 12;
    const period =
      hours < 12
        ? 'രാവിലെ'
        : hours < 16
          ? 'ഉച്ചയ്ക്ക്'
          : hours < 19
            ? 'വൈകു.'
            : 'രാത്രി';
    return `${hour12}:${minutes} ${period}`;
  }
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function calculatePrayerSchedule(
  lat: number,
  lon: number,
  now: Date = new Date(),
  lang: Language = 'en'
): DailyPrayerSchedule {
  const tzOffsetHours = -now.getTimezoneOffset() / 60;
  const jd = julianDate(now.getFullYear(), now.getMonth() + 1, now.getDate()) - lon / 360;

  // Midday calculation
  const { decl, eqTime } = sunPosition(jd + 0.5);
  const transit = fixHour(12 + tzOffsetHours - lon / 15 - eqTime);

  // Muslim World League standard: Fajr 18 deg, Isha 17 deg, Maghrib 0.833 deg
  const fajrHour = transit - hourAngleForElevation(lat, decl, -18);
  const dhuhrHour = transit + 2 / 60;
  const asrShadowAngle = rad2deg(Math.atan(1 / (1 + Math.tan(deg2rad(Math.abs(lat - decl))))));
  const asrHour = transit + hourAngleForElevation(lat, decl, asrShadowAngle);
  const maghribHour = transit + hourAngleForElevation(lat, decl, -0.833);
  const ishaHour = transit + hourAngleForElevation(lat, decl, -17);

  const defs: Array<{ name: PrayerName; ml: string; hour: number }> = [
    { name: 'Fajr', ml: 'ഫജ്‌ർ', hour: fajrHour },
    { name: 'Dhuhr', ml: 'ളുഹർ', hour: dhuhrHour },
    { name: 'Asr', ml: 'അസർ', hour: asrHour },
    { name: 'Maghrib', ml: 'മഗ്‌രിബ്', hour: maghribHour },
    { name: 'Isha', ml: 'ഇശാ', hour: ishaHour },
  ];

  const prayers: PrayerTimeEntry[] = defs.map((item) => {
    const date = hoursToDate(now, item.hour);
    return {
      name: item.name,
      labelEn: item.name,
      labelMl: item.ml,
      date,
      formatted: formatTime(date, lang),
    };
  });

  let nextPrayer: PrayerTimeEntry | null = null;
  let minutesToNext = 0;

  for (const p of prayers) {
    const diffMin = Math.ceil((p.date.getTime() - now.getTime()) / 60000);
    if (diffMin >= 0) {
      nextPrayer = p;
      minutesToNext = diffMin;
      break;
    }
  }

  // If all today's prayers passed, next is tomorrow's Fajr
  if (!nextPrayer) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowFajr = hoursToDate(tomorrow, fajrHour);
    nextPrayer = {
      name: 'Fajr',
      labelEn: 'Fajr',
      labelMl: 'ഫജ്‌ർ',
      date: tomorrowFajr,
      formatted: formatTime(tomorrowFajr, lang),
    };
    minutesToNext = Math.ceil((tomorrowFajr.getTime() - now.getTime()) / 60000);
  }

  const approachingPrayer = minutesToNext >= 0 && minutesToNext <= 20 ? nextPrayer : null;

  return {
    prayers,
    nextPrayer,
    minutesToNext,
    approachingPrayer,
  };
}

export function calculateQibla(lat: number, lon: number): QiblaInfo {
  const phi1 = deg2rad(lat);
  const phi2 = deg2rad(KAABA_LAT);
  const dLambda = deg2rad(KAABA_LON - lon);

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const bearingDegrees = Math.round(fixAngle(rad2deg(Math.atan2(y, x))));

  const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const cardinal = cardinals[Math.round(bearingDegrees / 45) % 8];

  // Haversine distance to Kaaba
  const dPhi = phi2 - phi1;
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) * Math.sin(dLambda / 2);
  const distanceKm = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

  return {
    bearingDegrees,
    cardinal,
    distanceKm,
  };
}
