import type { Language, VibeyMood } from '../types';
import { SUGGESTION_CHIPS } from '../constants';

const replies: Record<Language, Array<{ text: string; mood: VibeyMood }>> = {
  en: [
    { text: '', mood: 'happy' },
    { text: 'A woodcutter dropped his axe into a river. A mysterious helper offered him a golden axe, then a silver one, but he refused both because neither was his. When his own iron axe was found, he accepted it. His honesty was rewarded. What would you have done?', mood: 'reading' },
    { text: 'A short dua for learning is: \u{631}\u{64e}\u{628}\u{650}\u{651} \u{632}\u{650}\u{62f}\u{652}\u{646}\u{650}\u{64a} \u{639}\u{650}\u{644}\u{652}\u{645}\u{64b}\u{627} \u{2014} Rabbi zidn\u{12b} \u{2bf}ilm\u{101}. It means, \u{201c}My Lord, increase me in knowledge.\u{201d} (Qur\u{2019}an 20:114)', mood: 'reading' },
    { text: 'Take one small good step today. The Qur\u{2019}an teaches that Allah does not allow the reward of those who do good to be lost (Qur\u{2019}an 9:120). Keep learning, be kind to yourself, and ask for help when you need it.', mood: 'smile' },
    { text: 'Before sleep, you can say: \u{628}\u{650}\u{627}\u{633}\u{652}\u{645}\u{650}\u{643}\u{64e} \u{627}\u{644}\u{644}\u{64e}\u{651}\u{647}\u{64f}\u{645}\u{64e}\u{651} \u{623}\u{64e}\u{645}\u{64f}\u{648}\u{62a}\u{64f} \u{648}\u{64e}\u{623}\u{64e}\u{62d}\u{652}\u{64a}\u{64e}\u{627} \u{2014} Bismika All\u{101}humma am\u{16b}tu wa a\u{1e25}y\u{101}. \u{201c}In Your name, O Allah, I die and I live.\u{201d} (Sahih al-Bukhari 6324)', mood: 'reading' },
  ],
  ml: [
    { text: '', mood: 'happy' },
    { text: '\u{d12}\u{d30}\u{d41} \u{d35}\u{d3f}\u{d31}\u{d15}\u{d41}\u{d35}\u{d46}\u{d1f}\u{d4d}\u{d1f}\u{d41}\u{d15}\u{d3e}\u{d30}\u{d28}\u{d4d}\u{d31}\u{d46} \u{d2e}\u{d34}\u{d41} \u{d2a}\u{d41}\u{d34}\u{d2f}\u{d3f}\u{d7d} \u{d35}\u{d40}\u{d23}\u{d41}. \u{d12}\u{d30}\u{d3e}\u{d7e} \u{d38}\u{d4d}\u{d35}\u{d7c}\u{d23}\u{d2e}\u{d34}\u{d41} \u{d15}\u{d3e}\u{d1f}\u{d4d}\u{d1f}\u{d3f}\u{d2f}\u{d2a}\u{d4d}\u{d2a}\u{d4b}\u{d7e} \u{d05}\u{d24}\u{d4d} \u{d24}\u{d28}\u{d4d}\u{d31}\u{d47}\u{d24}\u{d32}\u{d4d}\u{d32}\u{d46}\u{d28}\u{d4d}\u{d28}\u{d4d} \u{d2a}\u{d31}\u{d1e}\u{d4d}\u{d1e}\u{d4d} \u{d05}\u{d35}\u{d7b} \u{d28}\u{d3f}\u{d30}\u{d38}\u{d3f}\u{d1a}\u{d4d}\u{d1a}\u{d41}. \u{d35}\u{d46}\u{d33}\u{d4d}\u{d33}\u{d3f}\u{d2e}\u{d34}\u{d41}\u{d35}\u{d41}\u{d02} \u{d28}\u{d3f}\u{d30}\u{d38}\u{d3f}\u{d1a}\u{d4d}\u{d1a}\u{d41}. \u{d12}\u{d1f}\u{d41}\u{d35}\u{d3f}\u{d7d} \u{d38}\u{d4d}\u{d35}\u{d28}\u{d4d}\u{d24}\u{d02} \u{d07}\u{d30}\u{d41}\u{d2e}\u{d4d}\u{d2a}\u{d4d} \u{d2e}\u{d34}\u{d41} \u{d15}\u{d3f}\u{d1f}\u{d4d}\u{d1f}\u{d3f}\u{d2f}\u{d2a}\u{d4d}\u{d2a}\u{d4b}\u{d7e} \u{d38}\u{d28}\u{d4d}\u{d24}\u{d4b}\u{d37}\u{d24}\u{d4d}\u{d24}\u{d4b}\u{d1f}\u{d46} \u{d38}\u{d4d}\u{d35}\u{d40}\u{d15}\u{d30}\u{d3f}\u{d1a}\u{d4d}\u{d1a}\u{d41}. \u{d05}\u{d35}\u{d28}\u{d4d}\u{d31}\u{d46} \u{d38}\u{d24}\u{d4d}\u{d2f}\u{d38}\u{d28}\u{d4d}\u{d27}\u{d24}\u{d2f}\u{d4d}\u{d15}\u{d4d}\u{d15}\u{d4d} \u{d2a}\u{d4d}\u{d30}\u{d24}\u{d3f}\u{d2b}\u{d32}\u{d02} \u{d32}\u{d2d}\u{d3f}\u{d1a}\u{d4d}\u{d1a}\u{d41}. \u{d28}\u{d40}\u{d2f}\u{d3e}\u{d2f}\u{d3f}\u{d30}\u{d41}\u{d28}\u{d4d}\u{d28}\u{d46}\u{d19}\u{d4d}\u{d15}\u{d3f}\u{d7d} \u{d0e}\u{d28}\u{d4d}\u{d24}\u{d41} \u{d1a}\u{d46}\u{d2f}\u{d4d}\u{d2f}\u{d41}\u{d2e}\u{d3e}\u{d2f}\u{d3f}\u{d30}\u{d41}\u{d28}\u{d4d}\u{d28}\u{d41}?', mood: 'reading' },
    { text: '\u{d2a}\u{d20}\u{d28}\u{d24}\u{d4d}\u{d24}\u{d3f}\u{d28}\u{d41}\u{d33}\u{d4d}\u{d33} \u{d1a}\u{d46}\u{d31}\u{d3f}\u{d2f} \u{d26}\u{d41}\u{d06}: \u{631}\u{64e}\u{628}\u{650}\u{651} \u{632}\u{650}\u{62f}\u{652}\u{646}\u{650}\u{64a} \u{639}\u{650}\u{644}\u{652}\u{645}\u{64b}\u{627} \u{2014} \u{d31}\u{d2c}\u{d4d}\u{d2c}\u{d3f} \u{d38}\u{d3f}\u{d26}\u{d4d}\u{d28}\u{d40} \u{d07}\u{d7d}\u{d2e}\u{d3e}. \u{d05}\u{d7c}\u{d24}\u{d4d}\u{d25}\u{d02}: \u{201c}\u{d0e}\u{d28}\u{d4d}\u{d31}\u{d46} \u{d30}\u{d15}\u{d4d}\u{d37}\u{d3f}\u{d24}\u{d3e}\u{d35}\u{d47}, \u{d0e}\u{d28}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d4d} \u{d05}\u{d31}\u{d3f}\u{d35}\u{d4d} \u{d35}\u{d7c}\u{d27}\u{d3f}\u{d2a}\u{d4d}\u{d2a}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d47}\u{d23}\u{d2e}\u{d47}.\u{201d} (\u{d16}\u{d41}\u{d7c}\u{d06}\u{d7b} 20:114)', mood: 'reading' },
    { text: '\u{d07}\u{d28}\u{d4d}\u{d28}\u{d4d} \u{d12}\u{d30}\u{d41} \u{d1a}\u{d46}\u{d31}\u{d3f}\u{d2f} \u{d28}\u{d32}\u{d4d}\u{d32} \u{d15}\u{d3e}\u{d30}\u{d4d}\u{d2f}\u{d02} \u{d1a}\u{d46}\u{d2f}\u{d4d}\u{d2f}\u{d42}. \u{d28}\u{d28}\u{d4d}\u{d2e} \u{d1a}\u{d46}\u{d2f}\u{d4d}\u{d2f}\u{d41}\u{d28}\u{d4d}\u{d28}\u{d35}\u{d30}\u{d41}\u{d1f}\u{d46} \u{d2a}\u{d4d}\u{d30}\u{d24}\u{d3f}\u{d2b}\u{d32}\u{d02} \u{d05}\u{d32}\u{d4d}\u{d32}\u{d3e}\u{d39}\u{d41} \u{d28}\u{d37}\u{d4d}\u{d1f}\u{d2a}\u{d4d}\u{d2a}\u{d46}\u{d1f}\u{d41}\u{d24}\u{d4d}\u{d24}\u{d41}\u{d15}\u{d2f}\u{d3f}\u{d32}\u{d4d}\u{d32}\u{d46}\u{d28}\u{d4d}\u{d28}\u{d4d} \u{d16}\u{d41}\u{d7c}\u{d06}\u{d7b} \u{d2a}\u{d20}\u{d3f}\u{d2a}\u{d4d}\u{d2a}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d41}\u{d28}\u{d4d}\u{d28}\u{d41} (9:120). \u{d2a}\u{d20}\u{d28}\u{d02} \u{d24}\u{d41}\u{d1f}\u{d30}\u{d42}, \u{d38}\u{d4d}\u{d35}\u{d2f}\u{d02} \u{d15}\u{d30}\u{d41}\u{d23} \u{d15}\u{d3e}\u{d23}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d42}, \u{d06}\u{d35}\u{d36}\u{d4d}\u{d2f}\u{d2e}\u{d41}\u{d33}\u{d4d}\u{d33}\u{d2a}\u{d4d}\u{d2a}\u{d4b}\u{d7e} \u{d38}\u{d39}\u{d3e}\u{d2f}\u{d02} \u{d1a}\u{d4b}\u{d26}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d42}.', mood: 'smile' },
    { text: '\u{d09}\u{d31}\u{d19}\u{d4d}\u{d19}\u{d41}\u{d28}\u{d4d}\u{d28}\u{d24}\u{d3f}\u{d28}\u{d4d} \u{d2e}\u{d41}\u{d2e}\u{d4d}\u{d2a}\u{d4d} \u{d1a}\u{d4a}\u{d32}\u{d4d}\u{d32}\u{d3e}\u{d35}\u{d41}\u{d28}\u{d4d}\u{d28} \u{d26}\u{d41}\u{d06}: \u{628}\u{650}\u{627}\u{633}\u{652}\u{645}\u{650}\u{643}\u{64e} \u{627}\u{644}\u{644}\u{64e}\u{651}\u{647}\u{64f}\u{645}\u{64e}\u{651} \u{623}\u{64e}\u{645}\u{64f}\u{648}\u{62a}\u{64f} \u{648}\u{64e}\u{623}\u{64e}\u{62d}\u{652}\u{64a}\u{64e}\u{627} \u{2014} \u{d2c}\u{d3f}\u{d38}\u{d4d}\u{d2e}\u{d3f}\u{d15}\u{d32}\u{d4d}\u{d32}\u{d3e}\u{d39}\u{d41}\u{d2e}\u{d4d}\u{d2e} \u{d05}\u{d2e}\u{d42}\u{d24}\u{d41} \u{d35} \u{d05}\u{d39}\u{d4d}\u{200c}\u{d2f}\u{d3e}. \u{d05}\u{d7c}\u{d24}\u{d4d}\u{d25}\u{d02}: \u{201c}\u{d05}\u{d32}\u{d4d}\u{d32}\u{d3e}\u{d39}\u{d41}\u{d35}\u{d47}, \u{d28}\u{d3f}\u{d28}\u{d4d}\u{d31}\u{d46} \u{d28}\u{d3e}\u{d2e}\u{d24}\u{d4d}\u{d24}\u{d3f}\u{d7d} \u{d1e}\u{d3e}\u{d7b} \u{d2e}\u{d30}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d41}\u{d15}\u{d2f}\u{d41}\u{d02} \u{d1c}\u{d40}\u{d35}\u{d3f}\u{d15}\u{d4d}\u{d15}\u{d41}\u{d15}\u{d2f}\u{d41}\u{d02} \u{d1a}\u{d46}\u{d2f}\u{d4d}\u{d2f}\u{d41}\u{d28}\u{d4d}\u{d28}\u{d41}.\u{201d} (\u{d38}\u{d4d}\u{d35}\u{d39}\u{d40}\u{d39}\u{d41}\u{d7d} \u{d2c}\u{d41}\u{d16}\u{d3e}\u{d30}\u{d3f} 6324)', mood: 'reading' },
  ],
};

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/[!?.,\u{61f}\u{60c}]/gu, '').replace(/\s+/g, ' ');
}

