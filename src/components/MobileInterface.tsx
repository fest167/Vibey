import { useState } from 'react';
import {
  Award,
  Bookmark,
  ChevronUp,
  Droplets,
  Gamepad2,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Settings,
  Trash2,
  Volume2,
  VolumeX,
  X,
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

interface MobileInterfaceProps {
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

export function MobileInterface({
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
}: MobileInterfaceProps) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const copy = UI_COPY[language];
  const texts = siteConfig.texts[language];
  const design = siteConfig.design;
  const isListening = vibeyState === 'listening';
  const isThinking = vibeyState === 'thinking';
  const isMl = language === 'ml';

  return (
    <div className="lg:hidden flex flex-col h-full w-full overflow-hidden">
      {/* Compact Cute Vibey Top Bar */}
      <header className="vibey-header-bar shrink-0 h-14 px-2.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 backdrop-blur-md border-b z-30 shadow-[0_2px_14px_rgba(92,58,36,0.04)]">
        <div className="flex items-center gap-1.5 shrink-0 pl-0.5">
          <img
            src="/assets/vibey/main.png"
            alt={texts.brandName}
            className="w-7 h-7 rounded-full border border-amber-200/80 bg-amber-50 object-contain"
          />
          <span
            className="text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap"
            style={{ color: 'var(--vibey-text-primary)' }}
          >
            {texts.brandName}
          </span>
        </div>

        {/* Language Toggle + Noor Pill */}
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label={isMl ? 'ഭാഷ' : 'Language'}
            className="flex items-center p-0.5 rounded-full bg-[#f1decb] border border-[#e6ccb3]"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full cursor-pointer transition-all ${
                language === 'en' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('ml')}
              className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full cursor-pointer transition-all ${
                language === 'ml' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
              }`}
            >
              മലയാളം
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSelectPage('values')}
            className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-200 text-[10px] font-extrabold text-emerald-900 tabular-nums cursor-pointer"
          >
            {valuePoints}
          </button>
        </div>

        {/* Audio, Admin-Only Controls & Sign Out */}
        <div className="flex items-center gap-0.5 shrink-0">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label={isMl ? 'അഡ്മിൻ' : 'Admin'}
                title={isMl ? 'അഡ്മിൻ ഡിസൈൻ & ടെക്സ്റ്റ് എഡിറ്റർ' : 'Admin Design & Text Studio'}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#6e452b] hover:bg-white/70 transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenTreasury}
                aria-label={texts.treasuryTitle}
                title="Admin Heart"
                className="relative min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-rose-400" />
                {treasuryCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                    {treasuryCount}
                  </span>
                )}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? copy.unmuteVoice : copy.muteVoice}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#6e452b] hover:bg-white/70 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-600" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title={userEmail || userName}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#6e452b] hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Separate Page Navigation Strip */}
      <nav
        aria-label="Vibey Pages"
        className="shrink-0 mx-3 mt-2 grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#f1decb]/90 border border-[#e6ccb3]"
      >
        <button
          type="button"
          onClick={() => onSelectPage('home')}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all ${
            activePage === 'home' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
          }`}
        >
          <Home className="w-3 h-3" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectPage('game')}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all ${
            activePage === 'game' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
          }`}
        >
          <Gamepad2 className="w-3 h-3 text-amber-600" />
          <span>Universe</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectPage('dew')}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all ${
            activePage === 'dew' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
          }`}
        >
          <Droplets className="w-3 h-3 text-sky-600" />
          <span>Dew</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectPage('values')}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all ${
            activePage === 'values' ? 'bg-white text-[#4b2e1b] shadow-xs' : 'text-[#7c553b]'
          }`}
        >
          <Award className="w-3 h-3 text-emerald-600" />
          <span>Values</span>
        </button>
      </nav>

      {/* Proportional Non-Scrollable Character Stage */}
      <main className="flex-1 min-h-0 overflow-hidden flex flex-col items-center justify-center px-3 py-1 relative">
        <VibeyStage
          compact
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
          onPlayCuteVoice={onPlayCuteVoice}
          onReplaySpeech={onReplayCurrent}
          onToggleBookmark={() => {
            const msg = messages.find((m) => m.id === activeMessageId);
            if (msg) onToggleMessageBookmark(msg);
          }}
        />
      </main>

      {/* Thumb-Zone Bottom Controls */}
      <footer className="shrink-0 w-full max-w-xl mx-auto px-3 sm:px-5 pb-3 pt-1 flex flex-col items-center gap-2 sm:gap-2.5 z-20">
        {/* Horizontal Suggestion Chips */}
        <div className="w-full overflow-x-auto no-scrollbar flex items-center gap-2 pb-0.5">
          {texts.suggestionChips.map((chip) => (
            <button
              key={`${chip.label}-${chip.prompt}`}
              type="button"
              disabled={isThinking}
              onClick={() => onSendMessage(chip.prompt)}
              className="shrink-0 px-3.5 py-2 rounded-full bg-white/80 hover:bg-white border border-[#ebd2bc] text-xs font-bold text-[#613f29] shadow-xs active:scale-95 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Big Round Mic Button */}
        <div className="relative flex flex-col items-center">
          {micSupported ? (
            <div className="relative flex items-center justify-center">
              {isListening && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute w-[74px] h-[74px] rounded-full bg-amber-400/45 anim-mic-ripple-1 pointer-events-none"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute w-[74px] h-[74px] rounded-full bg-amber-300/40 anim-mic-ripple-2 pointer-events-none"
                  />
                </>
              )}
              <button
                type="button"
                onClick={onToggleMic}
                disabled={isThinking}
                aria-label={isListening ? copy.micListening : copy.micTapToTalk}
                className={`relative z-10 w-[72px] h-[72px] rounded-full flex items-center justify-center shadow-[0_10px_26px_rgba(217,119,6,0.34)] transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${isListening
                  ? 'bg-gradient-to-br from-rose-500 to-amber-500 text-white ring-4 ring-amber-200'
                  : 'bg-gradient-to-br from-[#fde047] via-[#facc15] to-[#f59e0b] text-[#4b2e1b] ring-4 ring-white/80'
                  }`}
              >
                {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
              </button>
            </div>
          ) : (
            <p className="text-xs font-bold text-[#855c42] bg-white/75 px-3.5 py-1.5 rounded-full border border-[#ebd2bc]">
              {copy.micUnavailable}
            </p>
          )}
        </div>

        {/* Small Text Input + Slide-up Chat Drawer Trigger */}
        <div className="w-full flex items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSendMessage();
            }}
            className="flex-1 flex items-center gap-1.5 bg-white/92 backdrop-blur-md rounded-full border border-[#e8ceb7] pl-4 pr-1.5 py-1 shadow-sm"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder={texts.typePlaceholder}
              disabled={isThinking}
              className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[#4b2e1b] placeholder:text-[#a27a5d] focus:outline-none py-2"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isThinking}
              aria-label={copy.sendMessage}
              className="min-w-[40px] min-h-[40px] rounded-full bg-[#6e452b] text-white flex items-center justify-center disabled:opacity-35 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Subtle Chat History Drawer Handle Button */}
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-label={copy.historyTitle}
            className="min-h-[48px] px-3 rounded-full bg-white/85 border border-[#e8ceb7] text-[#5c3a24] flex items-center gap-1 shadow-sm active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>

      {/* Slide-Up Chat History + Daily Reminder + Kids Mode Bottom Sheet */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#3a2212]/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={copy.historyTitle}
        >
          <button
            type="button"
            onClick={() => setHistoryOpen(false)}
            aria-label={copy.closeLabel}
            className="absolute inset-0 cursor-default"
          />
          <div className="relative z-10 w-full max-h-[85vh] bg-[#fff9f2] rounded-t-3xl shadow-2xl border-t border-[#ebd2bc] flex flex-col overflow-hidden">
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-11 h-1.5 rounded-full bg-[#d9bea6]" />
            </div>

            <div className="flex items-center justify-between px-5 py-2.5 border-b border-[#f0dcc9]">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-[#4b2e1b]">{copy.historyTitle}</h2>
                {driveSyncStatus && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                    {driveSyncStatus}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onClearChat}
                  aria-label={copy.clearChat}
                  title={copy.clearChat}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#855c42] hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label={copy.closeLabel}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#7a5035] hover:bg-amber-100/60 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto vibey-scroll p-4 space-y-4">
              {design.showDailyReminder && (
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
              )}

              <div className="space-y-2.5">
                {messages.length === 0 ? (
                  <p className="text-center text-sm font-semibold text-[#855c42] py-6 px-4">
                    {texts.emptyHistory}
                  </p>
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
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${isUser
                            ? 'bg-[#6e452b] text-white font-semibold rounded-br-sm'
                            : 'bg-white border border-[#eed7c3] text-[#4b2e1b] font-semibold rounded-bl-sm shadow-xs'
                            }`}
                        >
                          <p>{msg.text}</p>
                          {!isUser && (
                            <div className="flex items-center gap-2 mt-1.5 pt-1.5 border-t border-[#f5e7d9]">
                              <button
                                type="button"
                                onClick={() => onReplayMessage(msg)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9a5b25] cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>{copy.replay}</span>
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => onToggleMessageBookmark(msg)}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#855c42] cursor-pointer"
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
