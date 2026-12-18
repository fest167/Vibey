import type { Language, VibeyMood } from './types';

export const VIBEY_SPRITES: Record<VibeyMood, string> = {
  main: '/assets/vibey/main.png',
  standing: '/assets/vibey/standing.png',
  listening: '/assets/vibey/listening.png',
  happy: '/assets/vibey/happy.png',
  surprised: '/assets/vibey/surprised.png',
  wink: '/assets/vibey/wink.png',
  sad: '/assets/vibey/sad.png',
  smile: '/assets/vibey/smile.png',
  reading: '/assets/vibey/reading.png',
  cozy: '/assets/vibey/cozy.png',
  sleeping: '/assets/vibey/sleeping.png',
};

export const BUST_MOODS = new Set<VibeyMood>(['happy', 'surprised', 'wink', 'sad', 'smile']);

export const SUGGESTION_CHIPS: Record<Language, Array<{ label: string; prompt: string }>> = {
  en: [
    { label: '✨ Cute Voice!', prompt: 'Say something super cute!' },
    { label: 'Tell me a short story', prompt: 'Tell me a short, heartwarming Islamic story.' },
    { label: 'Teach me a dua', prompt: 'Teach me a short, useful daily dua with its meaning.' },
    { label: 'Motivate me', prompt: 'Give me some kind, Islamic encouragement to brighten my day.' },
    { label: 'Bedtime dua', prompt: 'Teach me a short, easy dua to say before sleeping.' },
  ],
  ml: [
    { label: '✨ മധുരശബ്ദം!', prompt: 'എന്തെങ്കിലും സ്നേഹത്തോടെ മധുരമായി പറയൂ!' },
    { label: 'ഒരു കഥ പറയൂ', prompt: 'എനിക്ക് നല്ലൊരു ചെറിയ ഇസ്ലാമിക കഥ പറഞ്ഞു തരാമോ?' },
    { label: 'ഒരു ദുആ പഠിപ്പിക്കൂ', prompt: 'എനിക്ക് ദിവസവും ചൊല്ലാൻ പറ്റുന്ന ഒരു ചെറിയ ദുആയും അതിന്റെ അർത്ഥവും പറഞ്ഞു തരാമോ?' },
    { label: 'നല്ലൊരു പ്രചോദനം തരൂ', prompt: 'എന്റെ ദിവസം സന്തോഷകരമാക്കാൻ നല്ലൊരു ഇസ്ലാമിക ഉപദേശം തരാമോ?' },
    { label: 'ഉറങ്ങാനുള്ള ദുആ', prompt: 'ഉറങ്ങുന്നതിന് മുമ്പ് ചൊല്ലാനുള്ള ചെറിയ ദുആ പറഞ്ഞു തരാമോ?' },
  ],
};

export interface PokeLine {
  text: string;
  mood: VibeyMood;
  audioUrl?: string;
}

export const CUTE_VOICE_LINES: Record<Language, Array<{ text: string; mood: VibeyMood }>> = {
  en: [
    {
      text: 'Hehe! Assalamu alaikum, friend! Alhamdulillah, you make my antennae glow so bright! ✨',
      mood: 'happy',
    },
    {
      text: 'Boop-boop! Sending you a big fluffy hug and lots of barakah today! 😊',
      mood: 'smile',
    },
    {
      text: 'Yay! Remember to smile — it is a sunnah and it looks super cute on you! 🌟',
      mood: 'wink',
    },
    {
      text: 'SubhanAllah! Every little act of kindness makes the whole world sparkle! 💛',
      mood: 'happy',
    },
  ],
  ml: [
    {
      text: 'ഹീഹീ! അസ്സലാമു അലൈക്കും കൂട്ടുകാരാ! അൽഹംദുലില്ലാഹ്, നിന്നെ കാണുമ്പോൾ എന്റെ ആന്റിനകൾ തിളങ്ങുന്നു! ✨',
      mood: 'happy',
    },
    {
      text: 'ബൂപ് ബൂപ്! നിനക്കൊരു കുഞ്ഞു സ്നേഹപ്പുഞ്ചിരിയും നിറയെ ബറക്കത്തും നേരുന്നു! 😊',
      mood: 'smile',
    },
    {
      text: 'ഹായ്! എപ്പോഴും സന്തോഷത്തോടെ പുഞ്ചിരിക്കണേ, അത് വലിയൊരു നന്മയാണ്! 🌟',
      mood: 'wink',
    },
    {
      text: 'സുബ്ഹാനല്ലാഹ്! നമ്മുടെ ചെറിയ നന്മകൾ പോലും ലോകത്തെ മനോഹരമാക്കും! 💛',
      mood: 'happy',
    },
  ],
};

