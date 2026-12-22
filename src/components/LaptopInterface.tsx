import { useEffect, useRef } from 'react';
import {
  Award,
  Bookmark,
  Droplets,
  Gamepad2,
  Heart,
  Home,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppPage,
  ChatMessage,
  DailyReminder,
  Language,
  SiteConfig,
  VibeyMood,
  VibeyState,
} from '../types';
import { UI_COPY } from '../constants';
import { VibeyStage } from './VibeyStage';
import { DailyReminderCard } from './DailyReminderCard';

interface LaptopInterfaceProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  valuePoints: number;
  isMuted: boolean;
  onToggleMute: () => void;
  vibeyState: VibeyState;
  mood: VibeyMood;
  bubbleText: string | null;
  activeMessageId: string | null;
  liveTranscript: string;
  micLevel: number;
  talkPulse: number;
  missingMlVoiceNote: boolean;
  micSupported: boolean;
  messages: ChatMessage[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onSendMessage: (text?: string, overrideLang?: Language) => void;
  onToggleMic: () => void;
  onPokeVibey: () => void;
  onPlayCuteVoice?: () => void;
  onReplayCurrent: () => void;
  onReplayMessage: (msg: ChatMessage) => void;
  onClearChat: () => void;
  dailyReminder: DailyReminder | null;
  reminderLoading: boolean;
  reminderError: string | null;
  onRefreshReminder: () => void;
  onListenReminder: (text: string, lang: Language) => void;
  isMessageBookmarked: (id: string) => boolean;
  onToggleMessageBookmark: (msg: ChatMessage) => void;
  isReminderBookmarked: boolean;
  onToggleReminderBookmark: () => void;
  treasuryCount: number;
  onOpenTreasury: () => void;
  siteConfig: SiteConfig;
  onOpenSettings: () => void;
  isAdmin: boolean;
  userName: string;
  userEmail?: string;
  driveSyncStatus?: string | null;
  onSignOut: () => void;
}

