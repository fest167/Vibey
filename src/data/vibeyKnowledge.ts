import type { Language, TreasuryItem } from '../types';
import { COMPREHENSIVE_DUAS } from './comprehensiveDuas';

function readableText(value: string): string {
  const cp1252: Record<number, number> = {
    0x20ac: 0x80,
    0x201a: 0x82,
    0x0192: 0x83,
    0x201e: 0x84,
    0x2026: 0x85,
    0x2020: 0x86,
    0x2021: 0x87,
    0x02c6: 0x88,
    0x2030: 0x89,
    0x0160: 0x8a,
    0x2039: 0x8b,
    0x0152: 0x8c,
    0x017d: 0x8e,
    0x2018: 0x91,
    0x2019: 0x92,
    0x201c: 0x93,
    0x201d: 0x94,
    0x2022: 0x95,
    0x2013: 0x96,
    0x2014: 0x97,
    0x02dc: 0x98,
    0x2122: 0x99,
    0x0161: 0x9a,
    0x203a: 0x9b,
    0x0153: 0x9c,
    0x017e: 0x9e,
    0x0178: 0x9f,
  };
  try {
    const bytes = Array.from(value, (char) => {
      const n = char.codePointAt(0)!;
      if (n <= 255) return n;
      if (cp1252[n] !== undefined) return cp1252[n];
      throw new Error();
    });
    return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return value;
  }
}

function cleanStrings<T>(value: T): T {
  if (typeof value === 'string') return readableText(value) as T;
  if (Array.isArray(value)) return value.map(cleanStrings) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cleanStrings(item)])
    ) as T;
  }
  return value;
}