export const POKE_LINES: Record<Language, PokeLine[]> = {
  en: [
    { text: 'Hehe! That tickles my fluffy tummy!', mood: 'happy' },
    { text: 'Boop! My antennae went ding-dong!', mood: 'surprised' },
    { text: 'Hey there, buddy! Did you just poke my tummy?', mood: 'wink' },
    { text: 'Haha! Alhamdulillah, I am super ticklish today!', mood: 'happy' },
  ],
  ml: [
    { text: 'ഹീഹീ! അയ്യോ ഇക്കിളിയാകുന്നു, മാഷാഅല്ലാഹ്! ✨', mood: 'wink' },
    { text: 'ഹഹ! എന്റെ പഞ്ഞിക്കെട്ട് വയറ്റിൽ ഇക്കിളിയാകുന്നു!', mood: 'happy' },
    { text: 'ബൂപ്! എന്റെ ആന്റിനകൾ മിന്നിപ്പോയി!', mood: 'surprised' },
    { text: 'കൂട്ടുകാരാ, ഇതാ നിനക്കൊരു കുഞ്ഞു പുഞ്ചിരി! 😊', mood: 'smile' },
    { text: 'ഹീഹീ! അൽഹംദുലില്ലാഹ്, എനിക്ക് ഭയങ്കര ഇക്കിളിയാ!', mood: 'happy' },
  ],
};

export const WAKE_LINES: Record<Language, string> = {
  en: 'Yawn... I am wide awake and ready to chat!',
  ml: 'ഹായ്... ഞാൻ ഉണർന്നു, നമുക്ക് സംസാരിക്കാം!',
};

export const THANK_YOU_REGEX =
  /\b(thanks|thank you|jazak|jazakallah|shukran|love you|cute|sweet|good boy|awesome|amazing|nice|wonderful|mashallah|barakallah)\b|നന്ദി|അടിപൊളി|ഇഷ്ടമായി|സ്നേഹം/i;

export const UI_COPY: Record<
  Language,
  {
    brandName: string;
    subtitle: string;
    micTapToTalk: string;
    micListening: string;
    micHearing: string;
    micTranscribing: string;
    micNoSpeech: string;
    micUnavailable: string;
    typePlaceholder: string;
    sendMessage: string;
    kidsMode: string;
    muted: string;
    voiceOn: string;
    muteVoice: string;
    unmuteVoice: string;
    unmuteToListen: string;
    historyTitle: string;
    messageSingular: string;
    messagePlural: string;
    dailyReminderTitle: string;
    topicLabels: Record<'dua' | 'kindness' | 'gratitude', string>;
    clearChat: string;
    emptyHistory: string;
    tapToWake: string;
    tapVibey: string;
    closeLabel: string;
    replay: string;
    newReminder: string;
    micDeniedError: string;
    offlineError: string;
    noMlVoiceNote: string;
    welcomeGreeting: string;
    treasuryTitle: string;
    treasurySubtitle: string;
    treasuryEmpty: string;
    treasuryAll: string;
    treasuryDuas: string;
    treasuryStories: string;
    treasuryReminders: string;
    saveBookmark: string;
    savedBookmark: string;
    removeBookmark: string;
  }