export function LaptopInterface({
  language,
  onChangeLanguage,
  activePage,
  onSelectPage,
  valuePoints,
  isMuted,
  onToggleMute,
  vibeyState,
  mood,
  bubbleText,
  activeMessageId,
  liveTranscript,
  micLevel,
  talkPulse,
  missingMlVoiceNote,
  micSupported,
  messages,
  inputValue,
  onInputChange,
  onSendMessage,
  onToggleMic,
  onPokeVibey,
  onPlayCuteVoice,
  onReplayCurrent,
  onReplayMessage,
  onClearChat,
  dailyReminder,
  reminderLoading,
  reminderError,
  onRefreshReminder,
  onListenReminder,
  isMessageBookmarked,
  onToggleMessageBookmark,
  isReminderBookmarked,
  onToggleReminderBookmark,
  treasuryCount,
  onOpenTreasury,
  siteConfig,
  onOpenSettings,
  isAdmin,
  userName,
  userEmail,
  driveSyncStatus,
  onSignOut,
}: LaptopInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const copy = UI_COPY[language];
  const texts = siteConfig.texts[language];
  const design = siteConfig.design;
  const isListening = vibeyState === 'listening';
  const isThinking = vibeyState === 'thinking';
  const isMl = language === 'ml';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, isThinking]);

  return (
    <div className="hidden lg:flex flex-col h-full w-full overflow-hidden">
      {/* Clean Cute Vibey Desktop Header — calibrated for 1024px–1920px laptops */}
      <header className="vibey-header-bar shrink-0 h-14 px-4 xl:px-7 border-b backdrop-blur-md flex items-center justify-between gap-2 xl:gap-5 shadow-[0_4px_20px_rgba(92,58,36,0.04)]">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 xl:w-9 xl:h-9 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 border border-amber-200/80 p-0.5 shadow-xs overflow-hidden flex items-center justify-center">
            <img
              src="/assets/vibey/main.png"
              alt={texts.brandName}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className="text-xl xl:text-2xl font-extrabold tracking-tight whitespace-nowrap"
              style={{ color: 'var(--vibey-text-primary)' }}
            >
              {texts.brandName}
            </span>
            {texts.subtitle && (
              <span
                className="text-xs font-bold whitespace-nowrap hidden 2xl:inline"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {texts.subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Center Page Navigation + Mute Control */}
        <div className="flex items-center gap-2">
          <nav
            aria-label="Vibey Pages"
            className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3] gap-0.5 xl:gap-1"
          >
            <button
              type="button"
              onClick={() => onSelectPage('home')}
              className={`px-2.5 xl:px-3.5 py-1 xl:py-1.5 text-[11px] xl:text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'home'
                  ? 'bg-white text-[#4b2e1b] shadow-sm'
                  : 'text-[#7c553b] hover:text-[#4b2e1b]'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPage('game')}
              className={`px-2.5 xl:px-3.5 py-1 xl:py-1.5 text-[11px] xl:text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'game'
                  ? 'bg-white text-[#4b2e1b] shadow-sm'
                  : 'text-[#7c553b] hover:text-[#4b2e1b]'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Day Game</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPage('dew')}
              className={`px-2.5 xl:px-3.5 py-1 xl:py-1.5 text-[11px] xl:text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'dew'
                  ? 'bg-white text-[#4b2e1b] shadow-sm'
                  : 'text-[#7c553b] hover:text-[#4b2e1b]'
              }`}
            >
              <Droplets className="w-3.5 h-3.5 text-sky-600" />
              <span>Dew Library</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectPage('values')}
              className={`px-2.5 xl:px-3.5 py-1 xl:py-1.5 text-[11px] xl:text-xs font-extrabold rounded-full transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'values'
                  ? 'bg-white text-[#4b2e1b] shadow-sm'
                  : 'text-[#7c553b] hover:text-[#4b2e1b]'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              <span>Value Check</span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black tabular-nums">
                {valuePoints}
              </span>
            </button>
          </nav>

          <div
            role="group"
            aria-label={isMl ? 'ഭാഷ' : 'Language'}
            className="flex items-center p-0.5 rounded-full bg-[#f1decb] border border-[#e6ccb3]"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-2 xl:px-2.5 py-1 text-[11px] font-extrabold rounded-full transition-all cursor-pointer ${
                language === 'en'
                  ? 'bg-white text-[#4b2e1b] shadow-xs'
                  : 'text-[#7c553b] hover:text-[#4b2e1b]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('ml')}
              className={`px-2 xl:px-2.5 py-1 text-[11px] font-extrabold rounded-full transition-all cursor-pointer ${
                language === 'ml'
                  ? 'bg-white text-[#4b2e1b] shadow-xs'
                  : 'text-[#7c553b] hover:text-[#4b2e1b]'
              }`}
            >
              മലയാളം
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? copy.unmuteVoice : copy.muteVoice}
            className="px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-extrabold flex items-center gap-1 bg-white/80 border border-[#e6ccb3] text-[#6e452b] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-rose-600" />
                <span className="hidden xl:inline">{copy.muted}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                <span className="hidden xl:inline">{copy.voiceOn}</span>
              </>
            )}
          </button>
        </div>

        {/* Right Primary Actions: Admin-Only (Admin + Heart) + Clear Chat + Sign Out */}
        <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={onOpenSettings}
                title={isMl ? 'അഡ്മിൻ ഡിസൈൻ & ടെക്സ്റ്റ് എഡിറ്റർ' : 'Admin Design & Text Studio'}
                className="px-2.5 xl:px-3 py-1.5 rounded-full border text-[11px] xl:text-xs font-extrabold flex items-center gap-1 transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer bg-white/85 hover:bg-white border-[#e6ccb3] text-[#613f29] shadow-xs"
              >
                <Settings className="w-3.5 h-3.5 text-amber-600" />
                <span>{isMl ? 'അഡ്മിൻ' : 'Admin'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenTreasury}
                title={isMl ? 'അഡ്മിൻ ഹാർട്ട് (PDF നോളജ് & ദുആ)' : 'Admin Heart (PDF Knowledge & Bookmarks)'}
                className="px-2.5 xl:px-3 py-1.5 rounded-full bg-rose-50/95 hover:bg-rose-100 border border-rose-200/90 text-[11px] xl:text-xs font-extrabold text-rose-800 flex items-center gap-1 transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-400" />
                <span>{texts.treasuryTitle}</span>
                <Lock className="w-3 h-3 text-rose-400" />
                {treasuryCount > 0 && (
                  <span className="tabular-nums text-rose-600">· {treasuryCount}</span>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClearChat}
            disabled={messages.length === 0}
            title={copy.clearChat}
            className="px-2.5 xl:px-3 py-1.5 rounded-full bg-white/80 hover:bg-rose-50 border border-[#e6ccb3] text-[11px] xl:text-xs font-extrabold text-[#7a5035] hover:text-rose-700 flex items-center gap-1 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{copy.clearChat}</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title={userEmail || userName}
            className="px-2.5 xl:px-3 py-1.5 rounded-full bg-white/80 hover:bg-amber-50 border border-[#e6ccb3] text-[11px] xl:text-xs font-extrabold text-[#613f29] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="max-w-[78px] xl:max-w-[96px] truncate">{isAdmin ? 'Sign out' : userName.split(' ')[0]}</span>
          </button>
        </div>
      </header>

      {/* Proportional Two-Column Non-Scrollable Laptop Studio */}
      <div className="flex-1 min-h-0 max-w-[1380px] w-full mx-auto grid grid-cols-12 gap-4 xl:gap-6 px-4 xl:px-7 py-2.5 xl:py-4 overflow-hidden">
        {/* Left 7 Cols: Cute Interactive Vibey Hero Stage + Mic & Text Dock */}
        <section className="vibey-card-surface relative overflow-hidden col-span-7 flex flex-col justify-between backdrop-blur-md border p-3.5 xl:p-5 shadow-[0_18px_46px_rgba(217,119,6,0.09)] min-h-0">
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 right-4 w-5 h-5 text-amber-400/60 animate-pulse"
          />
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <VibeyStage
              vibeyState={vibeyState}
              mood={mood}
              language={language}
              bubbleText={bubbleText}
              liveTranscript={liveTranscript}
              micLevel={micLevel}
              talkPulse={talkPulse}
              isMuted={isMuted}
              missingMlVoiceNote={missingMlVoiceNote}
              canBookmark={isAdmin && Boolean(activeMessageId)}
              isBookmarked={isAdmin && activeMessageId ? isMessageBookmarked(activeMessageId) : false}
              avatarStyle={design.avatarStyle}
              heroBadge={design.showHeroBadge ? texts.heroBadge : null}
              brandName={texts.brandName}
              onPokeVibey={onPokeVibey}
              onReplaySpeech={onReplayCurrent}
              onPlayCuteVoice={onPlayCuteVoice}
              onToggleBookmark={() => {
                const msg = messages.find((m) => m.id === activeMessageId);
                if (msg) onToggleMessageBookmark(msg);
              }}
            />
          </div>

          {/* Bottom Controls on Laptop Stage */}
          <div className="shrink-0 pt-2 space-y-2">
            {/* Suggestion Chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {texts.suggestionChips.map((chip) => (
                <button
                  key={`${chip.label}-${chip.prompt}`}
                  type="button"
                  disabled={isThinking}
                  onClick={() => onSendMessage(chip.prompt)}
                  className="px-2.5 xl:px-3 py-1 rounded-full bg-white/90 hover:bg-white border border-[#ebd2bc] text-[11px] xl:text-xs font-bold text-[#613f29] shadow-xs hover:shadow-sm hover:-translate-y-0.5 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Mic + Text Input Row */}
            <div className="flex items-center gap-2.5">
              {micSupported ? (
                <div className="relative flex items-center justify-center shrink-0">
                  {isListening && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute w-12 h-12 rounded-full bg-amber-400/45 anim-mic-ripple-1 pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute w-12 h-12 rounded-full bg-amber-300/40 anim-mic-ripple-2 pointer-events-none"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onToggleMic}
                    disabled={isThinking}
                    aria-label={isListening ? copy.micListening : copy.micTapToTalk}
                    title={isListening ? copy.micListening : copy.micTapToTalk}
                    className={`relative z-10 w-12 h-12 xl:w-13 xl:h-13 rounded-full flex items-center justify-center shadow-[0_8px_22px_rgba(217,119,6,0.3)] transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${isListening
                      ? 'bg-gradient-to-br from-rose-500 to-amber-500 text-white ring-4 ring-amber-200'
                      : 'bg-gradient-to-br from-[#fde047] via-[#facc15] to-[#f59e0b] text-[#4b2e1b] ring-4 ring-white/90 hover:brightness-105'
                      }`}
                  >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                </div>
              ) : (
                <span className="text-xs font-bold text-[#855c42] bg-white/80 px-3 py-2 rounded-full border border-[#ebd2bc] shrink-0">
                  {copy.micUnavailable}
                </span>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSendMessage();
                }}
                className="flex-1 flex items-center gap-2 bg-white/95 rounded-full border border-[#e8ceb7] pl-4 pr-1.5 py-1 shadow-sm focus-within:ring-2 focus-within:ring-amber-300"
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => onInputChange(e.target.value)}
                  placeholder={texts.typePlaceholder}
                  disabled={isThinking}
                  className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[#4b2e1b] placeholder:text-[#a27a5d] focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isThinking}
                  aria-label={copy.sendMessage}
                  className="min-w-[38px] min-h-[38px] rounded-full bg-[#6e452b] hover:bg-[#57351f] text-white flex items-center justify-center disabled:opacity-35 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Right 5 Cols: Daily Reminder + Live Conversation Log */}
        <aside className="col-span-5 flex flex-col gap-3 min-h-0 overflow-hidden">
          {design.showDailyReminder && (
            <div className="shrink-0">
              <DailyReminderCard
                reminder={dailyReminder}
                loading={reminderLoading}
                error={reminderError}
                language={language}
                customTitle={texts.dailyReminderTitle}
                isBookmarked={isAdmin ? isReminderBookmarked : false}
                onRefresh={onRefreshReminder}
                onListen={onListenReminder}
                onToggleBookmark={isAdmin ? onToggleReminderBookmark : undefined}
              />
            </div>
          )}

          <section className="vibey-card-surface flex-1 min-h-0 flex flex-col backdrop-blur-md border shadow-[0_8px_24px_rgba(92,58,36,0.05)] overflow-hidden">
            <div className="shrink-0 px-5 py-3 border-b border-[#f0dcc9] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2
                  className="text-sm font-extrabold truncate"
                  style={{ color: 'var(--vibey-text-primary)' }}
                >
                  {copy.historyTitle}
                </h2>
                {driveSyncStatus && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 whitespace-nowrap">
                    {driveSyncStatus}
                  </span>
                )}
              </div>
              <span
                className="text-xs font-semibold tabular-nums shrink-0"
                style={{ color: 'var(--vibey-text-secondary)' }}
              >
                {messages.length} {messages.length === 1 ? copy.messageSingular : copy.messagePlural}
              </span>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto vibey-scroll p-5 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center px-6">
                  <p
                    className="text-sm font-semibold leading-relaxed"
                    style={{ color: 'var(--vibey-text-secondary)' }}
                  >
                    {texts.emptyHistory}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const bookmarked = !isUser && isMessageBookmarked(msg.id);
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${isUser
                          ? 'bg-[#6e452b] text-white font-semibold rounded-br-sm'
                          : 'bg-white border border-[#eed7c3] text-[#4b2e1b] font-semibold rounded-bl-sm shadow-xs'
                          }`}
                      >
                        <p>{msg.text}</p>
                        {!isUser && (
                          <div className="flex items-center gap-3 mt-1.5 pt-1.5 border-t border-[#f5e7d9]">
                            <button
                              type="button"
                              onClick={() => onReplayMessage(msg)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9a5b25] hover:text-[#6e3d14] cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>{copy.replay}</span>
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onToggleMessageBookmark(msg)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#855c42] hover:text-[#4b2e1b] cursor-pointer"
                              >
                                <Bookmark
                                  className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-500 text-amber-600' : ''
                                    }`}
                                />
                                <span>{bookmarked ? copy.savedBookmark : copy.saveBookmark}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