export const STUDY_LESSONS = cleanStrings({
  fiqh: {
    title: 'Fathul Mu’een',
    titleMl: 'ഫത്ഹുൽ മുഈൻ',
    subtitle: 'A guided study of Shafi‘i fiqh',
    intro:
      'Study note, not a transcription or translation of the attached PDF. Start with the purification (ṭahārah) section in your copy, read a short passage with a qualified teacher, and use these notes to guide your questions.',
    points: [
      [
        'What fiqh studies',
        'Fiqh examines practical duties and acts through evidence and the method of a legal school. Fathul Mu’een is a classical Shafi‘i text; its details are best learned with its commentaries and a teacher.',
        'ഫിഖ്ഹ് എന്താണ് പഠിക്കുന്നത്',
        'തെളിവുകളും മദ്ഹബിന്റെ രീതിയും അടിസ്ഥാനമാക്കി പ്രായോഗിക കർമങ്ങളും ബാധ്യതകളും പഠിക്കുന്ന ശാസ്ത്രമാണ് ഫിഖ്ഹ്. ശാഫിഈ പാരമ്പര്യത്തിലെ ക്ലാസിക്കൽ ഗ്രന്ഥമാണ് ഫത്ഹുൽ മുഈൻ; വിശദാംശങ്ങൾ അധ്യാപകന്റെ സഹായത്തോടെ പഠിക്കുക.',
      ],
      [
        'Purification: the starting point',
        'Ṭahārah (purification) prepares a person for worship. Study the text’s definitions and conditions carefully; do not infer a ruling from a short summary.',
        'ശുദ്ധി: പഠനത്തിന്റെ തുടക്കം',
        'ഇബാദത്തിനായി ഒരുങ്ങുന്നതിൽ ത്വഹാറത്തിന് പ്രധാന സ്ഥാനമുണ്ട്. ഗ്രന്ഥത്തിലെ നിർവചനങ്ങളും നിബന്ധനകളും ശ്രദ്ധിച്ച് പഠിക്കുക; ചുരുക്കവിവരണത്തിൽ നിന്ന് മാത്രം വിധി കണ്ടെത്തരുത്.',
      ],
      [
        'How to study a passage',
        'Read a small Arabic section, identify its key terms, then compare a trusted explanation. Note the question you still have and take it to your teacher.',
        'ഒരു ഭാഗം എങ്ങനെ പഠിക്കാം',
        'ചെറിയ അറബി ഭാഗം വായിച്ച് പ്രധാന പദങ്ങൾ കണ്ടെത്തുക; തുടർന്ന് വിശ്വസനീയമായ വിശദീകരണവുമായി താരതമ്യം ചെയ്യുക. സംശയങ്ങൾ കുറിച്ച് അധ്യാപകനോട് ചോദിക്കുക.',
      ],
    ],
  },
  tafsir: {
    title: 'Al-Jalalayn',
    titleMl: 'തഫ്സീറുൽ ജലാലൈൻ',
    subtitle: 'A guided reading of Qur’anic commentary',
    intro:
      'Study note, not a transcription or translation of the attached PDF. Tafsīr al-Jalālayn is a concise Qur’anic commentary. Read the assigned commentary alongside the complete verse and a reliable translation, with a qualified teacher.',
    points: [
      [
        'Read the verse in context',
        'Start with the full verse and the surrounding passage. The commentary is concise, so context helps prevent a phrase from being read in isolation.',
        'ആയത്ത് സന്ദർഭത്തോടെ വായിക്കുക',
        'ആയത്തും അതിനു ചുറ്റുമുള്ള ഭാഗവും ആദ്യം വായിക്കുക. വ്യാഖ്യാനം സംക്ഷിപ്തമായതിനാൽ സന്ദർഭം മനസ്സിലാക്കുന്നത് ഒറ്റ വാചകം മാത്രം വേർതിരിച്ച് വായിക്കുന്നത് ഒഴിവാക്കും.',
      ],
      [
        'Notice the commentary method',
        'Look for brief explanations of vocabulary, grammar, and meaning. Mark what the commentary says clearly and what needs a teacher’s further explanation.',
        'വ്യാഖ്യാനരീതി ശ്രദ്ധിക്കുക',
        'പദാർത്ഥം, വ്യാകരണം, ആശയം എന്നിവയെക്കുറിച്ചുള്ള ചുരുക്ക വിശദീകരണങ്ങൾ ശ്രദ്ധിക്കുക. വ്യക്തമായി പറയുന്നതും കൂടുതൽ അധ്യാപക വിശദീകരണം ആവശ്യമായതും വേർതിരിച്ച് കുറിക്കുക.',
      ],
      [
        'Reflect with care',
        'Write one takeaway and one question. Tafsīr is studied with care and reliable scholarship; avoid turning a brief note into a personal ruling.',
        'ശ്രദ്ധയോടെ ചിന്തിക്കുക',
        'ഒരു പാഠവും ഒരു ചോദ്യവും കുറിക്കുക. തഫ്സീർ വിശ്വസനീയമായ പണ്ഡിത പാരമ്പര്യത്തോടെയാണ് പഠിക്കേണ്ടത്; ചെറിയ കുറിപ്പിനെ സ്വയം ഒരു മതവിധിയാക്കരുത്.',
      ],
    ],
  },
} as const);

