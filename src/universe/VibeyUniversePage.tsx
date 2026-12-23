import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Award,
  Calendar,
  Compass,
  Gamepad2,
  Globe2,
  Home,
  Lock,
  MessageCircleHeart,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language, UserGameProgress, VibeyMood, WorldId } from '../types';
import { computeTodayKey } from '../components/ValueCheckPage';
import { VibeyMaster3D } from './VibeyMaster3D';
import { UniverseWorldScene, type GraphicsQuality, type UniverseInputState } from './UniverseWorldScene';
import { UniverseMissionModal } from './UniverseMissionModal';
import { UniverseAiCompanion } from './UniverseAiCompanion';
import {
  computeLevelFromXp,
  getTodaysUniverseChallenge,
  UNIVERSE_BADGES,
  UNIVERSE_WORLDS,
  WORLD_MISSIONS,
  WORLD_ORDER,
  type WorldMission,
  type WorldPortal,
} from './universeData';

interface VibeyUniversePageProps {
  language: Language;
  userName: string;
  isMuted: boolean;
  gameProgress: UserGameProgress;
  onUpdateProgress: (next: UserGameProgress) => void;
  onToggleMute: () => void;
  onSpeakText: (text: string, lang: Language, mood?: VibeyMood, happy?: boolean) => void;
  onExitUniverse: () => void;
}

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function VibeyUniversePage({
  language,
  userName,
  isMuted,
  gameProgress,
  onUpdateProgress,
  onToggleMute,
  onSpeakText,
  onExitUniverse,
}: VibeyUniversePageProps) {
  const isMl = language === 'ml';
  const todayKey = computeTodayKey();
  const webglSupported = useMemo(() => detectWebGL(), []);

  const [screen, setScreen] = useState<'loading' | 'hub' | 'playing'>('loading');
  const [activeWorldId, setActiveWorldId] = useState<WorldId>('digital');
  const [quality, setQuality] = useState<GraphicsQuality>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'medium' : 'high'
  );
  const [nearMissionId, setNearMissionId] = useState<string | null>(null);
  const [nearPortalId, setNearPortalId] = useState<string | null>(null);
  const [activeMission, setActiveMission] = useState<WorldMission | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [interactTick, setInteractTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Mobile Virtual Joystick visual state
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const inputRef = useRef<UniverseInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    run: false,
    jumpRequested: false,
    joyX: 0,
    joyY: 0,
    gestureAnim: 'none',
  });

  const xp = gameProgress.xp ?? gameProgress.points ?? 0;
  const completedMissions = gameProgress.completedMissions ?? [];
  const levelInfo = useMemo(() => computeLevelFromXp(xp), [xp]);
  const todaysDaily = useMemo(() => getTodaysUniverseChallenge(todayKey), [todayKey]);

  const unlockedWorlds = useMemo<WorldId[]>(() => {
    const saved = new Set<WorldId>(gameProgress.unlockedWorlds ?? ['digital']);
    for (const wId of WORLD_ORDER) {
      if (xp >= UNIVERSE_WORLDS[wId].unlockXp) {
        saved.add(wId);
      }
    }
    return WORLD_ORDER.filter((w) => saved.has(w));
  }, [gameProgress.unlockedWorlds, xp]);

  const unlockedBadges = useMemo(() => {
    const compSet = new Set(completedMissions);
    const list = new Set<string>(gameProgress.badges ?? []);

    for (const wId of WORLD_ORDER) {
      const wMissions = WORLD_MISSIONS.filter((m) => m.worldId === wId);
      if (wMissions.length > 0 && wMissions.every((m) => compSet.has(m.id))) {
        list.add(`badge_${wId}`);
      }
    }
    const solvedPuzzles = WORLD_MISSIONS.filter(
      (m) => m.category === 'puzzle' && compSet.has(m.id)
    ).length;
    if (solvedPuzzles >= 3) list.add('badge_puzzle');
    if (unlockedWorlds.length === WORLD_ORDER.length) list.add('badge_universe');

    return Array.from(list);
  }, [completedMissions, gameProgress.badges, unlockedWorlds.length]);

  // Brief cinematic loading transition
  useEffect(() => {
    if (screen !== 'loading') return;
    const t = window.setTimeout(() => setScreen('hub'), 1200);
    return () => window.clearTimeout(t);
  }, [screen]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Desktop keyboard controls (disabled when mission modal or AI input is focused)
  useEffect(() => {
    if (screen !== 'playing') return;

    const isTypingInInput = () => {
      const el = document.activeElement;
      return (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (activeMission || isTypingInInput()) return;
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.run = true;
      if (code === 'Space') {
        e.preventDefault();
        inputRef.current.jumpRequested = true;
      }
      if (code === 'KeyE') {
        setInteractTick((t) => t + 1);
      }
      if (code === 'KeyF') {
        inputRef.current.gestureAnim = inputRef.current.gestureAnim === 'wave' ? 'none' : 'wave';
      }
      if (code === 'KeyC') {
        inputRef.current.gestureAnim = inputRef.current.gestureAnim === 'sit' ? 'none' : 'sit';
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inputRef.current.run = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      inputRef.current.forward = false;
      inputRef.current.backward = false;
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.run = false;
    };
  }, [screen, activeMission]);

  const handleNearChange = useCallback((mId: string | null, pId: string | null) => {
    setNearMissionId(mId);
    setNearPortalId(pId);
  }, []);

  const handleEnterWorld = useCallback(
    (worldId: WorldId) => {
      if (!unlockedWorlds.includes(worldId)) {
        const needed = UNIVERSE_WORLDS[worldId].unlockXp;
        showToast(
          isMl
            ? `ഈ ലോകം തുറക്കാൻ ${needed} XP ആവശ്യമാണ്!`
            : `Earn ${needed} XP to unlock ${UNIVERSE_WORLDS[worldId].titleEn}!`
        );
        return;
      }
      setActiveWorldId(worldId);
      setActiveMission(null);
      setScreen('playing');
      const w = UNIVERSE_WORLDS[worldId];
      showToast(isMl ? `${w.titleMl}-ലേക്ക് സ്വാഗതം!` : `Entered ${w.titleEn}!`);
    },
    [unlockedWorlds, isMl, showToast]
  );

  const handleEnterPortal = useCallback(
    (portal: WorldPortal) => {
      handleEnterWorld(portal.targetWorld);
    },
    [handleEnterWorld]
  );

  const handleCompleteMission = useCallback(
    (mission: WorldMission) => {
      const alreadyDone = completedMissions.includes(mission.id);
      const isDailyTarget =
        mission.id === todaysDaily.missionId &&
        !(gameProgress.dailyMissionDate === todayKey && gameProgress.dailyMissionDone);

      let gained = alreadyDone ? 0 : mission.xpReward;
      if (isDailyTarget) gained += todaysDaily.xpBonus;

      const nextXp = xp + gained;
      const nextCompleted = alreadyDone
        ? completedMissions
        : [...completedMissions, mission.id];

      const nextUnlocked = WORLD_ORDER.filter(
        (wId) => unlockedWorlds.includes(wId) || nextXp >= UNIVERSE_WORLDS[wId].unlockXp
      );

      const nextLvl = computeLevelFromXp(nextXp).level;
      onUpdateProgress({
        ...gameProgress,
        date: todayKey,
        points: Math.max(gameProgress.points, nextXp),
        xp: nextXp,
        level: nextLvl,
        completedMissions: nextCompleted,
        unlockedWorlds: nextUnlocked,
        dailyMissionDate: isDailyTarget ? todayKey : gameProgress.dailyMissionDate,
        dailyMissionDone: isDailyTarget ? true : gameProgress.dailyMissionDone,
        badges: unlockedBadges,
      });

      if (gained > 0) {
        showToast(
          isMl
            ? `✨ +${gained} XP ലഭിച്ചു!`
            : `✨ Earned +${gained} XP!${isDailyTarget ? ' (Includes Daily Bonus!)' : ''}`
        );
      }
    },
    [
      completedMissions,
      todaysDaily,
      gameProgress,
      todayKey,
      xp,
      unlockedWorlds,
      unlockedBadges,
      onUpdateProgress,
      isMl,
      showToast,
    ]
  );

  // Mobile virtual joystick handlers
  const handleJoyStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      active: true,
    };
  };

  const handleJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current.active) return;
    const maxR = 38;
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setJoyKnob({ x: kx, y: ky });
    inputRef.current.joyX = kx / maxR;
    inputRef.current.joyY = ky / maxR;
  };

  const handleJoyEnd = () => {
    joyOriginRef.current.active = false;
    setJoyKnob({ x: 0, y: 0 });
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
  };

  if (!webglSupported) {
    return (
      <div className="h-full w-full flex items-center justify-center p-6 bg-slate-950 text-white">
        <div className="max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 text-center space-y-3">
          <Globe2 className="w-10 h-10 text-amber-400 mx-auto" />
          <h2 className="text-lg font-extrabold">WebGL Required for VIBEY UNIVERSE</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your browser or device currently has WebGL disabled. Enable hardware acceleration or try a modern desktop/mobile browser to explore the 3D universe.
          </p>
          <button
            type="button"
            onClick={onExitUniverse}
            className="px-4 py-2 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            Return to VIBEY Home
          </button>
        </div>
      </div>
    );
  }

  // 1. CINEMATIC LOADING SCREEN
  if (screen === 'loading') {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#081229] via-[#1b1240] to-[#3b1742] text-white text-center relative overflow-hidden">
        <div className="w-24 h-24 rounded-full bg-amber-100/15 border-2 border-amber-300/60 p-2 flex items-center justify-center shadow-[0_0_60px_rgba(251,191,36,0.35)] animate-bounce">
          <img src="/assets/vibey/happy.png" alt="VIBEY" className="w-full h-full object-contain" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-wider mt-5 bg-gradient-to-r from-amber-200 via-yellow-300 to-sky-300 bg-clip-text text-transparent">
          VIBEY UNIVERSE
        </h1>
        <p className="text-xs sm:text-sm font-bold text-amber-100/80 mt-2 max-w-md">
          {isMl
            ? '5 അത്ഭുത ലോകങ്ങളിലേക്ക് സ്വാഗതം... നിങ്ങളുടെ പ്രിയ കൂട്ടുകാരൻ വൈബിക്കൊപ്പം 3D സാഹസിക യാത്ര!'
            : 'Preparing 5 interconnected 3D worlds of kindness, curiosity, and discovery...'}
        </p>
        <div className="w-48 h-1.5 rounded-full bg-white/15 overflow-hidden mt-5">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-amber-300 to-sky-400 animate-pulse" />
        </div>
      </div>
    );
  }

  // 2. UNIVERSE MENU, CHARACTER INTRO & WORLD SELECTION HUB
  if (screen === 'hub') {
    const activeWorldDef = UNIVERSE_WORLDS[activeWorldId];
    return (
      <div className="h-full w-full overflow-y-auto bg-gradient-to-br from-[#09152b] via-[#172145] to-[#271848] text-white p-4 sm:p-6 custom-scrollbar">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center">
                <Gamepad2 className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight">VIBEY UNIVERSE</h1>
                <p className="text-xs font-semibold text-sky-200/80">
                  {isMl ? '5 ലോകങ്ങളുള്ള 3D സാഹസിക വിജ്ഞാന യാത്ര' : '5-World Real-Time 3D Fantasy Adventure'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer"
                aria-label="Toggle audio"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
              </button>
              <button
                type="button"
                onClick={onExitUniverse}
                className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>{isMl ? 'ഹോം പേജ്' : 'Back to Site'}</span>
              </button>
            </div>
          </div>

          {/* Hero Row: Live 3D Character Showcase + Player Progression */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-3xl bg-white/5 border border-white/15 p-4 flex flex-col items-center justify-between">
              <div className="w-full h-56 sm:h-64 rounded-2xl overflow-hidden bg-gradient-to-b from-sky-950/60 to-indigo-950/60 border border-white/10">
                <Canvas camera={{ position: [0, 1.35, 3.3], fov: 42 }}>
                  <ambientLight intensity={1.1} />
                  <directionalLight position={[3, 5, 4]} intensity={1.5} color="#fff7ed" />
                  <group rotation={[0, 0.25, 0]}>
                    <VibeyMaster3D animState="wave" antennaBoost={0.7} castShadow={false} />
                  </group>
                </Canvas>
              </div>
              <div className="text-center mt-3 space-y-1">
                <h2 className="text-base font-extrabold text-amber-200">
                  {isMl ? 'നിങ്ങളുടെ 3D കൂട്ടുകാരൻ: വൈബി' : 'Meet Your 3D Companion: VIBEY'}
                </h2>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {isMl
                    ? 'WASD / Arrow keys ഉപയോഗിച്ച് നടക്കൂ, Space-ൽ ചാടൂ, Mouse കൊണ്ട് ചുറ്റും നോക്കൂ, E അമർത്തി ഇടപെടൂ!'
                    : 'Walk with WASD / Arrows, jump with Space, orbit camera with Mouse, press E near objects/NPCs (or use the mobile joystick)!'}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-3">
              {/* Player Profile & Level Card */}
              <div className="rounded-3xl bg-white/8 border border-white/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      {isMl ? 'പ്ലെയർ പ്രൊഫൈൽ' : 'Explorer Profile'}
                    </p>
                    <h3 className="text-lg font-black">@{userName}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                      LVL {levelInfo.level}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold tabular-nums">
                      {xp} XP
                    </span>
                  </div>
                </div>
                <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400 transition-all"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-300 font-semibold">
                  {completedMissions.length}/{WORLD_MISSIONS.length}{' '}
                  {isMl ? 'ദൗത്യങ്ങൾ പൂർത്തിയാക്കി' : 'Missions Completed'} ·{' '}
                  {unlockedWorlds.length}/5 {isMl ? 'ലോകങ്ങൾ തുറന്നു' : 'Worlds Unlocked'}
                </p>
              </div>

              {/* Daily Challenge Banner */}
              <div className="rounded-3xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-300/35 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {isMl ? 'ഇന്നത്തെ പ്രത്യേക ദൗത്യം' : 'Today’s Daily Challenge'} (+{todaysDaily.xpBonus} Bonus XP)
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-white">
                    {isMl ? todaysDaily.titleMl : todaysDaily.titleEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleEnterWorld(todaysDaily.worldId)}
                  className="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                >
                  {gameProgress.dailyMissionDate === todayKey && gameProgress.dailyMissionDone
                    ? isMl
                      ? '✓ പൂർത്തിയാക്കി'
                      : '✓ Completed Today'
                    : isMl
                      ? 'ഇപ്പോൾ കളിക്കൂ'
                      : 'Play Daily'}
                </button>
              </div>

              {/* Achievement Badges */}
              <div className="rounded-3xl bg-white/5 border border-white/15 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>{isMl ? 'നേടിയ ബാഡ്ജുകൾ' : 'Achievement Badges'}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {UNIVERSE_BADGES.map((b) => {
                    const earned = unlockedBadges.includes(b.id);
                    return (
                      <span
                        key={b.id}
                        title={isMl ? b.descMl : b.descEn}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
                          earned
                            ? 'bg-amber-400/20 border-amber-300 text-amber-100'
                            : 'bg-white/5 border-white/10 text-slate-400 opacity-60'
                        }`}
                      >
                        <Award className="w-3 h-3" style={{ color: earned ? b.color : undefined }} />
                        <span>{isMl ? b.titleMl : b.titleEn}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* World Selection Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-300" />
                <span>{isMl ? '5 ലോകങ്ങൾ തിരഞ്ഞെടുക്കൂ' : 'Select a 3D World to Explore'}</span>
              </h2>
              <button
                type="button"
                onClick={() => handleEnterWorld(activeWorldDef.id)}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#fde047] to-[#f59e0b] text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isMl ? 'യാത്ര തുടങ്ങൂ' : `Enter ${activeWorldDef.titleEn}`}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {WORLD_ORDER.map((wId) => {
                const w = UNIVERSE_WORLDS[wId];
                const isUnlocked = unlockedWorlds.includes(wId);
                const totalM = WORLD_MISSIONS.filter((m) => m.worldId === wId).length;
                const doneM = WORLD_MISSIONS.filter(
                  (m) => m.worldId === wId && completedMissions.includes(m.id)
                ).length;

                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => handleEnterWorld(wId)}
                    className={`text-left rounded-3xl p-4 border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      isUnlocked
                        ? 'bg-white/10 hover:bg-white/15 border-white/20 hover:-translate-y-0.5'
                        : 'bg-white/5 border-white/10 opacity-65'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-black text-slate-950"
                          style={{ backgroundColor: w.atmosphere.accentColor }}
                        >
                          {w.numberLabel}
                        </span>
                        {!isUnlocked && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200">
                            <Lock className="w-3 h-3" /> {w.unlockXp} XP
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-black text-white">
                        {isMl ? w.titleMl : w.titleEn}
                      </h3>
                      <p className="text-[11px] font-semibold text-slate-300 leading-snug">
                        {isMl ? w.loreMl : w.loreEn}
                      </p>
                    </div>
                    <div className="text-[11px] font-extrabold text-amber-200 pt-2 border-t border-white/10">
                      {doneM}/{totalM} {isMl ? 'ദൗത്യങ്ങൾ' : 'Missions'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. LIVE REAL-TIME 3D GAMEPLAY
  const currentWorld = UNIVERSE_WORLDS[activeWorldId];
  const currentWorldMissions = WORLD_MISSIONS.filter((m) => m.worldId === activeWorldId);
  const nearMission = currentWorldMissions.find((m) => m.id === nearMissionId) ?? null;
  const nearPortal = currentWorld.portals.find((p) => p.id === nearPortalId) ?? null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <UniverseWorldScene
        worldId={activeWorldId}
        unlockedWorlds={unlockedWorlds}
        completedMissions={completedMissions}
        quality={quality}
        isMl={isMl}
        inputRef={inputRef}
        nearMissionId={nearMissionId}
        nearPortalId={nearPortalId}
        onNearChange={handleNearChange}
        onSelectMission={(m) => setActiveMission(m)}
        onEnterPortal={handleEnterPortal}
        interactTick={interactTick}
      />

      {/* Top Gameplay HUD */}
      <div className="pointer-events-none fixed top-3 left-3 right-3 z-30 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 px-3.5 py-2 text-white shadow-lg">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: currentWorld.atmosphere.accentColor }}
          />
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              {currentWorld.numberLabel} · LVL {levelInfo.level} ({xp} XP)
            </p>
            <h2 className="text-xs sm:text-sm font-black">
              {isMl ? currentWorld.titleMl : currentWorld.titleEn}
            </h2>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {/* Graphics Quality Toggle */}
          <button
            type="button"
            onClick={() =>
              setQuality((q) => (q === 'high' ? 'medium' : q === 'medium' ? 'low' : 'high'))
            }
            className="px-2.5 py-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            title="Adaptive Graphics Quality"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-300" />
            <span className="uppercase">{quality}</span>
          </button>

          <button
            type="button"
            onClick={() => setAiOpen((v) => !v)}
            className="px-3 py-2 rounded-full bg-gradient-to-r from-[#fde047] to-[#f59e0b] text-slate-950 text-[11px] font-black inline-flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <MessageCircleHeart className="w-3.5 h-3.5" />
            <span>{isMl ? 'വൈബി AI' : 'VIBEY AI'}</span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('hub')}
            className="px-3 py-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            <span>{isMl ? 'ലോകങ്ങൾ' : 'Worlds'}</span>
          </button>

          <button
            type="button"
            onClick={onExitUniverse}
            className="px-3 py-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isMl ? 'ഹോം' : 'Exit'}</span>
          </button>
        </div>
      </div>

      {/* World Mission Checklist Pill (Desktop Top-Left below header) */}
      <div className="pointer-events-none hidden md:flex fixed top-20 left-3 z-20 flex-col gap-1.5 max-w-xs">
        {currentWorldMissions.map((m) => {
          const done = completedMissions.includes(m.id);
          return (
            <div
              key={m.id}
              className={`px-3 py-1.5 rounded-xl backdrop-blur-md border text-[11px] font-bold ${
                done
                  ? 'bg-emerald-950/70 border-emerald-400/40 text-emerald-100'
                  : 'bg-slate-950/65 border-white/15 text-white/90'
              }`}
            >
              {done ? '✓ ' : '○ '}
              {isMl ? m.titleMl : m.titleEn}
            </div>
          );
        })}
      </div>

      {/* Proximity Action Prompt */}
      {(nearMission || nearPortal) && !activeMission && (
        <div className="fixed bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => setInteractTick((t) => t + 1)}
            className="px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black shadow-xl border-2 border-white flex items-center gap-2 cursor-pointer animate-bounce"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {nearMission
                ? isMl
                  ? `[E] ${nearMission.npcOrObjectMl} തുറക്കൂ`
                  : `Press [E] · Interact with ${nearMission.npcOrObjectEn}`
                : nearPortal
                  ? isMl
                    ? `[E] ${nearPortal.labelMl}`
                    : `Press [E] · Enter ${nearPortal.labelEn}`
                  : ''}
            </span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-emerald-500 text-white text-xs font-black shadow-xl border border-white/40">
          {toast}
        </div>
      )}

      {/* Desktop Controls Legend */}
      <div className="hidden lg:flex fixed bottom-3 left-3 z-20 px-3 py-1.5 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/15 text-[10px] font-bold text-slate-200 gap-3 pointer-events-none">
        <span>WASD / Arrows: Move</span>
        <span>Shift: Run</span>
        <span>Space: Jump</span>
        <span>Drag: Orbit Camera</span>
        <span>E: Interact</span>
        <span>F: Wave · C: Sit</span>
      </div>

      {/* Mobile / Touch Virtual Joystick & Action Buttons */}
      <div className="lg:hidden fixed bottom-4 left-4 right-4 z-30 flex items-end justify-between pointer-events-none">
        {/* Virtual Joystick */}
        <div
          onPointerDown={handleJoyStart}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyEnd}
          onPointerCancel={handleJoyEnd}
          className="pointer-events-auto relative w-24 h-24 rounded-full bg-slate-950/45 border-2 border-white/25 backdrop-blur-sm flex items-center justify-center touch-none"
        >
          <div
            className="w-10 h-10 rounded-full bg-amber-400/90 border-2 border-white shadow-md"
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>

        {/* Action Buttons: Wave, Sit, Jump, Interact */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              inputRef.current.gestureAnim =
                inputRef.current.gestureAnim === 'wave' ? 'none' : 'wave';
            }}
            className="w-11 h-11 rounded-full bg-slate-950/65 border border-white/25 text-white text-[10px] font-extrabold"
          >
            Wave
          </button>
          <button
            type="button"
            onClick={() => {
              inputRef.current.jumpRequested = true;
            }}
            className="w-14 h-14 rounded-full bg-sky-500/90 border-2 border-white text-white text-xs font-black shadow-lg"
          >
            Jump
          </button>
          <button
            type="button"
            onClick={() => setInteractTick((t) => t + 1)}
            className="w-14 h-14 rounded-full bg-amber-400 border-2 border-white text-slate-950 text-xs font-black shadow-lg"
          >
            Use (E)
          </button>
        </div>
      </div>

      {/* Playable Mission Dialog */}
      {activeMission && (
        <UniverseMissionModal
          mission={activeMission}
          language={language}
          isCompleted={completedMissions.includes(activeMission.id)}
          onClose={() => setActiveMission(null)}
          onComplete={handleCompleteMission}
          onAskAiHint={() => setAiOpen(true)}
          onSpeak={onSpeakText}
        />
      )}

      {/* Live VIBEY AI Companion Drawer */}
      <UniverseAiCompanion
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        language={language}
        worldId={activeWorldId}
        activeMission={activeMission ?? nearMission}
        onSpeak={onSpeakText}
      />
    </div>
  );
}
