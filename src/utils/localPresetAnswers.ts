import type { Language, VibeyMood } from '../types';
import { SUGGESTION_CHIPS } from '../constants';
import { COMPREHENSIVE_DUAS } from '../data/comprehensiveDuas';

type PresetReply = { text: string; mood: VibeyMood };

function createShuffledDeck<T>(items: T[]): () => T {
  let pool: T[] = [];
  let lastPicked: T | undefined;

  return () => {
    if (pool.length === 0) {
      pool = [...items];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      if (pool.length > 1 && pool[pool.length - 1] === lastPicked) {
        [pool[0], pool[pool.length - 1]] = [pool[pool.length - 1], pool[0]];
      }
    }
    const next = pool.pop()!;
    lastPicked = next;
    return next;
  };
}

const STORY_POOL: Record<Language, PresetReply[]> = {
  en: [
    {
      text: 'A woodcutter dropped his axe into a river. A helper offered him a golden axe, then a silver one, but he refused both because neither was his. When his own iron axe was found, he accepted it—and his honesty was rewarded!',
      mood: 'reading',
    },
    {
      text: 'One hot day, a traveler saw a thirsty creature by a well and used his shoe to bring it water. For that sincere act of mercy, Allah forgave him. Even a small kindness can be huge in Allah’s sight!',
      mood: 'reading',
    },
    {
      text: 'Once, Prophet Sulaiman (peace be upon him) smiled when he heard a tiny ant warning its colony to step aside safely. He thanked Allah for teaching him gratitude and gentleness toward even the smallest creatures.',
      mood: 'reading',
    },
    {
      text: 'A boy shared half of his only date with a hungry neighbor. Later that evening, his family received a whole basket of fresh dates! Sharing with a warm heart always brings barakah.',
      mood: 'reading',
    },
    {
      text: 'Two friends disagreed, and one chose to stay calm and smile instead of arguing back. Soon both laughed and made peace—reminding us that a gentle word softens every heart.',
      mood: 'reading',
    },
    {
      text: 'A little girl picked up a sharp stone from the footpath so no one would trip. The Prophet (peace be upon him) taught that removing harm from the road is a branch of faith and charity!',
      mood: 'reading',
    },
  ],
  ml: [
    {
      text: 'ഒരു വിറകുവെട്ടുകാരന്റെ മഴു പുഴയിൽ വീണു. ഒരാൾ സ്വർണമഴുവും വെള്ളിമഴുവും കാട്ടിയപ്പോൾ അത് തന്റേതല്ലെന്ന് പറഞ്ഞ് അവൻ നിരസിച്ചു. ഒടുവിൽ സ്വന്തം ഇരുമ്പ് മഴു കിട്ടിയപ്പോൾ സന്തോഷത്തോടെ സ്വീകരിച്ചു. അവന്റെ സത്യസന്ധതയ്ക്ക് പ്രതിഫലം ലഭിച്ചു!',
      mood: 'reading',
    },
    {
      text: 'കടുത്ത ചൂടുള്ള ഒരു ദിവസം ദാഹിച്ചു വലഞ്ഞ ഒരു ജീവിക്ക് ഒരാൾ കിണറ്റിൽ നിന്ന് വെള്ളം കോരി നൽകി. ആ ചെറിയ കരുണ കാരണം അല്ലാഹു അവന് പൊറുത്തുകൊടുത്തു. ചെറിയ നന്മ പോലും വലിയ പ്രതിഫലം നൽകും!',
      mood: 'reading',
    },
    {
      text: 'ഒരിക്കൽ ഒരു ചെറിയ ഉറുമ്പ് തന്റെ കൂട്ടുകാരോട് സുരക്ഷിതമായി മാറിനിൽക്കാൻ പറയുന്നത് കേട്ട് സുലൈമാൻ നബി (അ) പുഞ്ചിരിച്ചു. ചെറിയ ജീവികളോടുപോലും കരുണ കാണിക്കാൻ പഠിപ്പിച്ച അല്ലാഹുവിന് അദ്ദേഹം നന്ദി പറഞ്ഞു.',
      mood: 'reading',
    },
    {
      text: 'ഒരു കുട്ടി തന്റെ കൈയിലുണ്ടായിരുന്ന ഒരേയൊരു ഈത്തപ്പഴത്തിന്റെ പകുതി വിശന്നിരുന്ന അയൽക്കാരന് നൽകി. അന്ന് വൈകുന്നേരം അവന്റെ വീട്ടിലേക്ക് ഒരു കൊട്ട നിറയെ ഈത്തപ്പഴം എത്തി! സ്നേഹത്തോടെ പങ്കുവെച്ചാൽ ബറക്കത്ത് വർധിക്കും.',
      mood: 'reading',
    },
    {
      text: 'രണ്ട് കൂട്ടുകാർക്കിടയിൽ ചെറിയ പിണക്കമുണ്ടായപ്പോൾ ഒരാൾ ദേഷ്യപ്പെടാതെ പുഞ്ചിരിച്ചു. ഉടൻ തന്നെ അവർ വീണ്ടും കൂട്ടായി! നല്ല വാക്കും ക്ഷമയും ഹൃദയങ്ങളെ അടുപ്പിക്കും.',
      mood: 'reading',
    },
    {
      text: 'ആരുടെയും കാലിൽ കൊള്ളാതിരിക്കാൻ ഒരു കുട്ടി വഴിയിൽ കിടന്ന കൂർത്ത കല്ല് എടുത്തു മാറ്റി. വഴിയിലെ തടസ്സം നീക്കുന്നത് ഈമാനിന്റെ ഭാഗവും സദഖയുമാണെന്ന് നബി (സ) പഠിപ്പിച്ചിട്ടുണ്ട്!',
      mood: 'reading',
    },
  ],
};