export const STUDY_DUAS = cleanStrings([
  {
    id: 'study_dua_knowledge',
    title: 'Ask for beneficial knowledge',
    titleMl: 'അറിവ് വർദ്ധിപ്പിക്കാനുള്ള ദുആ',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    transliteration: 'Rabbi zidnī ʿilmā',
    reference: 'Qur’an 20:114',
    en: 'My Lord, increase me in knowledge.',
    ml: 'എന്റെ രക്ഷിതാവേ, എനിക്ക് അറിവ് വർധിപ്പിക്കേണമേ.',
  },
  {
    id: 'study_dua_ease',
    title: 'Ask for ease',
    titleMl: 'കാര്യങ്ങൾ എളുപ്പമാക്കാനുള്ള ദുആ',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي',
    transliteration: 'Rabbishraḥ lī ṣadrī, wa yassir lī amrī',
    reference: 'Qur’an 20:25–26',
    en: 'My Lord, expand my chest for me and make my task easy for me.',
    ml: 'എന്റെ രക്ഷിതാവേ, എനിക്ക് മനസ്സിന് വിശാലത നൽകുകയും എന്റെ കാര്യം എളുപ്പമാക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'study_dua_steadfast',
    title: 'Ask for mercy and steadfastness',
    titleMl: 'കരുണയ്ക്കും സ്ഥിരതയ്ക്കും വേണ്ടിയുള്ള ദുആ',
    arabic:
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    transliteration:
      'Rabbanā lā tuzigh qulūbanā baʿda idh hadaytanā wa hab lanā min ladunka raḥmah, innaka anta al-Wahhāb',
    reference: 'Qur’an 3:8',
    en: 'Our Lord, do not let our hearts deviate after You have guided us. Grant us mercy from Yourself; surely You are the Bestower.',
    ml: 'ഞങ്ങളുടെ രക്ഷിതാവേ, നീ ഞങ്ങളെ നേർവഴിയിലാക്കിയ ശേഷം ഞങ്ങളുടെ ഹൃദയങ്ങളെ തെറ്റിക്കരുതേ. നിന്റെ പക്കൽ നിന്നുള്ള കാരുണ്യം ഞങ്ങൾക്ക് നൽകേണമേ. തീർച്ചയായും നീ മഹാദാനശീലനാകുന്നു.',
  },
]);

export const QURAN_LESSONS = [
  {
    id: 'quran_translation',
    title: 'Know this translation',
    titleMl: 'ഖുർആൻ പരിഭാഷയെക്കുറിച്ച്',
    reference: 'PDF edition',
    en: 'The supplied PDF metadata identifies this as The Holy Quran — Arabic Text and English Translation, translated by Maulawi Sher Ali. Read its English as a rendering of meaning alongside the Arabic, and bring interpretive questions to a trusted teacher.',
    ml: 'നൽകിയ PDF-ന്റെ മെറ്റാഡാറ്റ പ്രകാരം ഇത് മൗലവി ഷേർ അലിയുടെ ഇംഗ്ലീഷ് പരിഭാഷയോടുകൂടിയ അറബി ഖുർആൻ പതിപ്പാണ്. ഇംഗ്ലീഷ് പരിഭാഷയെ അർത്ഥത്തിന്റെ അവതരണമായി അറബിയോടൊപ്പം വായിക്കുക; വ്യാഖ്യാന സംശയങ്ങൾ വിശ്വസ്തനായ അധ്യാപകനോട് ചോദിക്കുക.',
  },
  {
    id: 'quran_fatihah',
    title: 'Al-Fātiḥah · 1:1–7',
    titleMl: 'സൂറത്തുൽ ഫാതിഹ · 1:1–7',
    reference: 'Surah 1',
    en: 'Notice the movement of the surah: it praises Allah, recognizes His mercy and judgment, commits worship to Him, then asks Him for guidance. Read the seven verses as one connected prayer.',
    ml: 'സൂറത്തിന്റെ ആശയക്രമം ശ്രദ്ധിക്കുക: അല്ലാഹുവിനെ സ്തുതിക്കുന്നു; അവന്റെ കാരുണ്യവും പ്രതിഫലദിനത്തിലെ അധികാരവും അംഗീകരിക്കുന്നു; ആരാധന അവനിൽ മാത്രം സമർപ്പിക്കുന്നു; തുടർന്ന് നേർവഴി ചോദിക്കുന്നു. ഏഴ് ആയത്തുകളും ഒരൊറ്റ പ്രാർത്ഥനയായി വായിക്കുക.',
  },
  {
    id: 'quran_ikhlas',
    title: 'Al-Ikhlāṣ · 112:1–4',
    titleMl: 'സൂറത്തുൽ ഇഖ്‌ലാസ് · 112:1–4',
    reference: 'Surah 112',
    en: 'This short surah teaches Allah’s absolute oneness and uniqueness: all depend on Him, He has no offspring and was not born, and nothing is comparable to Him. Read each verse, then explain the idea in your own words.',
    ml: 'അല്ലാഹുവിന്റെ സമ്പൂർണ ഏകത്വവും അതുല്യതയും ഈ ചെറിയ സൂറത്ത് പഠിപ്പിക്കുന്നു: എല്ലാവരും അവനെ ആശ്രയിക്കുന്നു; അവന് സന്താനമില്ല, അവൻ ജനിച്ചവനുമല്ല; അവനോട് തുല്യമായി ആരുമില്ല. ഓരോ ആയത്തും വായിച്ചശേഷം ആശയം സ്വന്തം വാക്കുകളിൽ പറയുക.',
  },
  {
    id: 'quran_routine',
    title: 'A simple reading routine',
    titleMl: 'ലളിതമായ ഖുർആൻ വായനാ ശീലം',
    reference: 'Practice',
    en: 'Read a short passage in Arabic, then read this edition’s English meaning. Write one main idea, one word or phrase to look up, and one question. Use a trusted tafsir or teacher to resolve questions; don’t treat a personal summary as a ruling.',
    ml: 'അറബിയിൽ ചെറിയൊരു ഭാഗം വായിച്ചശേഷം ഈ പതിപ്പിലെ ഇംഗ്ലീഷ് അർത്ഥം വായിക്കുക. ഒരു പ്രധാന ആശയം, അന്വേഷിക്കേണ്ട ഒരു പദം/വാക്യം, ഒരു ചോദ്യം എന്നിവ കുറിക്കുക. സംശയങ്ങൾക്ക് വിശ്വസനീയമായ തഫ്സീറിനെയോ അധ്യാപകനെയോ ആശ്രയിക്കുക; സ്വന്തം ചുരുക്കക്കുറിപ്പിനെ മതവിധിയായി കാണരുത്.',
  },
] as const;

