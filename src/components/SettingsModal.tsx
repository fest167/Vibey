import { useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Lock,
  Plug,
  PlugZap,
  RefreshCw,
  Settings,
  Unlock,
  Unplug,
  Usb,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type {
  HardwareDeviceInfo,
  Language,
  SerialConnectionStatus,
  SerialPortOption,
} from '../types';
import {
  pingWirelessDevice,
  setWirelessSpeakerVolume,
  speakOnWirelessDevice,
} from '../utils/hardwareBridge';
import {
  connectSerialDevice,
  disconnectSerialDevice,
  fetchSerialPorts,
  pingSerialDevice,
  setSerialAutoConnect,
} from '../utils/serialBridge';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  serialStatus: SerialConnectionStatus | null;
  onSerialStatusChange: (status: SerialConnectionStatus) => void;
  wirelessDevice: HardwareDeviceInfo | null;
  wirelessConnected: boolean;
  onRefreshWireless: () => void;
}

const BAUD_OPTIONS = [115200, 230400, 460800, 921600, 57600, 9600];
const SETTINGS_UNLOCK_KEY = 'vibey_settings_unlocked';
const WS_URL_STORAGE_KEY = 'vibey_ws_server_url';

export function SettingsModal({
  open,
  onClose,
  language,
  onChangeLanguage,
  isMuted,
  onToggleMute,
  serialStatus,
  onSerialStatusChange,
  wirelessDevice,
  wirelessConnected,
  onRefreshWireless,
}: SettingsModalProps) {
  const isMl = language === 'ml';
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem(SETTINGS_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [ports, setPorts] = useState<SerialPortOption[]>([]);
  const [selectedPort, setSelectedPort] = useState<string>('');
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [loadingPorts, setLoadingPorts] = useState(false);
  const [busyAction, setBusyAction] = useState<'connect' | 'disconnect' | 'ping' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pingSuccess, setPingSuccess] = useState(false);
  const [connectionMode, setConnectionMode] = useState<'wireless' | 'usb'>('usb');
  const [wsServerUrl, setWsServerUrl] = useState<string>(() => {
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const defaultUrl = isLocalHost
      ? 'http://localhost:3001'
      : 'https://vibey-clbg.onrender.com';
    try {
      const saved = localStorage.getItem(WS_URL_STORAGE_KEY);
      if (
        !saved ||
        (isLocalHost && saved === 'https://vibey-clbg.onrender.com') ||
        (!isLocalHost && saved === 'http://localhost:3001')
      ) {
        return defaultUrl;
      }
      return saved;
    } catch {
      return defaultUrl;
    }
  });
  const [wsHealthResult, setWsHealthResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [checkingWs, setCheckingWs] = useState(false);
  const [speakerVolume, setSpeakerVolume] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('vibey_esp32_volume'));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 100) return Math.round(saved);
    } catch {
      // Ignore storage error
    }
    return 100;
  });
  const [volumeStatus, setVolumeStatus] = useState<string | null>(null);
  const [testingSpeaker, setTestingSpeaker] = useState(false);

  const loadPorts = async () => {
    setLoadingPorts(true);
    try {
      const list = await fetchSerialPorts();
      setPorts(list);
      if (list.length > 0) {
        const preferred =
          (serialStatus?.port && list.find((p) => p.path === serialStatus.port)) ||
          list.find((p) => p.path === 'COM9') ||
          list.find((p) => p.isLikelyEsp32) ||
          list[0];
        if (preferred && (!selectedPort || !list.some((p) => p.path === selectedPort))) {
          setSelectedPort(preferred.path);
        }
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to scan COM ports.');
    } finally {
      setLoadingPorts(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setActionError(null);
    setPasswordError(null);
    setPingSuccess(false);
    if (!isUnlocked) return;
    if (serialStatus?.port) {
      setSelectedPort(serialStatus.port);
    }
    if (serialStatus?.connected && serialStatus?.baudRate) {
      setBaudRate(serialStatus.baudRate);
    }
    void loadPorts();
  }, [open, isUnlocked]);

  if (!open) return null;

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || verifyingPassword) return;
    setVerifyingPassword(true);
    setPasswordError(null);
    try {
      const res = await fetch('/api/settings/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPasswordError(
          isMl ? 'പാസ്‌വേഡ് തെറ്റാണ്. വീണ്ടും ശ്രമിക്കൂ.' : data.error || 'Incorrect password.'
        );
        return;
      }
      try {
        sessionStorage.setItem(SETTINGS_UNLOCK_KEY, '1');
      } catch {
        // Ignore storage restrictions
      }
      setPasswordInput('');
      setIsUnlocked(true);
    } catch {
      setPasswordError(isMl ? 'പരിശോധിക്കാൻ കഴിഞ്ഞില്ല.' : 'Could not verify password.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleLockSettings = () => {
    try {
      sessionStorage.removeItem(SETTINGS_UNLOCK_KEY);
    } catch {
      // Ignore
    }
    setPasswordInput('');
    setPasswordError(null);
    setIsUnlocked(false);
  };

  const isConnected = Boolean(serialStatus?.connected);
  const displayError = actionError || serialStatus?.lastError || null;

  const handleConnect = async () => {
    setBusyAction('connect');
    setActionError(null);
    setPingSuccess(false);
    try {
      const next = await connectSerialDevice({
        port: selectedPort || undefined,
        baudRate,
        autoConnect: serialStatus?.autoConnect ?? true,
      });
      onSerialStatusChange(next);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnect = async () => {
    setBusyAction('disconnect');
    setActionError(null);
    setPingSuccess(false);
    try {
      const next = await disconnectSerialDevice();
      onSerialStatusChange(next);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Disconnect failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePing = async () => {
    setBusyAction('ping');
    setActionError(null);
    setPingSuccess(false);
    try {
      const next = await pingSerialDevice();
      onSerialStatusChange(next);
      setPingSuccess(true);
      setTimeout(() => setPingSuccess(false), 2500);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Ping failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleAutoConnect = async () => {
    try {
      const next = await setSerialAutoConnect(!serialStatus?.autoConnect, selectedPort || undefined);
      onSerialStatusChange(next);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update auto-connect.');
    }
  };

  const handleCheckWsServer = async () => {
    const trimmed = wsServerUrl.trim().replace(/\/+$/, '');
    if (!trimmed) return;
    try {
      localStorage.setItem(WS_URL_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage error
    }
    const httpUrl = trimmed
      .replace(/^wss:\/\//i, 'https://')
      .replace(/^ws:\/\//i, 'http://')
      .replace(/\/ws\/audio$/i, '');

    setCheckingWs(true);
    setWsHealthResult(null);
    try {
      const res = await fetch(`${httpUrl}/health`);
      if (!res.ok) {
        setWsHealthResult({ ok: false, message: `Server returned HTTP ${res.status}` });
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        clients?: number;
        tokenConfigured?: boolean;
        volume?: number;
      };
      if (typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 100) {
        const synced = Math.round(data.volume);
        setSpeakerVolume(synced);
        try {
          localStorage.setItem('vibey_esp32_volume', String(synced));
        } catch {
          // Ignore storage error
        }
      }
      setWsHealthResult({
        ok: Boolean(data.ok),
        message: data.ok
          ? `Online · ${data.clients ?? 0} ESP32 client(s) connected · Token ${
              data.tokenConfigured ? 'configured' : 'missing'
            }${typeof data.volume === 'number' ? ` · Vol ${Math.round(data.volume)}%` : ''}`
          : 'Unexpected health response',
      });
    } catch {
      setWsHealthResult({
        ok: false,
        message: 'Could not reach WebSocket server /health endpoint.',
      });
    } finally {
      setCheckingWs(false);
    }
  };

  const applySpeakerVolume = async (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    setSpeakerVolume(clamped);
    try {
      localStorage.setItem('vibey_esp32_volume', String(clamped));
    } catch {
      // Ignore storage error
    }
    setVolumeStatus('Syncing...');
    try {
      const res = await setWirelessSpeakerVolume(clamped);
      setVolumeStatus(
        res.notified && res.notified > 0
          ? `Live on ESP32 (${res.volume}%)`
          : `Saved on server (${res.volume}%)`
      );
      setTimeout(() => setVolumeStatus(null), 2500);
    } catch (err) {
      setVolumeStatus(err instanceof Error ? err.message : 'Volume sync failed');
    }
  };

  const handleTestEsp32Speaker = async () => {
    setTestingSpeaker(true);
    setActionError(null);
    try {
      await speakOnWirelessDevice(
        language === 'ml'
          ? 'അസ്സലാമു അലൈക്കും! വൈബി സ്പീക്കർ ഇപ്പോൾ വ്യക്തമായി കേൾക്കാം.'
          : 'Assalamu alaikum! Vibey speaker volume test is loud and clear.',
        language
      );
      setVolumeStatus('Test audio sent to ESP32!');
      setTimeout(() => setVolumeStatus(null), 3000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Speaker test failed.');
    } finally {
      setTestingSpeaker(false);
    }
  };

  const handleWirelessFlash = async () => {
    setPingSuccess(false);
    try {
      await pingWirelessDevice();
      setPingSuccess(true);
      setTimeout(() => setPingSuccess(false), 2500);
    } catch {
      setActionError('Failed to send wireless flash signal.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#2d1a0d]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? 'ക്രമീകരണങ്ങൾ' : 'Vibey Settings'}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-3xl bg-[#fffaf3] border border-[#ebd2bc] shadow-[0_24px_60px_rgba(75,46,27,0.22)] overflow-hidden text-[#4b2e1b]">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[#edd9c5] bg-white/75 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-300/70 flex items-center justify-center text-amber-800">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                {isMl ? 'വൈബി ക്രമീകരണങ്ങൾ' : 'Vibey Settings & Physical Device'}
              </h2>
              <p className="text-xs text-[#7c553b]">
                {isMl
                  ? 'നിങ്ങളുടെ ESP32 ഉപകരണവും ആപ്പും നിയന്ത്രിക്കുക'
                  : 'Connect your DOIT ESP32 DEVKIT V1 & configure preferences'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isUnlocked && (
              <button
                type="button"
                onClick={handleLockSettings}
                title={isMl ? 'സെറ്റിംഗ്സ് ലോക്ക് ചെയ്യുക' : 'Lock settings'}
                className="px-3 py-1.5 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-xs font-extrabold text-[#6e452b] flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isMl ? 'ലോക്ക്' : 'Lock'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="w-9 h-9 rounded-full bg-white hover:bg-[#f6e8d9] border border-[#e6ccb3] flex items-center justify-center text-[#6e452b] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        {!isUnlocked ? (
          <form onSubmit={handleUnlockSubmit} className="p-6 sm:p-8 space-y-4">
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300/80 flex items-center justify-center text-amber-800">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold">
                {isMl ? 'ക്രമീകരണങ്ങൾ ലോക്ക് ചെയ്തിരിക്കുന്നു' : 'Settings Locked'}
              </h3>
              <p className="text-xs text-[#7c553b] max-w-sm">
                {isMl
                  ? 'തുടരാൻ വൈബി സെറ്റിംഗ്സ് പാസ്‌വേഡ് നൽകുക.'
                  : 'Enter the Vibey settings password to access device connections and preferences.'}
              </p>
            </div>

            <div className="max-w-sm mx-auto space-y-3">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={isMl ? 'പാസ്‌വേഡ് നൽകുക' : 'Enter settings password'}
                  autoFocus
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white border border-[#e2c6ab] text-sm font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b6246] hover:text-[#4b2e1b] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {passwordError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800 text-center">
                  {passwordError}
                </div>
              )}

              <button
                type="submit"
                disabled={!passwordInput.trim() || verifyingPassword}
                className="w-full py-2.5 rounded-full bg-amber-400 hover:bg-amber-500 text-[#4b2e1b] text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {verifyingPassword
                    ? isMl
                      ? 'പരിശോധിക്കുന്നു...'
                      : 'Verifying...'
                    : isMl
                      ? 'അൺലോക്ക് ചെയ്യുക'
                      : 'Unlock Settings'}
                </span>
              </button>
            </div>
          </form>
        ) : (
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Physical Model Status Card */}
          <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 shadow-xs space-y-4">
            {/* Mode Switcher: Wireless vs USB */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#f3e3d3]">
              <div className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]">
                <button
                  type="button"
                  onClick={() => setConnectionMode('wireless')}
                  className={`px-3.5 py-1.5 text-xs font-extrabold rounded-full flex items-center gap-1.5 transition-all cursor-pointer ${
                    connectionMode === 'wireless'
                      ? 'bg-white text-[#4b2e1b] shadow-xs'
                      : 'text-[#7c553b] hover:text-[#4b2e1b]'
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5" />
                  <span>{isMl ? 'വയർലെസ് (Wi-Fi)' : 'Wireless (Wi-Fi / WS)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConnectionMode('usb')}
                  className={`px-3.5 py-1.5 text-xs font-extrabold rounded-full flex items-center gap-1.5 transition-all cursor-pointer ${
                    connectionMode === 'usb'
                      ? 'bg-white text-[#4b2e1b] shadow-xs'
                      : 'text-[#7c553b] hover:text-[#4b2e1b]'
                  }`}
                >
                  <Usb className="w-3.5 h-3.5" />
                  <span>{isMl ? 'USB കേബിൾ' : 'USB Cable (COM)'}</span>
                </button>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                  wirelessConnected || isConnected
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    wirelessConnected || isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {wirelessConnected
                  ? `Wireless Online (${wirelessDevice?.deviceId || 'ESP32'})`
                  : isConnected
                    ? `USB Connected (${serialStatus?.port})`
                    : isMl
                      ? 'കണക്റ്റഡ് അല്ല'
                      : 'Not Connected'}
              </span>
            </div>

            {connectionMode === 'wireless' ? (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        wirelessConnected
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {wirelessConnected ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="text-sm font-extrabold">
                        {isMl ? 'വയർലെസ് Vibey റോബോട്ട്' : 'Wireless Vibey Robot (Wi-Fi / WebSocket)'}
                      </div>
                      <p className="text-xs text-[#7c553b]">
                        {wirelessConnected
                          ? `${wirelessDevice?.deviceId || 'vibey-robo-01'}${
                              wirelessDevice?.firmware ? ` · FW v${wirelessDevice.firmware}` : ''
                            } · Active`
                          : 'Power on your ESP32 on the same Wi-Fi or point it to your live server URL'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshWireless}
                    className="px-3 py-1.5 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-xs font-bold text-[#613f29] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isMl ? 'പുതുക്കുക' : 'Refresh'}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wide text-[#8b6246] mb-1">
                    WebSocket Audio Server URL (Render / Railway / Local)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={wsServerUrl}
                      onChange={(e) => setWsServerUrl(e.target.value)}
                      placeholder="https://vibey-ws-audio.onrender.com or http://localhost:3001"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#fffaf3] border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <button
                      type="button"
                      onClick={handleCheckWsServer}
                      disabled={checkingWs}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-[#4b2e1b] text-xs font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      {checkingWs ? 'Checking...' : 'Check Wireless Server'}
                    </button>
                  </div>
                </div>

                {wsHealthResult && (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                      wsHealthResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {wsHealthResult.message}
                  </div>
                )}

                <div className="rounded-xl bg-[#fffaf3] border border-[#e6ccb3] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-extrabold uppercase tracking-wide text-[#8b6246] flex items-center gap-1.5">
                      {speakerVolume === 0 ? (
                        <VolumeX className="w-3.5 h-3.5 text-rose-600" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                      )}
                      <span>{isMl ? 'ESP32 സ്പീക്കർ ശബ്ദം' : 'ESP32 Speaker Volume'}</span>
                    </label>
                    <span className="text-xs font-extrabold text-[#4b2e1b] tabular-nums">
                      {speakerVolume}%{speakerVolume === 100 ? ' (MAX)' : speakerVolume === 0 ? ' (Muted)' : ''}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={speakerVolume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSpeakerVolume(val);
                    }}
                    onMouseUp={(e) => void applySpeakerVolume(Number((e.target as HTMLInputElement).value))}
                    onTouchEnd={(e) => void applySpeakerVolume(Number((e.target as HTMLInputElement).value))}
                    onKeyUp={(e) => void applySpeakerVolume(Number((e.target as HTMLInputElement).value))}
                    className="w-full accent-amber-500 cursor-pointer"
                    aria-label="ESP32 Speaker Volume"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {[0, 50, 75, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => void applySpeakerVolume(preset)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer ${
                            speakerVolume === preset
                              ? 'bg-amber-400 border-amber-500 text-[#4b2e1b]'
                              : 'bg-white border-[#e2c6ab] text-[#6e4a31] hover:bg-[#faf1e6]'
                          }`}
                        >
                          {preset === 0 ? 'Mute' : preset === 100 ? '100% Max' : `${preset}%`}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleTestEsp32Speaker()}
                      disabled={testingSpeaker}
                      className="px-3 py-1 rounded-full bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-[11px] font-extrabold text-emerald-800 cursor-pointer disabled:opacity-50"
                    >
                      {testingSpeaker ? 'Sending...' : 'Test Loud Voice'}
                    </button>
                  </div>
                  {volumeStatus && (
                    <p className="text-[11px] font-semibold text-emerald-700">{volumeStatus}</p>
                  )}
                  <p className="text-[11px] text-[#8b6246]">
                    Hardware MAX gain tip: Connect MAX98357A <code className="font-mono font-bold">GAIN</code> to{' '}
                    <code className="font-mono font-bold">GND</code> for <strong>12 dB</strong> (or through a{' '}
                    <strong>100 kΩ resistor</strong> to <code className="font-mono font-bold">GND</code> for{' '}
                    <strong>15 dB MAX</strong>). Floating is only 9 dB.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleWirelessFlash}
                    className="px-3.5 py-2 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-xs font-extrabold text-[#5c3a24] flex items-center gap-1.5 cursor-pointer"
                  >
                    {pingSuccess ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Signal Sent!</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5 text-amber-600" />
                        <span>Ping / Flash Wireless LED</span>
                      </>
                    )}
                  </button>
                  <span className="text-[11px] text-[#8b6246]">
                    Website Bridge: <code className="font-mono font-bold">{typeof window !== 'undefined' ? window.location.origin : ''}</code>
                  </span>
                </div>
              </div>
            ) : (
            <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    isConnected
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {isConnected ? <PlugZap className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                </div>
                <div>
                  <div className="text-sm font-extrabold flex items-center gap-2">
                    <span>{isMl ? 'ഫിസിക്കൽ മോഡൽ (ESP32)' : 'USB Serial Device'}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        isConnected
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-400'
                        }`}
                      />
                      {isConnected
                        ? isMl
                          ? 'കണക്റ്റഡ്'
                          : 'Connected'
                        : isMl
                          ? 'കണക്റ്റഡ് അല്ല'
                          : 'Not Connected'}
                    </span>
                  </div>
                  <p className="text-xs text-[#7c553b] mt-0.5">
                    {isConnected
                      ? `${serialStatus?.port} · ${serialStatus?.baudRate ?? 115200} baud${
                          serialStatus?.device?.firmware
                            ? ` · FW v${serialStatus.device.firmware}`
                            : ''
                        }`
                      : isMl
                        ? 'USB കേബിൾ വഴി DOIT ESP32 DEVKIT V1 ബന്ധിപ്പിക്കുക'
                        : 'Select your USB port (COM9 / COM5) and click Connect'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadPorts}
                disabled={loadingPorts}
                className="px-3 py-1.5 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-xs font-bold text-[#613f29] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingPorts ? 'animate-spin' : ''}`} />
                <span>{isMl ? 'പോർട്ടുകൾ തിരയുക' : 'Refresh Ports'}</span>
              </button>
            </div>

            {/* Port & Baud Rate Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-extrabold uppercase tracking-wide text-[#8b6246] mb-1">
                  {isMl ? 'സീരിയൽ പോർട്ട് (COM Port)' : 'USB Serial Port'}
                </label>
                <select
                  value={selectedPort}
                  onChange={(e) => setSelectedPort(e.target.value)}
                  disabled={isConnected}
                  className="w-full px-3 py-2 rounded-xl bg-[#fffaf3] border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:opacity-60"
                >
                  {ports.length === 0 ? (
                    <option value="">No USB serial ports detected</option>
                  ) : (
                    ports.map((p) => (
                      <option key={p.path} value={p.path}>
                        {p.path}
                        {p.chipLabel ? ` — ${p.chipLabel}` : ''}
                        {p.friendlyName && !p.chipLabel ? ` — ${p.friendlyName}` : ''}
                        {p.isLikelyEsp32 ? ' ★' : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wide text-[#8b6246] mb-1">
                  Baud Rate
                </label>
                <select
                  value={baudRate}
                  onChange={(e) => setBaudRate(Number(e.target.value))}
                  disabled={isConnected}
                  className="w-full px-3 py-2 rounded-xl bg-[#fffaf3] border border-[#e2c6ab] text-xs font-bold text-[#4b2e1b] focus:outline-none focus:ring-2 focus:ring-amber-400 disabled:opacity-60"
                >
                  {BAUD_OPTIONS.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate} {rate === 115200 ? '(Default)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Connect / Disconnect / Test Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {!isConnected ? (
                  <button
                    type="button"
                    onClick={handleConnect}
                    disabled={busyAction === 'connect' || ports.length === 0}
                    className="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-500 text-[#4b2e1b] text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plug className="w-3.5 h-3.5" />
                    <span>
                      {busyAction === 'connect'
                        ? isMl
                          ? 'ബന്ധിപ്പിക്കുന്നു...'
                          : 'Connecting...'
                        : isMl
                          ? 'ഉപകരണം ബന്ധിപ്പിക്കുക'
                          : 'Connect Device'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={busyAction === 'disconnect'}
                    className="px-4 py-2 rounded-full bg-rose-100 hover:bg-rose-200 border border-rose-300 text-rose-800 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Unplug className="w-3.5 h-3.5" />
                    <span>{isMl ? 'വിച്ഛേദിക്കുക' : 'Disconnect'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handlePing}
                  disabled={!isConnected || busyAction === 'ping'}
                  className="px-3.5 py-2 rounded-full bg-[#faf1e6] hover:bg-[#f2e2d0] border border-[#e6ccb3] text-xs font-extrabold text-[#5c3a24] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                >
                  {pingSuccess ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">LED Flashed!</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                      <span>{isMl ? 'ടെസ്റ്റ് (Ping)' : 'Test / Flash LED'}</span>
                    </>
                  )}
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#613f29] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(serialStatus?.autoConnect)}
                  onChange={handleToggleAutoConnect}
                  className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
                />
                <span>{isMl ? 'ഓട്ടോ-കണക്റ്റ്' : 'Auto-connect'}</span>
              </label>
            </div>

            {displayError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">
                {displayError}
              </div>
            )}

            {/* Recent Serial Logs */}
            {serialStatus?.recentLogs && serialStatus.recentLogs.length > 0 && (
              <div className="rounded-xl bg-[#2d1e14] text-[#f7e7d4] p-2.5 text-[11px] font-mono max-h-28 overflow-y-auto space-y-0.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-amber-300/80 mb-1">
                  <Activity className="w-3 h-3" />
                  <span>Serial Monitor Log</span>
                </div>
                {serialStatus.recentLogs.slice(-8).map((entry, idx) => (
                  <div key={`${entry.timestamp}-${idx}`} className="truncate">
                    <span
                      className={
                        entry.direction === 'error'
                          ? 'text-rose-300'
                          : entry.direction === 'in'
                            ? 'text-emerald-300'
                            : entry.direction === 'out'
                              ? 'text-amber-300'
                              : 'text-sky-300'
                      }
                    >
                      [{entry.direction.toUpperCase()}]
                    </span>{' '}
                    {entry.message}
                  </div>
                ))}
              </div>
            )}
            </div>
            )}
          </section>

          {/* Arduino IDE Settings Reference */}
          <section className="rounded-2xl bg-[#faf1e6]/80 border border-[#ebd4be] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#5c3a24]">
              <Cpu className="w-4 h-4 text-amber-700" />
              <span>Arduino IDE Upload Settings (DOIT ESP32 DEVKIT V1)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-white/80 border border-[#ead3bd] px-2.5 py-1.5">
                <span className="block text-[10px] font-bold text-[#8b6246]">Board</span>
                <span className="font-extrabold">DOIT ESP32 DEVKIT V1</span>
              </div>
              <div className="rounded-xl bg-white/80 border border-[#ead3bd] px-2.5 py-1.5">
                <span className="block text-[10px] font-bold text-[#8b6246]">Port</span>
                <span className="font-extrabold">COM9 (or COM5)</span>
              </div>
              <div className="rounded-xl bg-white/80 border border-[#ead3bd] px-2.5 py-1.5">
                <span className="block text-[10px] font-bold text-[#8b6246]">Upload Speed</span>
                <span className="font-extrabold">115200</span>
              </div>
              <div className="rounded-xl bg-white/80 border border-[#ead3bd] px-2.5 py-1.5">
                <span className="block text-[10px] font-bold text-[#8b6246]">Flash Frequency</span>
                <span className="font-extrabold">80MHz</span>
              </div>
              <div className="rounded-xl bg-white/80 border border-[#ead3bd] px-2.5 py-1.5">
                <span className="block text-[10px] font-bold text-[#8b6246]">Flash Mode</span>
                <span className="font-extrabold">QIO</span>
              </div>
              <div className="rounded-xl bg-white/80 border border-[#ead3bd] px-2.5 py-1.5">
                <span className="block text-[10px] font-bold text-[#8b6246]">Firmware Sketch</span>
                <span className="font-extrabold truncate block">vibey_esp32_devkit_v1.ino</span>
              </div>
            </div>
          </section>

          {/* General App Preferences */}
          <section className="rounded-2xl bg-white border border-[#ebd4be] p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#8b6246]">
              {isMl ? 'ആപ്പ് മുൻഗണനകൾ' : 'App Preferences'}
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  className={`px-3.5 py-1 text-xs font-extrabold rounded-full cursor-pointer ${
                    language === 'en' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('ml')}
                  className={`px-3.5 py-1 text-xs font-extrabold rounded-full cursor-pointer ${
                    language === 'ml' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
                  }`}
                >
                  മലയാളം
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleMute}
                className="px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 bg-[#fffaf3] border border-[#e6ccb3] text-[#6e452b] cursor-pointer"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-600" />
                    <span>{isMl ? 'ശബ്ദം ഓഫ്' : 'Muted'}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    <span>{isMl ? 'ശബ്ദം ഓൺ' : 'Voice On'}</span>
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
        )}
      </div>
    </div>
  );
}