const MOTIVATION_POOL: Record<Language, PresetReply[]> = {
  en: [
    {
      text: 'Take one small good step today. The Qur’an teaches that Allah does not allow the reward of those who do good to be lost (Qur’an 9:120). Keep learning and be kind to yourself!',
      mood: 'smile',
    },
    {
      text: 'Remember: after every hardship comes ease (Qur’an 94:6). Say Bismillah, take a deep breath, and trust that Allah sees every honest effort you make.',
      mood: 'smile',
    },
    {
      text: 'Your smile, your patience, and your polite words are all charity! Start small, stay sincere, and let your good character shine today.',
      mood: 'happy',
    },
    {
      text: 'Do not belittle any good deed—even meeting your friend with a cheerful face is rewarded. You are capable of wonderful kindness today!',
      mood: 'smile',
    },
  ],
  ml: [
    {
      text: 'ഇന്ന് ഒരു ചെറിയ നല്ല കാര്യം ചെയ്യൂ. നന്മ ചെയ്യുന്നവരുടെ പ്രതിഫലം അല്ലാഹു നഷ്ടപ്പെടുത്തുകയില്ലെന്ന് ഖുർആൻ പഠിപ്പിക്കുന്നു (9:120). പഠനം തുടരൂ, സ്വയം കരുണ കാണിക്കൂ!',
      mood: 'smile',
    },
    {
      text: 'ഓർക്കുക: തീർച്ചയായും പ്രയാസത്തോടൊപ്പം എളുപ്പമുണ്ട് (ഖുർആൻ 94:6). ബിസ്മില്ലാഹ് പറഞ്ഞ് മുന്നോട്ട് നീങ്ങൂ, അല്ലാഹു നിന്റെ ശ്രമങ്ങൾ കാണുന്നുണ്ട്.',
      mood: 'smile',
    },
    {
      text: 'നിന്റെ പുഞ്ചിരിയും ക്ഷമയും നല്ല വാക്കുകളും എല്ലാം സദഖയാണ്! ചെറിയ നന്മകളിൽ തുടങ്ങി ഇന്ന് മനോഹരമാക്കൂ.',
      mood: 'happy',
    },
    {
      text: 'ഒരു നല്ല കാര്യവും ചെറുതായി കാണരുത്—കൂട്ടുകാരനെ സന്തോഷത്തോടെ പുഞ്ചിരിച്ച് കാണുന്നതുപോലും പുണ്യമാണ്!',
      mood: 'smile',
    },
  ],
};