> = {
  en: {
    brandName: 'Vibey',
    subtitle: 'Your friendly talking companion',
    micTapToTalk: 'Tap to talk',
    micListening: 'Listening... speak now (tap to stop)',
    micHearing: 'Hearing you... tap mic when done',
    micTranscribing: 'Understanding your voice...',
    micNoSpeech: "I didn't hear anything — tap the mic and speak clearly, or type below!",
    micUnavailable: 'Type-only mode (voice input unavailable)',
    typePlaceholder: 'Type a message to Vibey...',
    sendMessage: 'Send message',
    kidsMode: 'Kids mode',
    muted: 'Muted',
    voiceOn: 'Voice on',
    muteVoice: 'Mute voice',
    unmuteVoice: 'Unmute voice',
    unmuteToListen: 'Unmute to listen',
    historyTitle: 'Chat History',
    messageSingular: 'message',
    messagePlural: 'messages',
    dailyReminderTitle: 'Daily Reminder',
    topicLabels: {
      dua: 'Dua',
      kindness: 'Kindness',
      gratitude: 'Gratitude',
    },
    clearChat: 'Clear chat',
    emptyHistory: 'Tap a suggestion chip or the mic to start chatting with Vibey.',
    tapToWake: 'Tap Vibey to wake up',
    tapVibey: 'Tap Vibey',
    closeLabel: 'Close',
    replay: 'Listen again',
    newReminder: 'Refresh',
    micDeniedError: "Oops, I couldn't hear you! Please allow microphone access or type below.",
    offlineError: "Oops, I couldn't reach the clouds right now. Let's try again in a moment!",
    noMlVoiceNote: 'Malayalam voice is not installed on this device, so you can read along here.',
    welcomeGreeting: 'Assalamu alaikum! Tap the mic or type below — I love chatting with you!',
    treasuryTitle: 'Treasury',
    treasurySubtitle: 'Your bookmarked duas, bedtime stories & reminders',
    treasuryEmpty: 'Tap the bookmark icon on any dua, story, or daily reminder from Vibey to keep it safe here.',
    treasuryAll: 'All',
    treasuryDuas: 'Duas',
    treasuryStories: 'Stories',
    treasuryReminders: 'Reminders',
    saveBookmark: 'Save',
    savedBookmark: 'Saved',
    removeBookmark: 'Remove',
  },
  ml: {
    brandName: 'vibey',
    subtitle: 'നിങ്ങളുടെ സ്നേഹമുള്ള കൂട്ടുകാരൻ',
    micTapToTalk: 'സംസാരിക്കാൻ തൊടൂ',
    micListening: 'കേൾക്കുന്നു... സംസാരിക്കൂ (നിർത്താൻ തൊടൂ)',
    micHearing: 'കേൾക്കുന്നുണ്ട്... തീർന്നാൽ മൈക്കിൽ തൊടൂ',
    micTranscribing: 'നിങ്ങൾ പറഞ്ഞത് മനസ്സിലാക്കുന്നു...',
    micNoSpeech: 'ഒന്നും കേട്ടില്ലല്ലോ — മൈക്കിൽ തൊട്ട് വ്യക്തമായി സംസാരിക്കൂ അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യൂ!',
    micUnavailable: 'ടൈപ്പ് ചെയ്യാം (മൈക്ക് ലഭ്യമല്ല)',
    typePlaceholder: 'vibeyയോട് ടൈപ്പ് ചെയ്യൂ...',
    sendMessage: 'സന്ദേശം അയയ്ക്കൂ',
    kidsMode: 'കുട്ടികളുടെ മോഡ്',
    muted: 'നിശബ്ദം',
    voiceOn: 'ശബ്ദം ഓൺ',
    muteVoice: 'ശബ്ദം ഓഫാക്കൂ',
    unmuteVoice: 'ശബ്ദം ഓണാക്കൂ',
    unmuteToListen: 'കേൾക്കാൻ ശബ്ദം ഓൺ ചെയ്യൂ',
    historyTitle: 'സംഭാഷണ ചരിത്രം',
    messageSingular: 'സന്ദേശം',
    messagePlural: 'സന്ദേശങ്ങൾ',
    dailyReminderTitle: 'ഇന്നത്തെ നല്ല വചനം',
    topicLabels: {
      dua: 'ദുആ',
      kindness: 'ദയ',
      gratitude: 'നന്ദി',
    },
    clearChat: 'മായ്ക്കുക',
    emptyHistory: 'സംസാരിക്കാൻ മൈക്കിൽ തൊടുകയോ താഴെ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ.',
    tapToWake: 'ഉണർത്താൻ vibeyയെ തൊടൂ',
    tapVibey: 'vibeyയെ തൊടൂ',
    closeLabel: 'അടയ്ക്കുക',
    replay: 'വീണ്ടും കേൾക്കാം',
    newReminder: 'പുതുക്കുക',
    micDeniedError: 'അയ്യോ, എനിക്ക് കേൾക്കാൻ കഴിഞ്ഞില്ല! മൈക്ക് അനുവദിക്കൂ അല്ലെങ്കിൽ താഴെ ടൈപ്പ് ചെയ്യൂ.',
    offlineError: 'അയ്യോ, ഇപ്പോൾ കണക്ട് ചെയ്യാൻ പറ്റിയില്ല. ഒന്ന് കൂടി ശ്രമിക്കാമോ?',
    noMlVoiceNote: 'ഈ ഉപകരണത്തിൽ മലയാളം ശബ്ദം ലഭ്യമല്ലാത്തതിനാൽ സന്ദേശം ഇവിടെ വായിക്കാം.',
    welcomeGreeting: 'അസ്സലാമു അലൈക്കും! മൈക്കിൽ തൊട്ടോ ടൈപ്പ് ചെയ്തോ എന്നോട് സംസാരിക്കൂ!',
    treasuryTitle: 'നിധിശേഖരം',
    treasurySubtitle: 'സൂക്ഷിച്ച ദുആകളും കഥകളും നല്ല വചനങ്ങളും',
    treasuryEmpty: 'vibey പറയുന്ന ഇഷ്ടപ്പെട്ട ദുആകളും കഥകളും ദിനസന്ദേശങ്ങളും ബുക്ക്മാർക്ക് ചെയ്താൽ ഇവിടെ കാണാം.',
    treasuryAll: 'എല്ലാം',
    treasuryDuas: 'ദുആകൾ',
    treasuryStories: 'കഥകൾ',
    treasuryReminders: 'സന്ദേശങ്ങൾ',
    saveBookmark: 'സൂക്ഷിക്കുക',
    savedBookmark: 'സൂക്ഷിച്ചു',
    removeBookmark: 'നീക്കം ചെയ്യുക',
  },
};
