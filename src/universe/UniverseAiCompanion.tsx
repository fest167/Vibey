import { useState, type FormEvent } from 'react';
import { Send, Sparkles, Volume2, X } from 'lucide-react';
import type { Language, VibeyMood } from '../types';
import { UNIVERSE_WORLDS, type WorldMission } from './universeData';
import type { WorldId } from '../types';

interface AiMessage {
  id: string;
  role: 'user' | 'vibey';
  text: string;
  lang: Language;
}

interface UniverseAiCompanionProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  worldId: WorldId;
  activeMission: WorldMission | null;
  onSpeak: (text: string, lang: Language, mood?: VibeyMood, happy?: boolean) => void;
}

export function UniverseAiCompanion({
  open,
  onClose,
  language,
  worldId,
  activeMission,
  onSpeak,
}: UniverseAiCompanionProps) {
  const isMl = language === 'ml';
  const world = UNIVERSE_WORLDS[worldId];
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AiMessage[]>(() => [
    {
      id: 'init',
      role: 'vibey',
      lang: language,
      text: isMl
        ? `ഹീഹീ! ഞാൻ വൈബി AI ആണ്! ഇപ്പോൾ നമ്മൾ ${world.titleMl}-ൽ ആണ്. ദൗത്യങ്ങളെക്കുറിച്ചോ ഇസ്‌ലാമിക മൂല്യങ്ങളെക്കുറിച്ചോ എന്തും ചോദിക്കൂ!`
        : `Hehe! I am VIBEY AI! We are currently exploring ${world.titleEn}. Ask me for hints, mission explanations, or Islamic values!`,
    },
  ]);

  if (!open) return null;

  const sendPrompt = async (promptText: string) => {
    const raw = promptText.trim();
    if (!raw || loading) return;

    const userMsg: AiMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      lang: language,
      text: raw,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const contextPrefix = activeMission
      ? `[VIBEY UNIVERSE Context · World: ${world.titleEn} | Active Mission: ${activeMission.titleEn} — ${activeMission.promptEn}. Never invent religious references; rely on curated Islamic knowledge.]\n`
      : `[VIBEY UNIVERSE Context · World: ${world.titleEn}. Guide the player warmly and never invent religious references.]\n`;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `${contextPrefix}${raw}`,
          language: 'auto',
          fallbackLanguage: language,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        detectedLanguage?: Language;
        mood?: VibeyMood;
        error?: string;
      };
      const replyText =
        data.reply ||
        data.error ||
        (isMl ? 'ഇപ്പോൾ കണക്ട് ചെയ്യാൻ കഴിഞ്ഞില്ല.' : 'Could not connect right now.');
      const replyLang: Language =
        data.detectedLanguage === 'ml' ? 'ml' : data.detectedLanguage === 'en' ? 'en' : language;

      setMessages((prev) => [
        ...prev,
        { id: `v_${Date.now()}`, role: 'vibey', lang: replyLang, text: replyText },
      ]);
      onSpeak(replyText, replyLang, data.mood || 'smile', false);
    } catch {
      const errText = isMl
        ? 'ക്ഷമിക്കണം, നെറ്റ്‌വർക്ക് പ്രശ്നം കാരണം മറുപടി ലഭിച്ചില്ല.'
        : 'Oops, could not reach the AI companion right now.';
      setMessages((prev) => [
        ...prev,
        { id: `e_${Date.now()}`, role: 'vibey', lang: language, text: errText },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="absolute bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-[#fffaf3]/95 backdrop-blur-md border border-amber-200 shadow-2xl overflow-hidden flex flex-col max-h-[68%] text-[#4b2e1b]">
      <div className="px-4 py-3 bg-gradient-to-r from-amber-200/80 to-orange-100 border-b border-amber-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src="/assets/vibey/happy.png"
            alt="VIBEY AI"
            className="w-7 h-7 rounded-full bg-white border border-amber-300 object-contain"
          />
          <div>
            <p className="text-xs font-extrabold">VIBEY AI Companion</p>
            <p className="text-[10px] font-bold text-[#7c553b]">
              {isMl ? world.titleMl : world.titleEn}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Companion"
          className="p-1.5 rounded-full hover:bg-white/70 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs font-semibold leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#6e452b] text-white rounded-br-sm'
                  : 'bg-white border border-[#edd4bc] text-[#4b2e1b] rounded-bl-sm'
              }`}
            >
              <p>{m.text}</p>
              {m.role === 'vibey' && (
                <button
                  type="button"
                  onClick={() => onSpeak(m.text, m.lang, 'smile', false)}
                  className="mt-1 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#9a5b25] cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>{isMl ? 'കേൾക്കൂ' : 'Listen'}</span>
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-[11px] font-bold text-[#8b6246] flex items-center gap-1.5 px-2">
            <Sparkles className="w-3.5 h-3.5 animate-spin text-amber-500" />
            <span>{isMl ? 'വൈബി ചിന്തിക്കുന്നു...' : 'Vibey is thinking...'}</span>
          </div>
        )}
      </div>

      {/* Quick contextual buttons */}
      <div className="px-3 pb-2 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() =>
            void sendPrompt(
              isMl
                ? 'ഈ ലോകത്തിലെ ദൗത്യത്തിന് ഒരു ചെറിയ സഹായം തരാമോ?'
                : 'Give me a helpful hint for this world and mission!'
            )
          }
          className="shrink-0 px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-[10px] font-extrabold cursor-pointer"
        >
          {isMl ? '💡 Hint തരൂ' : '💡 Mission Hint'}
        </button>
        <button
          type="button"
          onClick={() =>
            void sendPrompt(
              isMl
                ? 'ഈ ലോകത്തിന്റെ പ്രധാന മൂല്യം ലളിതമായി വിശദീകരിക്കാമോ?'
                : 'Explain the key Islamic value behind this world!'
            )
          }
          className="shrink-0 px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-[10px] font-extrabold cursor-pointer"
        >
          {isMl ? '✨ മൂല്യം പഠിപ്പിക്കൂ' : '✨ Explain Value'}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-2.5 border-t border-[#edd4bc] flex items-center gap-1.5 bg-white">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isMl ? 'ഇംഗ്ലീഷിലോ മലയാളത്തിലോ ചോദിക്കൂ...' : 'Ask in English or Malayalam...'}
          className="flex-1 min-w-0 px-3 py-1.5 rounded-full bg-amber-50/60 border border-[#e6ccb3] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-2 rounded-full bg-[#6e452b] text-white disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