export const MORAL_STORIES = [
  {
    id: 'story_woodcutter',
    title: 'The Honest Woodcutter',
    titleMl: 'സത്യസന്ധനായ വിറകുവെട്ടുകാരൻ',
    en: 'A woodcutter’s axe fell into a river. He refused the golden and silver axes offered to him, because neither was his. When his own iron axe was returned, he accepted it. His honesty was rewarded.',
    ml: 'ഒരു വിറകുവെട്ടുകാരന്റെ മഴു പുഴയിൽ വീണു. കാണിച്ചുതന്ന സ്വർണവും വെള്ളിയും കൊണ്ടുള്ള മഴുക്കൾ തന്റേതല്ലെന്ന് പറഞ്ഞ് അവൻ നിരസിച്ചു. ഒടുവിൽ സ്വന്തം ഇരുമ്പ് മഴു കിട്ടിയപ്പോൾ സന്തോഷത്തോടെ സ്വീകരിച്ചു. അവന്റെ സത്യസന്ധതയ്ക്ക് പ്രതിഫലം ലഭിച്ചു.',
    lessonEn: 'Be truthful even when dishonesty might benefit you.',
    lessonMl: 'അസത്യത്തിലൂടെ നേട്ടമുണ്ടാകാമെന്ന് തോന്നിയാലും സത്യം പറയുക.',
  },
  {
    id: 'story_kind_girl',
    title: 'The Kind Girl',
    titleMl: 'ദയയുള്ള പെൺകുട്ടി',
    en: 'A girl saw an older woman carrying heavy bags and offered to help. The woman thanked her and went on her way with a smile.',
    ml: 'ഭാരമുള്ള സഞ്ചികൾ ചുമന്നുപോകുന്ന ഒരു വയോധികയെ ഒരു പെൺകുട്ടി കണ്ടു. അവൾ സഹായിക്കാമെന്ന് പറഞ്ഞു. നന്ദി പറഞ്ഞ് പുഞ്ചിരിയോടെ ആ സ്ത്രീ യാത്ര തുടർന്നു.',
    lessonEn: 'A small act of kindness can make someone’s day easier.',
    lessonMl: 'ചെറിയൊരു സഹായം പോലും മറ്റൊരാളുടെ ദിവസം എളുപ്പമാക്കാം.',
  },
  {
    id: 'story_best_friends',
    title: 'Two Best Friends',
    titleMl: 'രണ്ട് ഉറ്റസുഹൃത്തുക്കൾ',
    en: 'Ravi became ill and missed school. His friend Rahul visited him and explained the lessons he had missed. Ravi was grateful for a friend who cared.',
    ml: 'രവിക്ക് അസുഖം വന്നതിനാൽ സ്കൂളിൽ പോകാനായില്ല. സുഹൃത്ത് രാഹുൽ അവനെ സന്ദർശിച്ച് നഷ്ടമായ പാഠങ്ങൾ വിശദീകരിച്ചു. കരുതലുള്ള സുഹൃത്തിനെ ലഭിച്ചതിൽ രവി സന്തോഷിച്ചു.',
    lessonEn: 'A good friend supports you when you need help.',
    lessonMl: 'സഹായം ആവശ്യമുള്ളപ്പോൾ ഒപ്പം നിൽക്കുന്നതാണ് നല്ല സൗഹൃദം.',
  },
  {
    id: 'story_think_before_act',
    title: 'Think Before You Act',
    titleMl: 'ചിന്തിച്ചു പ്രവർത്തിക്കുക',
    en: 'A boy wanted to cross a river by jumping into it. His friend stopped him and suggested finding a safe crossing. They crossed safely together.',
    ml: 'ഒരു പുഴ ചാടിക്കടക്കാൻ ഒരു കുട്ടി ശ്രമിച്ചു. സുഹൃത്ത് അവനെ തടഞ്ഞ് സുരക്ഷിതമായ കടവിലൂടെ പോകാമെന്ന് നിർദേശിച്ചു. ഇരുവരും സുരക്ഷിതമായി പുഴ കടന്നു.',
    lessonEn: 'Pause, think, and choose a safe and wise action.',
    lessonMl: 'ഒന്നു നിർത്തി ചിന്തിച്ചശേഷം സുരക്ഷിതവും വിവേകപൂർവവുമായ വഴി തിരഞ്ഞെടുക്കുക.',
  },
] as const;