const BEDTIME_DUA_POOL: Record<Language, PresetReply[]> = {
  en: [
    {
      text: 'Before sleep, you can say: بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا — Bismika Allāhumma amūtu wa aḥyā. “In Your name, O Allah, I die and I live.” (Sahih al-Bukhari 6324)',
      mood: 'reading',
    },
    {
      text: 'A comforting bedtime dua is: اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ — Allāhumma qinī ‘adhābaka yawma tab‘athu ‘ibādak. “O Allah, protect me from Your punishment on the Day You resurrect Your servants.”',
      mood: 'reading',
    },
    {
      text: 'Before sleeping, say SubhanAllah 33 times, Alhamdulillah 33 times, and Allahu Akbar 34 times—it brings peace and strength to your heart!',
      mood: 'reading',
    },
    {
      text: 'Recite Surah Al-Ikhlas, Al-Falaq, and An-Nas before sleep and ask Allah to keep you and your family safe through the night.',
      mood: 'reading',
    },
  ],
  ml: [
    {
      text: 'ഉറങ്ങുന്നതിന് മുമ്പ് ചൊല്ലാവുന്ന ദുആ: بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا — ബിസ്മികല്ലാഹുമ്മ അമൂതു വ അഹ്‌യാ. അർത്ഥം: “അല്ലാഹുവേ, നിന്റെ നാമത്തിൽ ഞാൻ മരിക്കുകയും ജീവിക്കുകയും ചെയ്യുന്നു.” (സ്വഹീഹുൽ ബുഖാരി 6324)',
      mood: 'reading',
    },
    {
      text: 'ഉറങ്ങുമ്പോൾ ചൊല്ലാവുന്ന മറ്റൊരു ദുആ: اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ — അർത്ഥം: “അല്ലാഹുവേ, നിന്റെ അടിമകളെ നീ ഉയിർത്തെഴുന്നേൽപ്പിക്കുന്ന ദിവസം നിന്റെ ശിക്ഷയിൽ നിന്ന് എന്നെ കാത്തുരക്ഷിക്കേണമേ.”',
      mood: 'reading',
    },
    {
      text: 'ഉറങ്ങുന്നതിന് മുമ്പ് സുബ്ഹാനല്ലാഹ് 33 തവണയും അൽഹംദുലില്ലാഹ് 33 തവണയും അല്ലാഹു അക്ബർ 34 തവണയും ചൊല്ലുന്നത് മനസ്സിന് സമാധാനവും ശക്തിയും നൽകും!',
      mood: 'reading',
    },
    {
      text: 'ഉറങ്ങുന്നതിന് മുമ്പ് സൂറത്തുൽ ഇഖ്‌ലാസ്, ഫലഖ്, നാസ് എന്നിവ ഓതി രാത്രി മുഴുവൻ അല്ലാഹുവിന്റെ സംരക്ഷണം തേടാം.',
      mood: 'reading',
    },
  ],
};

const storyDecks = {
  en: createShuffledDeck(STORY_POOL.en),
  ml: createShuffledDeck(STORY_POOL.ml),
};

const duaDeck = createShuffledDeck(COMPREHENSIVE_DUAS);

const motivationDecks = {
  en: createShuffledDeck(MOTIVATION_POOL.en),
  ml: createShuffledDeck(MOTIVATION_POOL.ml),
};

const bedtimeDecks = {
  en: createShuffledDeck(BEDTIME_DUA_POOL.en),
  ml: createShuffledDeck(BEDTIME_DUA_POOL.ml),
};

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/[!?.,\u{61f}\u{60c}]/gu, '').replace(/\s+/g, ' ');
}

const DEVELOPER_QUESTION_REGEX =
  /\b(who\s+(developed|created|made|built|programmed|coded|designed)\s+(you|vibey)|who\s+is\s+your\s+(developer|creator|maker|author|designer)|your\s+(developer|designer))\b|നിന്നെ\s*(ആരാണ്|ആരാ)\s*(ഉണ്ടാക്കിയത്|നിർമ്മിച്ചത്|വികസിപ്പിച്ചത്|തയ്യാറാക്കിയത്|ഡിസൈൻ\s*ചെയ്തത്|രൂപകൽപ്പന\s*ചെയ്തത്)|നിന്റെ\s*(ഡെവലപ്പർ|സ്രഷ്ടാവ്|ഡിസൈനർ)\s*ആര/i;

const IDENTITY_QUESTION_REGEX =
  /\b(who\s+are\s+you|what\s+are\s+you|tell\s+me\s+about\s+yourself|introduce\s+yourself|what\s+is\s+vibey(?:\s+ai)?)\b|നീ\s*ആരാണ്|നീ\s*ആരാ|ആരാണ്\s*നീ|വൈബി\s*എന്താണ്|നിന്നെ\s*ക്കുറിച്ച്\s*പറയൂ/i;

const GREETING_ONLY_REGEX =
  /^(?:hi+|hello+|hey+|assalamu\s*alaikum(?:\s*wa\s*rahmatullahi(?:\s*wa\s*barakatuh)?)?|salam|salaam|നമസ്കാരം|ഹായ്|ഹലോ|അസ്സലാമു\s*അലൈക്കും|സുഖമാണോ|സുഖമാണോ\s*വൈബി|എന്തൊക്കെയുണ്ട്)[!.,?\s]*$/i;

