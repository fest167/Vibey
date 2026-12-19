import { useState } from 'react';
import {
  Baby,
  BookOpen,
  Bookmark,
  ChevronUp,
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
import type { ChatMessage, DailyReminder, Language, VibeyMood, VibeyState } from '../types';
import { SUGGESTION_CHIPS, UI_COPY } from '../constants';
import { VibeyStage } from './VibeyStage';
import { DailyReminderCard } from './DailyReminderCard';

interface MobileInterfaceProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  kidsMode: boolean;
  onToggleKidsMode: () => void;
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
  hardwareConnected: boolean;
  hardwarePort: string | null;
  onOpenSettings: () => void;
}

export function MobileInterface({
  language,
  onChangeLanguage,
  kidsMode,
  onToggleKidsMode,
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
  hardwareConnected,
  hardwarePort,
  onOpenSettings,
}: MobileInterfaceProps) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const copy = UI_COPY[language];
  const isListening = vibeyState === 'listening';
  const isThinking = vibeyState === 'thinking';
  const isMl = language === 'ml';

  return (
    <div className="lg:hidden flex flex-col h-[100dvh] w-full overflow-hidden">
      {/* Compact Top Bar (<= 56px) */}
      <header className="shrink-0 h-14 px-2.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 bg-white/55 backdrop-blur-md border-b border-[#efd8c3]/80 z-30">
        <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#4b2e1b] whitespace-nowrap shrink-0 pl-1">
          {copy.brandName}
        </span>

        {/* Language Toggle */}
        <div
          role="group"
          aria-label={isMl ? 'ഭാഷ' : 'Language'}
          className="flex items-center p-0.5 rounded-full bg-[#f1decb] border border-[#e6ccb3]"
        >
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`min-h-[34px] px-3 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${language === 'en' ? 'bg-white text-[#4b2e1b] shadow-sm' : 'text-[#7c553b]'
              }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('ml')}
            className={`min-h-[34px] px-3 text-xs font-bold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${language === 'ml' ? 'bg-white text-[#4b2e1b] shadow-sm' : 'text-[#7c553b]'
              }`}
          >
            മലയാളം
          </button>
        </div>

        {/* Audio, Settings & Treasury Quick Actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={isMl ? 'ക്രമീകരണങ്ങൾ' : 'Settings'}
            title={
              hardwareConnected
                ? `Connected (${hardwarePort ?? 'ESP32'})`
                : 'Physical device not connected'
            }
            className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#6e452b] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5" />
            <span
              className={`absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-white ${hardwareConnected ? 'bg-emerald-500' : 'bg-rose-400'
                }`}
            />
          </button>
          <button
            type="button"
            onClick={onOpenTreasury}
            aria-label={copy.treasuryTitle}
            className="relative min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-[#6e452b] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <BookOpen className="w-5 h-5" />
            {treasuryCount > 0 && (
              <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[#4b2e1b] text-[10px] font-extrabold flex items-center justify-center">
                {treasuryCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? copy.unmuteVoice : copy.muteVoice}
            className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-[#6e452b] hover:bg-white/70 transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-rose-600" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Talking Tom Character Area */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 pt-2 pb-1 relative">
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
          canBookmark={Boolean(activeMessageId)}
          isBookmarked={activeMessageId ? isMessageBookmarked(activeMessageId) : false}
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
          {SUGGESTION_CHIPS[language].map((chip) => (
            <button
              key={chip.label}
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
              placeholder={copy.typePlaceholder}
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
              <h2 className="text-lg font-extrabold text-[#4b2e1b]">{copy.historyTitle}</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleKidsMode}
                  className={`min-h-[38px] px-3 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${kidsMode
                    ? 'bg-amber-300/80 border-amber-400 text-[#4b2e1b]'
                    : 'bg-white border-[#ebd2bc] text-[#7a5035]'
                    }`}
                >
                  <Baby className="w-4 h-4" />
                  <span>{copy.kidsMode}</span>
                </button>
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
              <DailyReminderCard
                reminder={dailyReminder}
                loading={reminderLoading}
                error={reminderError}
                language={language}
                isBookmarked={isReminderBookmarked}
                onRefresh={onRefreshReminder}
                onListen={onListenReminder}
                onToggleBookmark={onToggleReminderBookmark}
              />

              <div className="space-y-2.5">
                {messages.length === 0 ? (
                  <p className="text-center text-sm font-semibold text-[#855c42] py-6 px-4">
                    {copy.emptyHistory}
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