export const AFTER_SALAH_ADHKAR = [
  {
    id: 'adhkar_istighfar',
    title: 'Seek forgiveness',
    titleMl: 'പാപമോചനം തേടൽ (ഇസ്തിഗ്ഫാർ)',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh',
    count: '3 times after salām',
    ref: 'Sahih Muslim 591',
    en: 'I ask Allah for forgiveness.',
    ml: 'ഞാൻ അല്ലാഹുവിനോട് പാപമോചനം തേടുന്നു.',
  },
  {
    id: 'adhkar_salam',
    title: 'A greeting of peace',
    titleMl: 'സമാധാന പ്രാർത്ഥന',
    arabic:
      'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    transliteration:
      'Allāhumma anta-s-salām, wa minka-s-salām, tabārakta yā dhal-jalāli wa-l-ikrām',
    count: 'After the obligatory prayer',
    ref: 'Sahih Muslim 591',
    en: 'O Allah, You are Peace and from You is peace. Blessed are You, Owner of majesty and honour.',
    ml: 'അല്ലാഹുവേ, നീയാകുന്നു സമാധാനം; നിന്നിൽ നിന്നാണ് സമാധാനം. മഹത്വത്തിന്റെയും ആദരവിന്റെയും ഉടമയായ നീ അനുഗ്രഹപൂർണനാകുന്നു.',
  },
  {
    id: 'adhkar_tasbih',
    title: 'Tasbīḥ, taḥmīd, and takbīr',
    titleMl: 'തസ്ബീഹ്, തഹ്മീദ്, തക്ബീർ',
    arabic: 'سُبْحَانَ اللَّهِ ۝ الْحَمْدُ لِلَّهِ ۝ اللَّهُ أَكْبَرُ',
    transliteration: 'Subḥānallāh · Alḥamdulillāh · Allāhu akbar',
    count: 'Each 33 times; complete 100 with the dhikr below',
    ref: 'Sahih Muslim 597',
    en: 'Glory be to Allah · Praise belongs to Allah · Allah is the Greatest.',
    ml: 'അല്ലാഹു പരിശുദ്ധനാകുന്നു · സർവസ്തുതിയും അല്ലാഹുവിനാകുന്നു · അല്ലാഹു ഏറ്റവും മഹാനാകുന്നു.',
  },
  {
    id: 'adhkar_hundred',
    title: 'Complete the hundred',
    titleMl: 'നൂറ് പൂർത്തിയാക്കുന്ന ദിക്ർ',
    arabic:
      'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration:
      'Lā ilāha illallāhu waḥdahu lā sharīka lah, lahu-l-mulku wa lahu-l-ḥamd, wa huwa ʿalā kulli shayʾin qadīr',
    count: 'Once, after the 33-counts above',
    ref: 'Sahih Muslim 597',
    en: 'There is no god but Allah alone, without partner. His is the dominion and praise, and He has power over all things.',
    ml: 'അല്ലാഹുവല്ലാതെ ആരാധനയ്ക്കർഹനായി മറ്റാരുമില്ല; അവൻ ഏകനാണ്, പങ്കുകാരില്ല. ആധിപത്യവും സ്തുതിയും അവനാണ്; അവൻ എല്ലാറ്റിനും കഴിവുള്ളവനാകുന്നു.',
  },
] as const;

