import { useEffect, useState } from 'react';
import { Compass, Clock, LocateFixed, MapPin } from 'lucide-react';
import type { Language } from '../types';
import type { DailyPrayerSchedule, QiblaInfo } from '../utils/islamicTime';

interface PrayerQiblaWidgetProps {
  language: Language;
  schedule: DailyPrayerSchedule | null;
  qibla: QiblaInfo | null;
  locationLabel: string;
  locating: boolean;
  locationError: string | null;
  onRequestLocation: () => void;
  compact?: boolean;
}

export function PrayerQiblaWidget({
  language,
  schedule,
  qibla,
  locationLabel,
  locating,
  locationError,
  onRequestLocation,
}: PrayerQiblaWidgetProps) {
  const [tab, setTab] = useState<'prayers' | 'qibla'>('prayers');
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);

  useEffect(() => {
    if (tab !== 'qibla' || typeof window === 'undefined') return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setDeviceHeading(webkitHeading);
      } else if (typeof event.alpha === 'number' && event.absolute) {
        setDeviceHeading((360 - event.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [tab]);

  const isMl = language === 'ml';
  const nextLabel = schedule?.nextPrayer
    ? isMl
      ? schedule.nextPrayer.labelMl
      : schedule.nextPrayer.labelEn
    : '';

  const formatCountdown = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0) {
      return isMl ? `${h} മ. ${m} മി.` : `${h}h ${m}m`;
    }
    return isMl ? `${m} മിനിറ്റ്` : `${m}m`;
  };

  const needleRotation = qibla
    ? deviceHeading !== null
      ? (qibla.bearingDegrees - deviceHeading + 360) % 360
      : qibla.bearingDegrees
    : 0;

  return (
    <section className="rounded-3xl bg-white/85 backdrop-blur-md border border-[#efd7c0] p-4 shadow-[0_8px_24px_rgba(92,58,36,0.06)]">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="text-xs font-extrabold text-[#5c3a24] truncate">
            {locationLabel || (isMl ? 'പ്രാർത്ഥനാ സമയവും ഖിബ്‌ലയും' : 'Prayer Times & Qibla')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-xl bg-[#f4e2d0]">
            <button
              type="button"
              onClick={() => setTab('prayers')}
              className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                tab === 'prayers' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>{isMl ? 'നമസ്കാരം' : 'Prayers'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('qibla')}
              className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                tab === 'qibla' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              <Compass className="w-3 h-3" />
              <span>{isMl ? 'ഖിബ്‌ല' : 'Qibla'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onRequestLocation}
            disabled={locating}
            aria-label={isMl ? 'ലൊക്കേഷൻ പുതുക്കുക' : 'Use current location'}
            title={isMl ? 'ലൊക്കേഷൻ പുതുക്കുക' : 'Use current location'}
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full bg-amber-50 hover:bg-amber-100 text-[#8b4f18] transition-colors cursor-pointer disabled:opacity-50"
          >
            <LocateFixed className={`w-3.5 h-3.5 ${locating ? 'animate-pulse' : ''}`} />
          </button>
        </div>
      </div>

      {/* Location prompt or error */}
      {!schedule ? (
        <div className="py-3 text-center space-y-2.5">
          <p className="text-xs font-semibold text-[#7a5035] leading-relaxed">
            {locationError ||
              (isMl
                ? 'നിങ്ങളുടെ സ്ഥലത്തെ കൃത്യമായ നമസ്കാര സമയവും ഖിബ്‌ല ദിശയും കാണാൻ ലൊക്കേഷൻ നൽകൂ.'
                : 'Share your location to calculate today’s prayer times and Qibla direction.')}
          </p>
          <button
            type="button"
            onClick={onRequestLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#fde047] to-[#facc15] text-[#4b2e1b] text-xs font-extrabold shadow-xs hover:brightness-105 transition-all cursor-pointer disabled:opacity-50"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>
              {locating
                ? isMl
                  ? 'കണ്ടെത്തുന്നു...'
                  : 'Finding location...'
                : isMl
                  ? 'ലൊക്കേഷൻ നൽകുക'
                  : 'Enable Location'}
            </span>
          </button>
        </div>
      ) : tab === 'prayers' ? (
        <div className="space-y-2.5">
          {/* Next prayer summary */}
          {schedule.nextPrayer && (
            <div className="flex items-center justify-between text-xs font-bold text-[#7c5233] px-1">
              <span>
                {isMl ? `അടുത്തത്: ${nextLabel}` : `Next: ${nextLabel}`} ·{' '}
                <span className="tabular-nums text-[#4b2e1b]">{schedule.nextPrayer.formatted}</span>
              </span>
              <span className="tabular-nums text-[#a6621b]">
                {isMl
                  ? `${formatCountdown(schedule.minutesToNext)} കൂടി`
                  : `in ${formatCountdown(schedule.minutesToNext)}`}
              </span>
            </div>
          )}

          {/* 5 Daily Prayers Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {schedule.prayers.map((prayer) => {
              const isNext = schedule.nextPrayer?.name === prayer.name;
              return (
                <div
                  key={prayer.name}
                  className={`rounded-2xl px-1.5 py-2 text-center border transition-colors ${
                    isNext
                      ? 'bg-amber-100/80 border-amber-300 text-[#4b2e1b]'
                      : 'bg-[#fff8f0] border-[#f0dcc9] text-[#6e452b]'
                  }`}
                >
                  <div className="text-[11px] font-extrabold truncate">
                    {isMl ? prayer.labelMl : prayer.labelEn}
                  </div>
                  <div className="text-[11px] font-bold tabular-nums mt-0.5 whitespace-nowrap">
                    {prayer.formatted}
                  </div>
                </div>
              );
            })}
          </div>
          {locationError && (
            <p className="text-[11px] font-semibold text-[#9a6b48] text-center">{locationError}</p>
          )}
        </div>
      ) : (
        /* Qibla Compass Tab */
        <div className="flex items-center justify-between gap-4 py-1 px-2">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            {/* Compass Ring */}
            <div className="absolute inset-0 rounded-full border-2 border-[#e8ccb2] bg-[#fff8ef] shadow-inner" />
            <span className="absolute top-1.5 text-[9px] font-extrabold text-[#9a6b48]">{isMl ? 'വ' : 'N'}</span>
            <span className="absolute bottom-1.5 text-[9px] font-bold text-[#b89578]">{isMl ? 'തെ' : 'S'}</span>
            <span className="absolute right-2 text-[9px] font-bold text-[#b89578]">{isMl ? 'കി' : 'E'}</span>
            <span className="absolute left-2 text-[9px] font-bold text-[#b89578]">{isMl ? 'പ' : 'W'}</span>

            {/* Rotating Qibla Pointer */}
            <div
              className="relative w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${needleRotation}deg)` }}
            >
              <div className="w-1 h-14 flex flex-col items-center justify-between">
                <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[14px] border-b-amber-500 drop-shadow-xs" />
                <div className="w-1.5 h-4 rounded-full bg-[#c9a98e]" />
              </div>
            </div>
            <div className="absolute w-3 h-3 rounded-full bg-[#5c3a24] border-2 border-white" />
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="text-xs font-bold text-[#855c42]">
              {isMl ? 'ഖിബ്‌ല ദിശ' : 'Qibla Direction'}
            </div>
            <div className="text-xl font-extrabold text-[#4b2e1b] tabular-nums">
              {qibla?.bearingDegrees ?? 0}°{' '}
              {isMl && qibla?.cardinal
                ? (
                    {
                      N: 'വടക്ക്',
                      NE: 'വടക്ക്-കിഴക്ക്',
                      E: 'കിഴക്ക്',
                      SE: 'തെക്ക്-കിഴക്ക്',
                      S: 'തെക്ക്',
                      SW: 'തെക്ക്-പടിഞ്ഞാറ്',
                      W: 'പടിഞ്ഞാറ്',
                      NW: 'വടക്ക്-പടിഞ്ഞാറ്',
                    } as Record<string, string>
                  )[qibla.cardinal] || qibla.cardinal
                : qibla?.cardinal}
            </div>
            <p className="text-[11px] font-semibold text-[#7a5035] leading-snug">
              {qibla
                ? isMl
                  ? `മക്കയിലേക്ക് ${qibla.distanceKm.toLocaleString()} കി.മീ`
                  : `${qibla.distanceKm.toLocaleString()} km to Makkah`
                : ''}
            </p>
            <p className="text-[10px] font-medium text-[#9a6b48]">
              {deviceHeading !== null
                ? isMl
                  ? 'ലൈവ് കോമ്പസ് സജീവം'
                  : 'Live compass active'
                : isMl
                  ? 'വടക്ക് അടിസ്ഥാനമാക്കിയ കോണം'
                  : 'Clockwise from true North'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