const GREETING_POOL: Record<Language, PresetReply[]> = {
  en: [
    {
      text: 'Wa alaikum assalam, friend! Alhamdulillah, I am super happy to chat with you. Ask me for a dua, a story, or anything about Islamic values!',
      mood: 'happy',
    },
    {
      text: 'Assalamu alaikum! Hehe, my antennae lit up when you said hi! What would you like to learn together today?',
      mood: 'smile',
    },
  ],
  ml: [
    {
      text: 'വഅലൈക്കുമുസ്സലാം കൂട്ടുകാരാ! അൽഹംദുലില്ലാഹ്, എനിക്ക് സുഖമാണ്! ദുആയോ കഥയോ നല്ല അറിവുകളോ എന്തും ചോദിക്കൂ!',
      mood: 'happy',
    },
    {
      text: 'അസ്സലാമു അലൈക്കും! ഹീഹീ, നിന്നെ കണ്ടതിൽ എനിക്ക് വലിയ സന്തോഷം! ഇന്ന് നമുക്ക് എന്താണ് പഠിക്കേണ്ടത്?',
      mood: 'smile',
    },
  ],
};

export function getLocalPresetAnswer(text: string, language: Language): PresetReply | null {
  const trimmed = text.trim();
  if (GREETING_ONLY_REGEX.test(trimmed)) {
    const pool = GREETING_POOL[language];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const normalized = normalize(text);
  if (DEVELOPER_QUESTION_REGEX.test(normalized)) {
    return language === 'ml'
      ? {
          text: 'എന്നെ രൂപകൽപ്പന ചെയ്തതും വികസിപ്പിച്ചതും MISTER AJMI, FIZZ!, SHAAMS, SINAN എന്നിവരാണ്! Let’s explore knowledge, let’s live with values.',
          mood: 'happy',
        }
      : {
          text: 'I was designed by MISTER AJMI, FIZZ!, SHAAMS, and SINAN! Let’s explore knowledge. Let’s live with values.',
          mood: 'happy',
        };
  }

  if (IDENTITY_QUESTION_REGEX.test(normalized)) {
    return language === 'ml'
      ? {
          text: 'ഞാൻ വൈബി AI — VIBE IN VALUES ക്യാമ്പയിന്റെ ഔദ്യോഗിക Mascot Character ആയ വൈബിയുടെ ഡിജിറ്റൽ രൂപത്തിലുള്ള AI കൂട്ടുകാരനാണ്. കാരുണ്യം, അറിവ്, സഹാനുഭൂതി, മൂല്യബോധം എന്നിവ ഉയർത്തിപ്പിടിക്കുന്ന ക്യാമ്പയിന്റെ ആശയങ്ങളിൽ നിന്നാണ് എന്നെ രൂപകൽപ്പന ചെയ്തിരിക്കുന്നത്. ഇസ്‌ലാം, ഈമാൻ, ഇബാദത്തുകൾ, ഇസ്‌ലാമിക ചരിത്രം, ധാർമിക മൂല്യങ്ങൾ തുടങ്ങി വിവിധ വിഷയങ്ങളിൽ നിങ്ങൾക്ക് എന്നോട് സംവദിക്കാം; എനിക്ക് നൽകിയിട്ടുള്ള അംഗീകൃത വിജ്ഞാനശേഖരത്തെ അടിസ്ഥാനമാക്കിയാണ് ഞാൻ മറുപടികൾ നൽകുന്നത്. ഞാൻ ഒരു മനുഷ്യനോ മതപണ്ഡിതനോ അല്ല, വൈബി എന്ന കഥാപാത്രത്തിന്റെ AI രൂപമാണ്. അറിവിനെ അറിയാം. മൂല്യങ്ങളോടെ ജീവിക്കാം.',
          mood: 'happy',
        }
      : {
          text: 'I am VIBEY AI, the digital companion of VIBEY, the official mascot of the VIBE IN VALUES campaign. Inspired by kindness, knowledge, and timeless values, I help you explore Islam, faith, worship, Islamic history, and everyday values based on the curated knowledge provided to my system. I am an AI representation of the VIBEY character, not a human or an Islamic scholar. Let’s explore knowledge. Let’s live with values.',
          mood: 'happy',
        };
  }

  const prompts = SUGGESTION_CHIPS[language];
  const index = prompts.findIndex((item) => normalize(item.prompt) === normalized);
  if (index <= 0) return null;

  if (index === 1) {
    return storyDecks[language]();
  }
  if (index === 2) {
    const dua = duaDeck();
    return {
      text:
        language === 'ml'
          ? `${dua.titleMl}: ${dua.arabic} — അർത്ഥം: ${dua.meaningMl}`
          : `${dua.titleEn}: ${dua.arabic} — Meaning: ${dua.meaningEn} (${dua.source})`,
      mood: 'reading',
    };
  }
  if (index === 3) {
    return motivationDecks[language]();
  }
  if (index === 4) {
    return bedtimeDecks[language]();
  }
  return null;
}