export const SALAWAT_ITEM = {
  id: 'study_salawat',
  title: 'Salawat upon the Prophet ﷺ',
  titleMl: 'നബി ﷺ യുടെ മേലുള്ള സ്വലാത്ത്',
  arabic: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَسَلِّمْ',
  transliteration: 'Allāhumma ṣalli ʿalā Muḥammad wa sallim',
  en: 'O Allah, send blessings upon Muhammad and grant him peace.',
  ml: 'അല്ലാഹുവേ, മുഹമ്മദ് നബിയുടെ മേൽ അനുഗ്രഹം ചൊരിയുകയും അദ്ദേഹത്തിന് സമാധാനം നൽകുകയും ചെയ്യേണമേ.',
} as const;

export function buildVibeyTreasuryItems(): TreasuryItem[] {
  const now = Date.now();
  const items: TreasuryItem[] = [];
  const langs: Language[] = ['en', 'ml'];

  for (const lang of langs) {
    const isMl = lang === 'ml';

    // 1. All 39 Comprehensive Duas
    for (const dua of COMPREHENSIVE_DUAS) {
      items.push({
        id: `seed_${dua.id}_${lang}`,
        sourceId: dua.id,
        category: 'dua',
        title: isMl ? dua.titleMl : dua.titleEn,
        content: isMl
          ? `${dua.meaningMl}\n(${dua.source})`
          : `${dua.transliteration}\n${dua.meaningEn} (${dua.source})`,
        arabicOrPhrase: dua.arabic,
        language: lang,
        savedAt: now,
      });
    }

    // 2. Study Duas
    for (const dua of STUDY_DUAS) {
      items.push({
        id: `seed_${dua.id}_${lang}`,
        sourceId: dua.id,
        category: 'dua',
        title: isMl ? dua.titleMl : dua.title,
        content: isMl
          ? `${dua.ml}\n(${dua.reference})`
          : `${dua.transliteration}\n${dua.en} (${dua.reference})`,
        arabicOrPhrase: dua.arabic,
        language: lang,
        savedAt: now,
      });
    }

    // 3. Bedtime Dua (Sahih al-Bukhari 6324)
    items.push({
      id: `seed_bedtime_dua_${lang}`,
      sourceId: 'bedtime_dua_6324',
      category: 'dua',
      title: isMl ? 'ഉറങ്ങുന്നതിന് മുമ്പുള്ള ദുആ' : 'Bedtime Dua',
      content: isMl
        ? '“അല്ലാഹുവേ, നിന്റെ നാമത്തിൽ ഞാൻ മരിക്കുകയും ജീവിക്കുകയും ചെയ്യുന്നു.” (സ്വഹീഹുൽ ബുഖാരി 6324)'
        : 'Bismika Allāhumma amūtu wa aḥyā.\n“In Your name, O Allah, I die and I live.” (Sahih al-Bukhari 6324)',
      arabicOrPhrase: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
      language: lang,
      savedAt: now,
    });

    // 4. After-Salah Adhkar
    for (const dhikr of AFTER_SALAH_ADHKAR) {
      items.push({
        id: `seed_${dhikr.id}_${lang}`,
        sourceId: dhikr.id,
        category: 'dua',
        title: isMl ? dhikr.titleMl : dhikr.title,
        content: isMl
          ? `${dhikr.ml}\n(${dhikr.ref})`
          : `${dhikr.transliteration}\n${dhikr.en} (${dhikr.count} · ${dhikr.ref})`,
        arabicOrPhrase: dhikr.arabic,
        language: lang,
        savedAt: now,
      });
    }

    // 5. Salawat
    items.push({
      id: `seed_${SALAWAT_ITEM.id}_${lang}`,
      sourceId: SALAWAT_ITEM.id,
      category: 'dua',
      title: isMl ? SALAWAT_ITEM.titleMl : SALAWAT_ITEM.title,
      content: isMl
        ? SALAWAT_ITEM.ml
        : `${SALAWAT_ITEM.transliteration}\n${SALAWAT_ITEM.en}`,
      arabicOrPhrase: SALAWAT_ITEM.arabic,
      language: lang,
      savedAt: now,
    });

    // 6. Moral Stories
    for (const story of MORAL_STORIES) {
      items.push({
        id: `seed_${story.id}_${lang}`,
        sourceId: story.id,
        category: 'story',
        title: isMl ? story.titleMl : story.title,
        content: isMl
          ? `${story.ml}\n\nപാഠം: ${story.lessonMl}`
          : `${story.en}\n\nLesson: ${story.lessonEn}`,
        language: lang,
        savedAt: now,
      });
    }

    // 7. Qur'an Study Notes
    for (const q of QURAN_LESSONS) {
      items.push({
        id: `seed_${q.id}_${lang}`,
        sourceId: q.id,
        category: 'reminder',
        title: isMl ? q.titleMl : q.title,
        content: isMl ? `${q.ml}\n(${q.reference})` : `${q.en} (${q.reference})`,
        language: lang,
        savedAt: now,
      });
    }

    // 8. Fiqh & Tafsir Study Notes (Fathul Mu'een & Al-Jalalayn)
    for (const [key, lesson] of Object.entries(STUDY_LESSONS)) {
      const pointsText = lesson.points
        .map((p) => (isMl ? `• ${p[2]}: ${p[3]}` : `• ${p[0]}: ${p[1]}`))
        .join('\n');
      items.push({
        id: `seed_lesson_${key}_${lang}`,
        sourceId: `lesson_${key}`,
        category: 'reminder',
        title: isMl ? lesson.titleMl : lesson.title,
        content: `${lesson.intro}\n\n${pointsText}`,
        language: lang,
        savedAt: now,
      });
    }

    // 9. Good-deed Reminder (Qur'an 9:120)
    items.push({
      id: `seed_good_step_9_120_${lang}`,
      sourceId: 'good_step_9_120',
      category: 'reminder',
      title: isMl ? 'ഇന്നത്തെ നല്ലൊരു കാൽവെപ്പ്' : 'One Small Good Step Today',
      content: isMl
        ? 'ഇന്ന് ഒരു ചെറിയ നല്ല കാര്യം ചെയ്യൂ. നന്മ ചെയ്യുന്നവരുടെ പ്രതിഫലം അല്ലാഹു നഷ്ടപ്പെടുത്തുകയില്ലെന്ന് ഖുർആൻ പഠിപ്പിക്കുന്നു (9:120). പഠനം തുടരൂ, സ്വയം കരുണ കാണിക്കൂ, ആവശ്യമുള്ളപ്പോൾ സഹായം ചോദിക്കൂ.'
        : 'Take one small good step today. The Qur’an teaches that Allah does not allow the reward of those who do good to be lost (Qur’an 9:120). Keep learning, be kind to yourself, and ask for help when you need it.',
      language: lang,
      savedAt: now,
    });
  }

  return items;
}
