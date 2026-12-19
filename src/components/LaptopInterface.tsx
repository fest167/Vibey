import { useEffect, useRef } from 'react';
import {
  Baby,
  BookOpen,
  Bookmark,
  Mic,
  MicOff,
  Send,
  Settings,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ChatMessage, DailyReminder, Language, VibeyMood, VibeyState } from '../types';
import { SUGGESTION_CHIPS, UI_COPY } from '../constants';
import { VibeyStage } from './VibeyStage';
import { DailyReminderCard } from './DailyReminderCard';

interface LaptopInterfaceProps {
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

export function LaptopInterface({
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
}: LaptopInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const copy = UI_COPY[language];
  const isListening = vibeyState === 'listening';
  const isThinking = vibeyState === 'thinking';
  const isMl = language === 'ml';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, isThinking]);

  return (
    <div className="hidden lg:flex flex-col h-[100dvh] w-full overflow-hidden">
      {/* Clean Desktop Header */}
      <header className="shrink-0 h-16 px-5 xl:px-8 border-b border-[#edd4bc]/80 bg-white/55 backdrop-blur-md flex items-center justify-between gap-4 xl:gap-8">
        <div className="flex items-center shrink-0">
          <span className="text-2xl font-extrabold tracking-tight text-[#4b2e1b] whitespace-nowrap">
            {copy.brandName}
          </span>
        </div>

        {/* Center Language Switch + Mode Controls */}
        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label={isMl ? 'ഭാഷ' : 'Language'}
            className="flex items-center p-1 rounded-full bg-[#f1decb] border border-[#e6ccb3]"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-4 py-1.5 text-xs font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${language === 'en'
                ? 'bg-white text-[#4b2e1b] shadow-sm'
                : 'text-[#7c553b] hover:text-[#4b2e1b]'
                }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('ml')}
              className={`px-4 py-1.5 text-xs font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${language === 'ml'
                ? 'bg-white text-[#4b2e1b] shadow-sm'
                : 'text-[#7c553b] hover:text-[#4b2e1b]'
                }`}
            >
              മലയാളം
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleKidsMode}
            className={`px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${kidsMode
              ? 'bg-amber-300/80 border-amber-400 text-[#4b2e1b]'
              : 'bg-white/80 border-[#e6ccb3] text-[#7a5035] hover:bg-white'
              }`}
          >
            <Baby className="w-4 h-4" />
            <span>{copy.kidsMode}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? copy.unmuteVoice : copy.muteVoice}
            className="px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 bg-white/80 border border-[#e6ccb3] text-[#6e452b] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-600" />
                <span>{copy.muted}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>{copy.voiceOn}</span>
              </>
            )}
          </button>
        </div>

        {/* Right Primary Actions: Settings (with Physical Device Status) + Treasury + Clear Chat */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            title={
              hardwareConnected
                ? `Physical Vibey connected on ${hardwarePort || 'USB'}`
                : 'Physical Vibey not connected — click to connect'
            }
            className={`px-3.5 py-2 rounded-full border text-xs font-extrabold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${hardwareConnected
              ? 'bg-emerald-50/95 hover:bg-emerald-100 border-emerald-300 text-emerald-900'
              : 'bg-white/80 hover:bg-white border-[#e6ccb3] text-[#613f29]'
              }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${hardwareConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-400'
                }`}
            />
            <Settings className="w-3.5 h-3.5" />
            <span>
              {isMl
                ? hardwareConnected
                  ? `കണക്റ്റഡ് (${hardwarePort ?? 'ESP32'})`
                  : 'സെറ്റിംഗ്സ്'
                : hardwareConnected
                  ? `Connected (${hardwarePort ?? 'ESP32'})`
                  : 'Settings'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenTreasury}
            className="px-4 py-2 rounded-full bg-amber-100/90 hover:bg-amber-200/80 border border-amber-300/70 text-xs font-extrabold text-[#5c3a24] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-700" />
            <span>{copy.treasuryTitle}</span>
            {treasuryCount > 0 && (
              <span className="tabular-nums text-[#8b4f18]">· {treasuryCount}</span>
            )}
          </button>

          <button
            type="button"
            onClick={onClearChat}
            disabled={messages.length === 0}
            className="px-3.5 py-2 rounded-full bg-white/80 hover:bg-rose-50 border border-[#e6ccb3] text-xs font-extrabold text-[#7a5035] hover:text-rose-700 flex items-center gap-1.5 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{copy.clearChat}</span>
          </button>
        </div>
      </header>

      {/* Two-Column Laptop Companion Studio */}
      <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto grid grid-cols-12 gap-5 xl:gap-7 px-5 xl:px-8 py-4 xl:py-5">
        {/* Left 7 Cols: Interactive Vibey Hero Stage + Mic & Text Dock */}
        <section className="col-span-7 flex flex-col justify-between rounded-3xl bg-white/45 backdrop-blur-md border border-[#efd7c0] p-4 xl:p-6 shadow-[0_14px_38px_rgba(92,58,36,0.06)] min-h-0">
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
              canBookmark={Boolean(activeMessageId)}
              isBookmarked={activeMessageId ? isMessageBookmarked(activeMessageId) : false}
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
          <div className="shrink-0 pt-3 space-y-3">
            {/* Suggestion Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {SUGGESTION_CHIPS[language].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={isThinking}
                  onClick={() => onSendMessage(chip.prompt)}
                  className="px-3.5 py-1.5 rounded-full bg-white/85 hover:bg-white border border-[#ebd2bc] text-xs font-bold text-[#613f29] shadow-xs hover:shadow-sm transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Mic + Text Input Row */}
            <div className="flex items-center gap-3">
              {micSupported ? (
                <div className="relative flex items-center justify-center shrink-0">
                  {isListening && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute w-14 h-14 rounded-full bg-amber-400/45 anim-mic-ripple-1 pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute w-14 h-14 rounded-full bg-amber-300/40 anim-mic-ripple-2 pointer-events-none"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onToggleMic}
                    disabled={isThinking}
                    aria-label={isListening ? copy.micListening : copy.micTapToTalk}
                    title={isListening ? copy.micListening : copy.micTapToTalk}
                    className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_22px_rgba(217,119,6,0.3)] transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${isListening
                      ? 'bg-gradient-to-br from-rose-500 to-amber-500 text-white ring-4 ring-amber-200'
                      : 'bg-gradient-to-br from-[#fde047] via-[#facc15] to-[#f59e0b] text-[#4b2e1b] ring-4 ring-white/90 hover:brightness-105'
                      }`}
                  >
                    {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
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
                className="flex-1 flex items-center gap-2 bg-white/95 rounded-full border border-[#e8ceb7] pl-5 pr-2 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-amber-300"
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
                  className="min-w-[42px] min-h-[42px] rounded-full bg-[#6e452b] hover:bg-[#57351f] text-white flex items-center justify-center disabled:opacity-35 active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Right 5 Cols: Daily Reminder + Live Conversation Log */}
        <aside className="col-span-5 flex flex-col gap-3.5 xl:gap-4 min-h-0 overflow-y-auto vibey-scroll pr-0.5">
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

          <section className="flex-1 min-h-[210px] flex flex-col rounded-3xl bg-white/75 backdrop-blur-md border border-[#efd7c0] shadow-[0_8px_24px_rgba(92,58,36,0.05)] overflow-hidden">
            <div className="shrink-0 px-5 py-3.5 border-b border-[#f0dcc9] flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#4b2e1b]">{copy.historyTitle}</h2>
              <span className="text-xs font-semibold text-[#8c6246] tabular-nums">
                {messages.length} {messages.length === 1 ? copy.messageSingular : copy.messagePlural}
              </span>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto vibey-scroll p-5 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center px-6">
                  <p className="text-sm font-semibold text-[#855c42] leading-relaxed">
                    {copy.emptyHistory}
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