const DEVELOPER_QUESTION_REGEX =
  /\b(who\s+(developed|created|made|built|programmed|coded|designed)\s+(you|vibey)|who\s+is\s+your\s+(developer|creator|maker|author)|your\s+developer)\b|നിന്നെ\s*(ആരാണ്|ആരാ)\s*(ഉണ്ടാക്കിയത്|നിർമ്മിച്ചത്|വികസിപ്പിച്ചത്|തയ്യാറാക്കിയത്)|നിന്റെ\s*(ഡെവലപ്പർ|സ്രഷ്ടാവ്)\s*ആര/i;

export function getLocalPresetAnswer(text: string, language: Language): { text: string; mood: VibeyMood } | null {
  const normalized = normalize(text);
  if (DEVELOPER_QUESTION_REGEX.test(normalized)) {
    return language === 'ml'
      ? { text: 'എന്നെ വികസിപ്പിച്ചത് sir. muhammed fizan ആണ്!', mood: 'happy' }
      : { text: 'I was developed by sir. muhammed fizan!', mood: 'happy' };
  }

  const prompts = SUGGESTION_CHIPS[language];
  const index = prompts.findIndex((item) => normalize(item.prompt) === normalized);
  if (index <= 0) return null;
  return replies[language][index] ?? null;
}

