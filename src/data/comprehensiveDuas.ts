import type { Language } from '../types';

export interface ComprehensiveDua {
  id: string;
  source: string;
  sourceType: 'quran' | 'hadith';
  tags: string[];
  titleEn: string;
  titleMl: string;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningMl: string;
}

/**
 * Complete 39 comprehensive Quranic and Hadith duas taught to Vibey
 * (Pages 1–14 of "A List of Comprehensive Dua's").
 */
export const COMPREHENSIVE_DUAS: ComprehensiveDua[] = [
  {
    id: 'dua_q_2_127',
    source: 'Quran 2:127',
    sourceType: 'quran',
    tags: ['acceptance', 'worship', 'service', 'ibadah', 'sincerity'],
    titleEn: 'Acceptance of Service & Deeds',
    titleMl: 'കർമ്മങ്ങൾ സ്വീകരിക്കപ്പെടാനുള്ള ദുആ',
    arabic: 'رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ',
    transliteration: "Rabbana taqabbal minna innaka Antas-Sami'ul-'Alim",
    meaningEn: 'Our Lord! Accept this service from us: for You are the All-Hearing, the All-Knowing.',
    meaningMl: 'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളിൽ നിന്ന് ഈ സൽകർമ്മം സ്വീകരിക്കേണമേ. തീർച്ചയായും നീ എല്ലാം കേൾക്കുന്നവനും അറിയുന്നവനുമാണ്.',
  },
  {
    id: 'dua_q_2_128',
    source: 'Quran 2:128',
    sourceType: 'quran',
    tags: ['submission', 'family', 'offspring', 'repentance', 'mercy'],
    titleEn: 'Submission, Righteous Progeny & Mercy',
    titleMl: 'അനുസരണവും സൽസന്താനങ്ങളും പാപമോചനവും',
    arabic:
      'رَبَّنَا وَاجْعَلْنَا مُسْلِمَيْنِ لَكَ وَمِن ذُرِّيَّتِنَا أُمَّةً مُّسْلِمَةً لَّكَ وَأَرِنَا مَنَاسِكَنَا وَتُبْ عَلَيْنَا ۖ إِنَّكَ أَنتَ التَّوَّابُ الرَّحِيمُ',
    transliteration:
      "Rabbana waj'alna muslimayni laka wa min dhurriyyatina ummatan muslimatan laka wa arina manasikana wa tub 'alayna innaka Antat-Tawwabur-Rahim",
    meaningEn:
      'Our Lord! Make us Muslims bowing to Your Will, and from our progeny a community Muslim bowing to Your Will; show us our rites of worship, and turn unto us in mercy; for You are the Oft-Returning, Most Merciful.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളെ നിനക്ക് കീഴൊതുങ്ങുന്ന മുസ്‌ലിംകളാക്കേണമേ. ഞങ്ങളുടെ സന്തതികളിൽ നിന്നും നിനക്ക് കീഴൊതുങ്ങുന്ന ഒരു സമൂഹത്തെ ഉണ്ടാക്കേണമേ. ഞങ്ങളുടെ ആരാധനാക്രമങ്ങൾ ഞങ്ങൾക്ക് കാണിച്ചുതരികയും ഞങ്ങളുടെ പശ്ചാത്താപം സ്വീകരിക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_2_201',
    source: 'Quran 2:201',
    sourceType: 'quran',
    tags: ['good', 'dunya', 'akhirah', 'protection', 'hellfire', 'daily', 'rabbana'],
    titleEn: 'Good in This World & the Hereafter',
    titleMl: 'ഇഹത്തിലും പരത്തിലും നന്മയ്ക്കുള്ള ദുആ',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar",
    meaningEn:
      'Our Lord! Give us in this world that which is good and in the Hereafter that which is good, and save us from the torment of the Fire!',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങൾക്ക് ഇഹലോകത്ത് നന്മയും പരലോകത്ത് നന്മയും നൽകേണമേ. നരകശിക്ഷയിൽ നിന്ന് ഞങ്ങളെ കാത്തുരക്ഷിക്കേണമേ.',
  },
  {
    id: 'dua_q_2_250',
    source: 'Quran 2:250',
    sourceType: 'quran',
    tags: ['patience', 'sabr', 'steadfastness', 'strength', 'victory'],
    titleEn: 'Patience, Firm Feet & Victory',
    titleMl: 'ക്ഷമയും ഉറച്ച മനസ്സും വിജയവും',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    transliteration:
      "Rabbana afrigh 'alayna sabran wa thabbit aqdamana wansurna 'alal-qawmil-kafirin",
    meaningEn:
      'Our Lord! Pour forth on us patience, establish our feet firmly, and make us victorious over the disbelieving people.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളുടെ മേൽ ക്ഷമ ചൊരിയേണമേ, ഞങ്ങളുടെ പാദങ്ങൾ ഉറപ്പിച്ചു നിർത്തേണമേ, സത്യനിഷേധികൾക്കെതിരെ ഞങ്ങളെ സഹായിക്കേണമേ.',
  },
  {
    id: 'dua_q_2_286',
    source: 'Quran 2:286',
    sourceType: 'quran',
    tags: ['ease', 'burden', 'forgiveness', 'mercy', 'protection', 'mistake'],
    titleEn: 'Ease from Burdens, Pardon & Mercy',
    titleMl: 'ഭാരങ്ങളിൽ നിന്ന് മോചനവും പൊറുക്കലും',
    arabic:
      'رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    transliteration:
      "Rabbana la tu'akhidhna in nasina aw akhta'na, Rabbana wa la tahmil 'alayna isran kama hamaltahu 'alalladhina min qablina, Rabbana wa la tuhammilna ma la taqata lana bih, wa'fu 'anna waghfir lana warhamna, Anta Mawlana fansurna 'alal-qawmil-kafirin",
    meaningEn:
      'Our Lord! Punish us not if we forget or fall into error; lay not on us a burden like that upon those before us; put not on us a burden greater than we have strength to bear; pardon us, forgive us, and have mercy on us — You are our Protector — and grant us victory.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങൾ മറക്കുകയോ തെറ്റ് ചെയ്യുകയോ ചെയ്താൽ ഞങ്ങളെ ശിക്ഷിക്കരുതേ. ഞങ്ങൾക്ക് താങ്ങാനാവാത്ത ഭാരം ഞങ്ങളുടെ മേൽ ചുമത്തരുതേ. ഞങ്ങൾക്ക് മാപ്പുനൽകുകയും പൊറുത്തുതരികയും കരുണ കാണിക്കുകയും ചെയ്യേണമേ. നീയാണ് ഞങ്ങളുടെ രക്ഷാധികാരി.',
  },
  {
    id: 'dua_q_3_8',
    source: 'Quran 3:8',
    sourceType: 'quran',
    tags: ['heart', 'guidance', 'steadfastness', 'mercy'],
    titleEn: 'Keeping Our Hearts Guided & Firm',
    titleMl: 'ഹൃദയം നേർവഴിയിൽ ഉറച്ചുനിൽക്കാൻ',
    arabic: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    transliteration:
      "Rabbana la tuzigh qulubana ba'da idh hadaytana wa hab lana min ladunka rahmah, innaka Antal-Wahhab",
    meaningEn:
      'Our Lord! Let not our hearts deviate after You have guided us, and grant us Mercy from Yourself. Truly, You are the Bestower.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, നീ ഞങ്ങളെ സന്മാർഗത്തിലാക്കിയതിനു ശേഷം ഞങ്ങളുടെ ഹൃദയങ്ങളെ തെറ്റിക്കരുതേ. നിന്റെ പക്കൽ നിന്നുള്ള കാരുണ്യം ഞങ്ങൾക്ക് പ്രദാനം ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_3_16',
    source: 'Quran 3:16',
    sourceType: 'quran',
    tags: ['faith', 'forgiveness', 'hellfire', 'protection'],
    titleEn: 'Forgiveness Through Faith',
    titleMl: 'പാപമോചനത്തിനും രക്ഷയ്ക്കുമുള്ള ദുആ',
    arabic: 'رَبَّنَا إِنَّنَا آمَنَّا فَاغْفِرْ لَنَا ذُنُوبَنَا وَقِنَا عَذَابَ النَّارِ',
    transliteration: "Rabbana innana amanna faghfir lana dhunubana wa qina 'adhaban-nar",
    meaningEn: 'Our Lord! We have indeed believed: forgive us our sins, and save us from the agony of the Fire.',
    meaningMl: 'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങൾ വിശ്വസിച്ചിരിക്കുന്നു. ആകയാൽ ഞങ്ങളുടെ പാപങ്ങൾ പൊറുത്തുതരികയും നരകശിക്ഷയിൽ നിന്ന് ഞങ്ങളെ രക്ഷിക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_3_38',
    source: 'Quran 3:38',
    sourceType: 'quran',
    tags: ['offspring', 'children', 'family', 'dua'],
    titleEn: 'Pure & Righteous Offspring',
    titleMl: 'നല്ല സന്താനങ്ങൾക്കുള്ള ദുആ',
    arabic: 'رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ الدُّعَاءِ',
    transliteration: "Rabbi hab li min ladunka dhurriyyatan tayyibah, innaka Sami'ud-du'a",
    meaningEn: 'O my Lord! Grant me from Yourself pure and righteous offspring: for You are the Hearer of prayer!',
    meaningMl: 'എന്റെ റബ്ബേ, നിന്റെ പക്കൽ നിന്ന് എനിക്ക് ഉത്തമരായ സന്താനങ്ങളെ നൽകേണമേ. തീർച്ചയായും നീ പ്രാർത്ഥന കേൾക്കുന്നവനാണ്.',
  },
  {
    id: 'dua_q_3_147',
    source: 'Quran 3:147',
    sourceType: 'quran',
    tags: ['forgiveness', 'steadfastness', 'strength', 'victory'],
    titleEn: 'Forgiveness, Firmness & Support',
    titleMl: 'പാപമോചനത്തിനും മനസ്സുറപ്പിനുമുള്ള ദുആ',
    arabic: 'رَبَّنَا اغْفِرْ لَنَا ذُنُوبَنَا وَإِسْرَافَنَا فِي أَمْرِنَا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    transliteration:
      "Rabbanaghfir lana dhunubana wa israfana fi amrina wa thabbit aqdamana wansurna 'alal-qawmil-kafirin",
    meaningEn:
      'Our Lord! Forgive us our sins and our excesses in our affairs, establish our feet firmly, and give us victory over the disbelieving folk.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളുടെ പാപങ്ങളും ഞങ്ങളുടെ കാര്യങ്ങളിൽ സംഭവിച്ച അതിരുകവിയലുകളും പൊറുത്തുതരേണമേ. ഞങ്ങളുടെ പാദങ്ങൾ ഉറപ്പിച്ചു നിർത്തേണമേ.',
  },
  {
    id: 'dua_q_3_193',
    source: 'Quran 3:193',
    sourceType: 'quran',
    tags: ['iman', 'forgiveness', 'righteous', 'al-abrar', 'akhirah'],
    titleEn: 'Faith, Forgiveness & Righteous Company',
    titleMl: 'സജ്ജനങ്ങളോടൊപ്പമുള്ള നല്ല അന്ത്യം',
    arabic:
      'رَبَّنَا إِنَّنَا سَمِعْنَا مُنَادِيًا يُنَادِي لِلْإِيمَانِ أَنْ آمِنُوا بِرَبِّكُمْ فَآمَنَّا ۚ رَبَّنَا فَاغْفِرْ لَنَا ذُنُوبَنَا وَكَفِّرْ عَنَّا سَيِّئَاتِنَا وَتَوَفَّنَا مَعَ الْأَبْرَارِ',
    transliteration:
      "Rabbana innana sami'na munadiyan yunadi lil-imani an aminu bi-Rabbikum fa'amanna, Rabbana faghfir lana dhunubana wa kaffir 'anna sayyi'atina wa tawaffana ma'al-abrar",
    meaningEn:
      'Our Lord! We heard the caller to faith saying, Believe in your Lord, and we believed. Forgive us our sins, remove our evil deeds, and make us pass away with the righteous.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, സത്യവിശ്വാസത്തിലേക്ക് ക്ഷണിക്കുന്നയാളുടെ വിളി ഞങ്ങൾ കേൾക്കുകയും വിശ്വസിക്കുകയും ചെയ്തിരിക്കുന്നു. ഞങ്ങളുടെ പാപങ്ങൾ പൊറുക്കുകയും തിന്മകൾ മായ്ച്ചുകളയുകയും സജ്ജനങ്ങളോടൊപ്പം ഞങ്ങളെ മരിപ്പിക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_7_23',
    source: 'Quran 7:23',
    sourceType: 'quran',
    tags: ['repentance', 'tawbah', 'forgiveness', 'mercy', 'adam'],
    titleEn: 'Dua of Repentance & Mercy (Prophet Adam)',
    titleMl: 'പശ്ചാത്താപത്തിനും കരുണയ്ക്കുമുള്ള ദുആ',
    arabic: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
    transliteration:
      'Rabbana zalamna anfusana wa in lam taghfir lana wa tarhamna lanakunanna minal-khasirin',
    meaningEn:
      'Our Lord! We have wronged ourselves. If You forgive us not and bestow not upon us Your Mercy, we shall certainly be of the losers.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങൾ ഞങ്ങളോട് തന്നെ അക്രമം ചെയ്തിരിക്കുന്നു. നീ ഞങ്ങൾക്ക് പൊറുത്തുതരികയും കരുണ കാണിക്കുകയും ചെയ്തില്ലെങ്കിൽ ഞങ്ങൾ നഷ്ടക്കാരിൽ പെട്ടുപോകും.',
  },
  {
    id: 'dua_q_7_126',
    source: 'Quran 7:126',
    sourceType: 'quran',
    tags: ['patience', 'sabr', 'faith', 'muslim'],
    titleEn: 'Pour Patience Upon Us',
    titleMl: 'ക്ഷമയും ഈമാനോടെയുള്ള മരണവും',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَتَوَفَّنَا مُسْلِمِينَ',
    transliteration: "Rabbana afrigh 'alayna sabran wa tawaffana muslimin",
    meaningEn: 'Our Lord! Pour out on us patience, and cause us to die as Muslims.',
    meaningMl: 'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളുടെ മേൽ ക്ഷമ ചൊരിയുകയും ഞങ്ങളെ മുസ്‌ലിംകളായി മരിപ്പിക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_14_40_41',
    source: 'Quran 14:40-41',
    sourceType: 'quran',
    tags: ['prayer', 'salah', 'parents', 'family', 'forgiveness', 'offspring'],
    titleEn: 'Establishing Salah & Forgiveness for Parents',
    titleMl: 'നമസ്കാരം നിലനിർത്താനും മാതാപിതാക്കൾക്കുമുള്ള ദുആ',
    arabic:
      'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ ۝ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    transliteration:
      "Rabbij'alni muqimas-salati wa min dhurriyyati Rabbana wa taqabbal du'a, Rabbanaghfir li wa liwalidayya wa lil-mu'minina yawma yaqumul-hisab",
    meaningEn:
      'O my Lord! Make me one who establishes regular prayer, and also among my offspring, O our Lord, and accept my prayer. Our Lord! Forgive me, my parents, and all believers on the Day the reckoning is established.',
    meaningMl:
      'എന്റെ റബ്ബേ, എന്നെയും എന്റെ സന്തതികളെയും നമസ്കാരം നിലനിർത്തുന്നവരാക്കേണമേ. ഞങ്ങളുടെ റബ്ബേ, എന്റെ പ്രാർത്ഥന സ്വീകരിക്കേണമേ. വിചാരണ നടക്കുന്ന നാളിൽ എനിക്കും എന്റെ മാതാപിതാക്കൾക്കും സത്യവിശ്വാസികൾക്കും പൊറുത്തുതരേണമേ.',
  },
  {
    id: 'dua_q_18_10',
    source: 'Quran 18:10',
    sourceType: 'quran',
    tags: ['mercy', 'guidance', 'ease', 'youth', 'kahf'],
    titleEn: 'Mercy & Straight Guidance in Affairs',
    titleMl: 'കാരുണ്യത്തിനും കാര്യങ്ങൾ എളുപ്പമാകാനും',
    arabic: 'رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    transliteration: "Rabbana atina min ladunka rahmatan wa hayyi' lana min amrina rashada",
    meaningEn: 'Our Lord! Bestow on us Mercy from Yourself, and facilitate for us our affair in the right way!',
    meaningMl: 'ഞങ്ങളുടെ റബ്ബേ, നിന്റെ പക്കൽ നിന്ന് ഞങ്ങൾക്ക് കാരുണ്യം നൽകുകയും ഞങ്ങളുടെ കാര്യത്തിൽ നേർവഴി ഒരുക്കിത്തരുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_27_19',
    source: 'Quran 27:19',
    sourceType: 'quran',
    tags: ['gratitude', 'shukr', 'parents', 'righteousness', 'sulayman'],
    titleEn: 'Gratitude & Pleasing Righteous Deeds',
    titleMl: 'നന്ദിയും സൽകർമ്മങ്ങൾ ചെയ്യാനുമുള്ള ദുആ',
    arabic:
      'رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ وَأَدْخِلْنِي بِرَحْمَتِكَ فِي عِبَادِكَ الصَّالِحِينَ',
    transliteration:
      "Rabbi awzi'ni an ashkura ni'matakallati an'amta 'alayya wa 'ala walidayya wa an a'mala salihan tardahu wa adkhilni birahmatika fi 'ibadikas-salihin",
    meaningEn:
      'O my Lord! Inspire me to be grateful for Your favors upon me and upon my parents, to do righteous deeds that please You, and admit me by Your Grace into the ranks of Your righteous servants.',
    meaningMl:
      'എന്റെ റബ്ബേ, നീ എനിക്കും എന്റെ മാതാപിതാക്കൾക്കും ചെയ്തുതന്ന അനുഗ്രഹങ്ങൾക്ക് നന്ദി കാണിക്കാനും നീ തൃപ്തിപ്പെടുന്ന സൽകർമ്മങ്ങൾ ചെയ്യാനും എനിക്ക് പ്രചോദനം നൽകേണമേ. നിന്റെ കാരുണ്യത്താൽ നിന്റെ സദ്‌വൃത്തരായ ദാസന്മാരിൽ എന്നെ ഉൾപ്പെടുത്തേണമേ.',
  },
  {
    id: 'dua_q_25_74',
    source: 'Quran 25:74',
    sourceType: 'quran',
    tags: ['family', 'spouse', 'children', 'eyes', 'leadership', 'taqwa'],
    titleEn: 'Comfort of Eyes in Family & Offspring',
    titleMl: 'കുടുംബത്തിലും മക്കളിലും കൺകുളിർമയ്ക്കുള്ള ദുആ',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    transliteration:
      "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yunin waj'alna lil-muttaqina imama",
    meaningEn:
      'Our Lord! Bestow on us from our spouses and our offspring those who will be the comfort of our eyes, and make us leaders for the pious.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളുടെ ഇണകളിൽ നിന്നും സന്തതികളിൽ നിന്നും ഞങ്ങൾക്ക് കൺകുളിർമ നൽകുകയും ഭക്തന്മാർക്ക് ഞങ്ങളെ മാതൃകയാക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_40_7_8',
    source: 'Quran 40:7-8',
    sourceType: 'quran',
    tags: ['mercy', 'knowledge', 'forgiveness', 'paradise', 'jannah', 'family'],
    titleEn: 'Mercy, Forgiveness & Gardens of Eden',
    titleMl: 'കാരുണ്യവും സ്വർഗ്ഗപ്രവേശനവും തേടുന്ന ദുആ',
    arabic:
      'رَبَّنَا وَسِعْتَ كُلَّ شَيْءٍ رَّحْمَةً وَعِلْمًا فَاغْفِرْ لِلَّذِينَ تَابُوا وَاتَّبَعُوا سَبِيلَكَ وَقِهِمْ عَذَابَ الْجَحِيمِ ۝ رَبَّنَا وَأَدْخِلْهُمْ جَنَّاتِ عَدْنٍ الَّتِي وَعَدتَّهُمْ وَمَن صَلَحَ مِنْ آبَائِهِمْ وَأَزْوَاجِهِمْ وَذُرِّيَّاتِهِمْ ۚ إِنَّكَ أَنتَ الْعَزِيزُ الْحَكِيمُ',
    transliteration:
      "Rabbana wasi'ta kulla shay'in rahmatan wa 'ilman faghfir lilladhina tabu wattaba'u sabilaka wa qihim 'adhabal-jahim, Rabbana wa adkhilhum jannati 'adnillati wa'adtahum wa man salaha min aba'ihim wa azwajihim wa dhurriyyatihim innaka Antal-'Azizul-Hakim",
    meaningEn:
      'Our Lord! You comprehend all things in Mercy and knowledge, so forgive those who repent and follow Your way and save them from the blazing Fire; and admit them — and the righteous among their parents, spouses, and offspring — into the eternal gardens of Eden.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, നിന്റെ കാരുണ്യവും അറിവും എല്ലാ വസ്തുക്കളെയും ഉൾക്കൊള്ളുന്നു. പശ്ചാത്തപിച്ച് നിന്റെ മാർഗം പിന്തുടരുന്നവർക്ക് നീ പൊറുത്തുതരികയും അവരെയും അവരുടെ മാതാപിതാക്കളിലും കുടുംബങ്ങളിലുമുള്ള സജ്ജനങ്ങളെയും സ്വർഗ്ഗത്തിൽ പ്രവേശിപ്പിക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_q_21_87',
    source: 'Quran 21:87',
    sourceType: 'quran',
    tags: ['distress', 'sad', 'stress', 'yunus', 'relief', 'repentance'],
    titleEn: 'Dua in Distress (Prophet Yunus)',
    titleMl: 'പ്രയാസങ്ങളിലും വിഷമങ്ങളിലും ചൊല്ലേണ്ട ദുആ',
    arabic: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    transliteration: 'La ilaha illa Anta subhanaka inni kuntu minaz-zalimin',
    meaningEn: 'There is no deity except You: glory be to You: I was indeed among the wrongdoers!',
    meaningMl: 'നീയല്ലാതെ ഒരു ആരാധ്യനുമില്ല, നീ എത്രയോ പരിശുദ്ധനാണ്. തീർച്ചയായും ഞാൻ അക്രമികളിൽ പെട്ടവനായിരിക്കുന്നു.',
  },
  {
    id: 'dua_q_59_10',
    source: 'Quran 59:10',
    sourceType: 'quran',
    tags: ['brotherhood', 'heart', 'forgiveness', 'love', 'believers'],
    titleEn: 'Pure Hearts Without Hatred & Brotherhood',
    titleMl: 'ഹൃദയശുദ്ധിക്കും സഹോദരങ്ങൾക്കുമായുള്ള ദുആ',
    arabic:
      'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِّلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَّحِيمٌ',
    transliteration:
      "Rabbanaghfir lana wa li-ikhwaninalladhina sabaquna bil-imani wa la taj'al fi qulubina ghillan lilladhina amanu Rabbana innaka Ra'ufur-Rahim",
    meaningEn:
      'Our Lord! Forgive us and our brothers and sisters who have preceded us in Faith, and put not in our hearts any hatred against those who believe. Our Lord! You are full of kindness, Most Merciful.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങൾക്കും ഞങ്ങൾക്ക് മുമ്പേ വിശ്വസിച്ചു കടന്നുപോയ സഹോദരങ്ങൾക്കും പൊറുത്തുതരേണമേ. വിശ്വാസികളോട് ഞങ്ങളുടെ മനസ്സിൽ ഒരു വിദ്വേഷവും ഉണ്ടാക്കരുതേ.',
  },
  {
    id: 'dua_q_60_4',
    source: 'Quran 60:4',
    sourceType: 'quran',
    tags: ['trust', 'tawakkul', 'repentance'],
    titleEn: 'Trusting & Returning to Allah Alone',
    titleMl: 'അല്ലാഹുവിൽ ഭരമേൽപ്പിക്കാനുള്ള ദുആ',
    arabic: 'رَبَّنَا عَلَيْكَ تَوَكَّلْنَا وَإِلَيْكَ أَنَبْنَا وَإِلَيْكَ الْمَصِيرُ',
    transliteration: "Rabbana 'alayka tawakkalna wa ilayka anabna wa ilaykal-masir",
    meaningEn: 'Our Lord! In You alone we put our trust, to You alone we turn in repentance, and to You alone is our final return.',
    meaningMl: 'ഞങ്ങളുടെ റബ്ബേ, നിന്നിൽ ഞങ്ങൾ ഭരമേൽപ്പിക്കുന്നു, നിന്നിലേക്ക് ഞങ്ങൾ മടങ്ങുന്നു, നിന്നിലേക്കാണ് ഞങ്ങളുടെ അന്ത്യമടക്കം.',
  },
  {
    id: 'dua_q_60_5',
    source: 'Quran 60:5',
    sourceType: 'quran',
    tags: ['protection', 'trial', 'forgiveness'],
    titleEn: 'Protection from Trials & Forgiveness',
    titleMl: 'പരീക്ഷണങ്ങളിൽ നിന്നുള്ള കാവലിന്',
    arabic: 'رَبَّنَا لَا تَجْعَلْنَا فِتْنَةً لِّلَّذِينَ كَفَرُوا وَاغْفِرْ لَنَا رَبَّنَا ۖ إِنَّكَ أَنتَ الْعَزِيزُ الْحَكِيمُ',
    transliteration:
      "Rabbana la taj'alna fitnatan lilladhina kafaru waghfir lana Rabbana innaka Antal-'Azizul-Hakim",
    meaningEn:
      'Our Lord! Make us not a trial for the unbelievers, and forgive us, our Lord! For You are the Exalted in Might, the Wise.',
    meaningMl:
      'ഞങ്ങളുടെ റബ്ബേ, സത്യനിഷേധികൾക്ക് ഞങ്ങളെ ഒരു പരീക്ഷണമാക്കരുതേ. ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങൾക്ക് പൊറുത്തുതരേണമേ. നീ പ്രതാപിയും യുക്തിമാനുമാണ്.',
  },
  {
    id: 'dua_q_66_8',
    source: 'Quran 66:8',
    sourceType: 'quran',
    tags: ['light', 'noor', 'forgiveness', 'akhirah'],
    titleEn: 'Perfecting Our Light & Forgiveness',
    titleMl: 'പ്രകാശവും പാപമോചനവും പൂർത്തിയാക്കാൻ',
    arabic: 'رَبَّنَا أَتْمِمْ لَنَا نُورَنَا وَاغْفِرْ لَنَا ۖ إِنَّكَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration: "Rabbana atmim lana nurana waghfir lana innaka 'ala kulli shay'in Qadir",
    meaningEn: 'Our Lord! Keep perfect our light for us and grant us forgiveness. Verily, You are Able to do all things.',
    meaningMl: 'ഞങ്ങളുടെ റബ്ബേ, ഞങ്ങളുടെ പ്രകാശം ഞങ്ങൾക്ക് പൂർത്തിയാക്കിത്തരുകയും ഞങ്ങൾക്ക് പൊറുത്തുതരികയും ചെയ്യേണമേ. തീർച്ചയായും നീ എല്ലാ കാര്യത്തിനും കഴിവുള്ളവനാണ്.',
  },
  {
    id: 'dua_h_muslim_huda',
    source: 'Sahih Muslim',
    sourceType: 'hadith',
    tags: ['guidance', 'piety', 'chastity', 'independence', 'rizq'],
    titleEn: 'Guidance, Piety, Purity & Contentment',
    titleMl: 'സന്മാർഗ്ഗവും ഭക്തിയും ഐശ്വര്യവും',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',
    transliteration: "Allahumma inni as'alukal-huda wat-tuqa wal-'afafa wal-ghina",
    meaningEn: 'O Allah, I ask of You guidance, piety, chastity, and independence from creation.',
    meaningMl: 'അല്ലാഹുവേ, നിന്നോട് ഞാൻ സന്മാർഗ്ഗവും ഭക്തിയും പവിത്രതയും മനസ്സിന്റെ ഐശ്വര്യവും ചോദിക്കുന്നു.',
  },
  {
    id: 'dua_h_muslim_musarrif',
    source: 'Sahih Muslim',
    sourceType: 'hadith',
    tags: ['heart', 'obedience', 'iman'],
    titleEn: 'Turning Hearts Toward Obedience',
    titleMl: 'ഹൃദയത്തെ അനുസരണത്തിലേക്ക് തിരിക്കാൻ',
    arabic: 'اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ',
    transliteration: "Allahumma musarrifal-qulubi sarrif qulubana 'ala ta'atik",
    meaningEn: 'O Allah, Turner of hearts, turn our hearts toward Your obedience.',
    meaningMl: 'ഹൃദയങ്ങളെ തിരിക്കുന്ന അല്ലാഹുവേ, ഞങ്ങളുടെ ഹൃദയങ്ങളെ നിന്റെ അനുസരണത്തിലേക്ക് തിരിക്കേണമേ.',
  },
  {
    id: 'dua_h_tirmidhi_muqallib',
    source: 'Tirmidhi, Mustadrak',
    sourceType: 'hadith',
    tags: ['heart', 'deen', 'steadfastness', 'faith'],
    titleEn: 'Firm Heart Upon Religion',
    titleMl: 'ദീനിൽ ഹൃദയം ഉറപ്പിച്ചു നിർത്താൻ',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    transliteration: "Ya muqallibal-qulubi thabbit qalbi 'ala dinik",
    meaningEn: 'O Controller of the hearts, make my heart firm in Your religion.',
    meaningMl: 'ഹൃദയങ്ങളെ മാറ്റിമറിക്കുന്നവനേ, എന്റെ ഹൃദയത്തെ നിന്റെ ദീനിൽ ഉറപ്പിച്ചു നിർത്തേണമേ.',
  },
  {
    id: 'dua_h_bukhari_hasanah',
    source: 'Bukhari, Muslim',
    sourceType: 'hadith',
    tags: ['good', 'dunya', 'akhirah', 'protection'],
    titleEn: 'Good in Both Worlds (Hadith)',
    titleMl: 'ഇരുലോക നന്മയ്ക്കും കാവലിനുമുള്ള ദുആ',
    arabic: 'اللَّهُمَّ آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      "Allahumma atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar",
    meaningEn: 'O Allah, grant us good in this world and good in the Hereafter and save us from the punishment of the Hellfire.',
    meaningMl: 'അല്ലാഹുവേ, ഞങ്ങൾക്ക് ദുനിയാവിലും ആഖിറത്തിലും നന്മ നൽകുകയും നരകശിക്ഷയിൽ നിന്ന് രക്ഷിക്കുകയും ചെയ്യേണമേ.',
  },
  {
    id: 'dua_h_bukhari_laziness',
    source: 'Sahih al-Bukhari',
    sourceType: 'hadith',
    tags: ['laziness', 'protection', 'courage', 'grave', 'trials', 'focus'],
    titleEn: 'Refuge from Laziness, Cowardice & Trials',
    titleMl: 'മടിയിൽ നിന്നും പരീക്ഷണങ്ങളിൽ നിന്നും കാവൽ',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ وَالْجُبْنِ وَالْهَرَمِ وَالْبُخْلِ وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ',
    transliteration:
      "Allahumma inni a'udhu bika minal-'ajzi wal-kasali wal-jubni wal-harami wal-bukhl, wa a'udhu bika min 'adhabil-qabri wa a'udhu bika min fitnatil-mahya wal-mamat",
    meaningEn:
      'O Allah, I seek Your protection from inability, laziness, cowardice, senility, and miserliness; from the punishment of the grave; and from the mischief of life and death.',
    meaningMl:
      'അല്ലാഹുവേ, അശക്തി, മടി, ഭീരുത്വം, വാർദ്ധക്യദുരിതം, പിശുക്ക് എന്നിവയിൽ നിന്നും ഖബർ ശിക്ഷയിൽ നിന്നും ജീവിതത്തിലെയും മരണത്തിലെയും പരീക്ഷണങ്ങളിൽ നിന്നും നിന്നോട് ഞാൻ അഭയം തേടുന്നു.',
  },
  {
    id: 'dua_h_tirmidhi_prophet_good',
    source: 'Tirmidhi',
    sourceType: 'hadith',
    tags: ['prophet', 'comprehensive', 'good', 'protection', 'help'],
    titleEn: 'All Good Asked by Prophet Muhammad ﷺ',
    titleMl: 'നബി ﷺ ചോദിച്ച എല്ലാ നന്മകളും തേടൽ',
    arabic:
      'اللَّهُمَّ إِنَّا نَسْأَلُكَ مِنْ خَيْرِ مَا سَأَلَكَ مِنْهُ نَبِيُّكَ مُحَمَّدٌ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ وَنَعُوذُ بِكَ مِنْ شَرِّ مَا اسْتَعَاذَكَ مِنْهُ نَبِيُّكَ مُحَمَّدٌ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ وَأَنْتَ الْمُسْتَعَانُ وَعَلَيْكَ الْبَلَاغُ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration:
      "Allahumma inna nas'aluka min khayri ma sa'alaka minhu Nabiyyuka Muhammadun sallallahu 'alayhi wa sallam, wa na'udhu bika min sharri masta'adhaka minhu Nabiyyuka Muhammadun sallallahu 'alayhi wa sallam, wa Antal-Musta'anu wa 'alaykal-balagh, wa la hawla wa la quwwata illa billah",
    meaningEn:
      'O Allah, we ask You for all the good things asked by Your Prophet Muhammad ﷺ and seek Your protection from all evil things from which Your Prophet sought protection. You are the One whose help is sought, and there is no power or strength except with Allah.',
    meaningMl:
      'അല്ലാഹുവേ, നിന്റെ പ്രവാചകൻ മുഹമ്മദ് നബി ﷺ നിന്നോട് ചോദിച്ച എല്ലാ നന്മകളും ഞങ്ങൾ ചോദിക്കുന്നു. അവിടുന്ന് നിന്നോട് കാവൽ തേടിയ എല്ലാ തിന്മകളിൽ നിന്നും ഞങ്ങൾ അഭയം തേടുന്നു. അല്ലാഹുവിനെക്കൊണ്ടല്ലാതെ യാതൊരു ശക്തിയും കഴിവും ഇല്ല.',
  },
  {
    id: 'dua_h_mustadrak_afiyah',
    source: 'Mustadrak',
    sourceType: 'hadith',
    tags: ['afiyah', 'wellbeing', 'health', 'family', 'wealth', 'forgiveness'],
    titleEn: 'Forgiveness & Wellbeing (Afiyah)',
    titleMl: 'ദീനിലും കുടുംബത്തിലും സൗഖ്യത്തിനുള്ള ദുആ',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي',
    transliteration: "Allahumma inni as'alukal-'afwa wal-'afiyata fi dini wa dunyaya wa ahli wa mali",
    meaningEn: 'O Allah, I seek Your forgiveness and wellbeing in my religion, my worldly life, my family, and my wealth.',
    meaningMl: 'അല്ലാഹുവേ, എന്റെ ദീനിലും ദുനിയാവിലും എന്റെ കുടുംബത്തിലും സമ്പത്തിലും നിന്നോട് ഞാൻ മാപ്പും സൗഖ്യവും ചോദിക്കുന്നു.',
  },
  {
    id: 'dua_h_mustadrak_jannah',
    source: 'Mustadrak',
    sourceType: 'hadith',
    tags: ['mercy', 'forgiveness', 'paradise', 'jannah', 'righteousness'],
    titleEn: 'Causes of Mercy, Safety & Paradise',
    titleMl: 'കാരുണ്യവും പാപമോചനവും സ്വർഗ്ഗവും',
    arabic:
      'اللَّهُمَّ إِنَّا نَسْأَلُكَ مُوجِبَاتِ رَحْمَتِكَ وَعَزَائِمَ مَغْفِرَتِكَ وَالسَّلَامَةَ مِنْ كُلِّ إِثْمٍ وَالْغَنِيمَةَ مِنْ كُلِّ بِرٍّ وَالْفَوْزَ بِالْجَنَّةِ وَالنَّجَاةَ مِنَ النَّارِ',
    transliteration:
      "Allahumma inna nas'aluka mujibati rahmatik, wa 'aza'ima maghfiratik, was-salamata min kulli ithm, wal-ghanimata min kulli birr, wal-fawza bil-jannati wan-najata minan-nar",
    meaningEn:
      'O Allah, we ask You for what ensures Your mercy and forgiveness, safety from every sin, a share of every good deed, success in attaining Paradise, and deliverance from Hell.',
    meaningMl:
      'അല്ലാഹുവേ, നിന്റെ കാരുണ്യത്തിനും പാപമോചനത്തിനും കാരണമാകുന്ന കാര്യങ്ങളും എല്ലാ പാപങ്ങളിൽ നിന്നുള്ള സുരക്ഷയും എല്ലാ നന്മകളിലും പങ്കാളിത്തവും സ്വർഗ്ഗവിജയവും നരകമോചനവും നിന്നോട് ഞങ്ങൾ ചോദിക്കുന്നു.',
  },
  {
    id: 'dua_h_tirmidhi_love',
    source: 'Tirmidhi',
    sourceType: 'hadith',
    tags: ['love', 'deeds', 'sincerity'],
    titleEn: 'Seeking the Love of Allah',
    titleMl: 'അല്ലാഹുവിന്റെ സ്നേഹം നേടാനുള്ള ദുആ',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ وَحُبَّ مَنْ يُحِبُّكَ وَالْعَمَلَ الَّذِي يُبَلِّغُنِي حُبَّكَ',
    transliteration:
      "Allahumma inni as'aluka hubbaka wa hubba man yuhibbuka wal-'amalalladhi yuballighuni hubbak",
    meaningEn:
      'O Allah, I beg of You Your love, the love of those who love You, and the deeds that bring me to Your love.',
    meaningMl:
      'അല്ലാഹുവേ, നിന്നോട് നിന്റെ സ്നേഹവും നിന്നെ സ്നേഹിക്കുന്നവരുടെ സ്നേഹവും നിന്റെ സ്നേഹത്തിലേക്ക് എന്നെ എത്തിക്കുന്ന കർമ്മങ്ങളും ഞാൻ ചോദിക്കുന്നു.',
  },
  {
    id: 'dua_h_tirmidhi_dhikr',
    source: 'Tirmidhi',
    sourceType: 'hadith',
    tags: ['dhikr', 'gratitude', 'shukr', 'worship', 'prayer'],
    titleEn: 'Help in Dhikr, Gratitude & Worship',
    titleMl: 'ദിക്റിനും നന്ദിക്കും നല്ല ആരാധനയ്ക്കും',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    transliteration: "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatik",
    meaningEn: 'O Allah, help me in remembering You, thanking You, and perfecting Your worship.',
    meaningMl: 'അല്ലാഹുവേ, നിന്നെ സ്മരിക്കാനും നിനക്ക് നന്ദി കാണിക്കാനും നിനക്ക് ഭംഗിയായി ഇബാദത്ത് ചെയ്യാനും എന്നെ സഹായിക്കേണമേ.',
  },
  {
    id: 'dua_h_ibn_majah_knowledge',
    source: 'Ibn Majah',
    sourceType: 'hadith',
    tags: ['knowledge', 'study', 'morning', 'rizq', 'sustenance', 'deeds'],
    titleEn: 'Beneficial Knowledge, Pure Rizq & Accepted Deeds',
    titleMl: 'ഉപകാരപ്രദമായ അറിവും ശുദ്ധമായ ഉപജീവനവും',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا',
    transliteration: "Allahumma inni as'aluka 'ilman nafi'an wa rizqan tayyiban wa 'amalan mutaqabbalan",
    meaningEn: 'O Allah, I ask of You beneficial knowledge, goodly sustenance, and accepted acts of worship.',
    meaningMl: 'അല്ലാഹുവേ, നിന്നോട് ഞാൻ ഉപകാരപ്രദമായ അറിവും ശുദ്ധമായ ഉപജീവനവും സ്വീകരിക്കപ്പെടുന്ന സൽകർമ്മങ്ങളും ചോദിക്കുന്നു.',
  },
  {
    id: 'dua_h_bukhari_sin_debt',
    source: 'Sahih al-Bukhari',
    sourceType: 'hadith',
    tags: ['protection', 'debt', 'sin', 'grave', 'trials'],
    titleEn: 'Protection from Sin, Debt & Trials',
    titleMl: 'പാപത്തിൽ നിന്നും കടബാധ്യതയിൽ നിന്നും കാവൽ',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ وَأَعُوذُ بِكَ مِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْمَأْثَمِ وَالْمَغْرَمِ',
    transliteration:
      "Allahumma inni a'udhu bika min 'adhabil-qabri wa a'udhu bika min fitnatil-masihid-dajjali wa a'udhu bika min fitnatil-mahya wal-mamat, Allahumma inni a'udhu bika minal-ma'thami wal-maghram",
    meaningEn:
      'O Allah, I seek Your protection from the torment of the grave, the trial of the False Messiah, the trials of life and death, and from sin and heavy debt.',
    meaningMl:
      'അല്ലാഹുവേ, ഖബർ ശിക്ഷയിൽ നിന്നും ദജ്ജാലിന്റെ ഫിത്നയിൽ നിന്നും ജീവിത-മരണ പരീക്ഷണങ്ങളിൽ നിന്നും നിന്നോട് ഞാൻ കാവൽ തേടുന്നു. അല്ലാഹുവേ, പാപത്തിൽ നിന്നും കടബാധ്യതയിൽ നിന്നും നിന്നോട് ഞാൻ അഭയം തേടുന്നു.',
  },
  {
    id: 'dua_h_ahmad_all_good',
    source: 'Ahmad, Mustadrak',
    sourceType: 'hadith',
    tags: ['comprehensive', 'good', 'protection', 'speech', 'deeds'],
    titleEn: 'All Good Soon or Late & Safety from Evil',
    titleMl: 'അറിയുന്നതും അറിയാത്തതുമായ എല്ലാ നന്മകളും',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنَ الْخَيْرِ كُلِّهِ عَاجِلِهِ وَآجِلِهِ مَا عَلِمْتُ مِنْهُ وَمَا لَمْ أَعْلَمْ وَأَعُوذُ بِكَ مِنَ النَّارِ وَمَا قَرَّبَ إِلَيْهِ مِنْ قَوْلٍ أَوْ عَمَلٍ',
    transliteration:
      "Allahumma inni as'aluka minal-khayri kullihi 'ajilihi wa ajilihi ma 'alimtu minhu wa ma lam a'lam, wa a'udhu bika minan-nari wa ma qarraba ilayha min qawlin aw 'amal",
    meaningEn:
      'O Allah, I ask You for all good whether it comes soon or late, whether I know it or not, and I seek Your protection from the Fire and all words or deeds that lead near it.',
    meaningMl:
      'അല്ലാഹുവേ, പെട്ടെന്നുള്ളതും പിന്നീടുള്ളതുമായ, എനിക്ക് അറിയുന്നതും അറിയാത്തതുമായ എല്ലാ നന്മകളും നിന്നോട് ഞാൻ ചോദിക്കുന്നു. നരകത്തിലേക്ക് അടുപ്പിക്കുന്ന എല്ലാ വാക്കിൽ നിന്നും പ്രവർത്തിയിൽ നിന്നും ഞാൻ അഭയം തേടുന്നു.',
  },
  {
    id: 'dua_h_mustadrak_hayyu_qayyum',
    source: 'Mustadrak',
    sourceType: 'hadith',
    tags: ['relief', 'stress', 'help', 'reliance', 'affairs'],
    titleEn: 'Ya Hayyu Ya Qayyum (Set All Affairs Right)',
    titleMl: 'എല്ലാ കാര്യങ്ങളും നേരെയാകാനുള്ള ദുആ',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    transliteration:
      "Ya Hayyu Ya Qayyumu birahmatika astaghithu aslih li sha'ni kullahu wa la takilni ila nafsi tarfata 'ayn",
    meaningEn:
      'O Everlasting and All-Sustainer, in Your mercy I earnestly seek relief; set right all my affairs and do not leave me to myself for even the blink of an eye.',
    meaningMl:
      'എന്നെന്നും ജീവിച്ചിരിക്കുന്നവനും എല്ലാം നിയന്ത്രിക്കുന്നവനുമായ അല്ലാഹുവേ, നിന്റെ കാരുണ്യത്താൽ ഞാൻ സഹായം തേടുന്നു. എന്റെ എല്ലാ കാര്യങ്ങളും നീ നന്നാക്കിത്തരേണമേ, കണ്ണിമവെട്ടുന്ന നേരം പോലും എന്നെ എന്റെ തന്നെ കാര്യങ്ങളിൽ ഏൽപ്പിക്കരുതേ.',
  },
  {
    id: 'dua_h_bukhari_noor',
    source: 'Bukhari, Muslim',
    sourceType: 'hadith',
    tags: ['light', 'noor', 'heart', 'tongue', 'morning', 'peace'],
    titleEn: 'Dua of Light (Noor in Heart & All Directions)',
    titleMl: 'ഹൃദയത്തിലും ജീവിതത്തിലും പ്രകാശം നിറയ്ക്കാൻ',
    arabic:
      'اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا وَفِي لِسَانِي نُورًا وَفِي بَصَرِي نُورًا وَاجْعَلْ فِي سَمْعِي نُورًا وَعَنْ يَمِينِي نُورًا وَعَنْ يَسَارِي نُورًا وَفَوْقِي نُورًا وَتَحْتِي نُورًا وَأَمَامِي نُورًا وَخَلْفِي نُورًا وَاجْعَلْ لِي نُورًا',
    transliteration:
      "Allahummaj'al fi qalbi nuran wa fi lisani nuran wa fi basari nuran waj'al fi sam'i nuran wa 'an yamini nuran wa 'an yasari nuran wa fawqi nuran wa tahti nuran wa amami nuran wa khalfi nuran waj'al li nura",
    meaningEn:
      'O Allah, pour Your light into my heart, my tongue, my sight, and my hearing; shed light on my right, my left, above me, below me, before me, behind me, and grant me light.',
    meaningMl:
      'അല്ലാഹുവേ, എന്റെ ഹൃദയത്തിലും നാവിലും കാഴ്ചയിലും കേൾവിയിലും നീ പ്രകാശം നൽകേണമേ. എന്റെ വലത്തും ഇടത്തും മുകളിലും താഴെയും മുന്നിലും പിന്നിലും എനിക്കായും നീ പ്രകാശം നിറയ്ക്കേണമേ.',
  },
  {
    id: 'dua_h_tahajjud_hamd',
    source: 'Bukhari, Muslim',
    sourceType: 'hadith',
    tags: ['praise', 'night', 'tahajjud', 'forgiveness', 'trust'],
    titleEn: 'All Praise to Light of the Heavens & Complete Forgiveness',
    titleMl: 'തഹജ്ജുദിലെ പ്രശംസയുടെയും പാപമോചനത്തിന്റെയും ദുആ',
    arabic:
      'اللَّهُمَّ لَكَ الْحَمْدُ أَنْتَ نُورُ السَّمَوَاتِ وَالْأَرْضِ وَمَنْ فِيهِنَّ وَلَكَ الْحَمْدُ أَنْتَ قَيِّمُ السَّمَوَاتِ وَالْأَرْضِ وَمَنْ فِيهِنَّ وَلَكَ الْحَمْدُ أَنْتَ الْحَقُّ وَوَعْدُكَ الْحَقُّ وَقَوْلُكَ الْحَقُّ وَلِقَاؤُكَ حَقٌّ وَالْجَنَّةُ حَقٌّ وَالنَّارُ حَقٌّ وَالسَّاعَةُ حَقٌّ اللَّهُمَّ لَكَ أَسْلَمْتُ وَبِكَ آمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَإِلَيْكَ أَنَبْتُ وَبِكَ خَاصَمْتُ وَإِلَيْكَ حَاكَمْتُ فَاغْفِرْ لِي مَا قَدَّمْتُ وَمَا أَخَّرْتُ وَمَا أَسْرَرْتُ وَمَا أَعْلَنْتُ أَنْتَ إِلَهِي لَا إِلَهَ إِلَّا أَنْتَ',
    transliteration:
      "Allahumma lakal-hamdu Anta nurus-samawati wal-ardi wa man fihinn, wa lakal-hamdu Anta Qayyimus-samawati wal-ardi wa man fihinn, wa lakal-hamdu Antal-Haqqu wa wa'dukal-haqqu wa qawlukal-haqqu wa liqa'uka haqqun wal-jannatu haqqun wan-naru haqqun was-sa'atu haqq. Allahumma laka aslamtu wa bika amantu wa 'alayka tawakkaltu wa ilayka anabtu wa bika khasamtu wa ilayka hakamtu faghfir li ma qaddamtu wa ma akhkhartu wa ma asrartu wa ma a'lantu Anta Ilahi la ilaha illa Ant",
    meaningEn:
      'O Allah, to You belongs all praise; You are the Light and Sustainer of the heavens and earth; You are the Truth, and Your promise, word, meeting, Paradise, Hell, and the Hour are true. To You I submit, believe, trust, and turn; forgive my past and future sins, secret and open — there is no deity except You.',
    meaningMl:
      'അല്ലാഹുവേ, ആകാശഭൂമികളുടെ പ്രകാശവും നിയന്താവുമായ നിനക്കാണ് സർവ്വസ്തുതിയും. നീ സത്യമാണ്, നിന്റെ വാഗ്ദാനവും സ്വർഗ്ഗവും നരകവും സത്യമാണ്. നിന്നിൽ ഞാൻ സമർപ്പിക്കുകയും വിശ്വസിക്കുകയും ഭരമേൽപ്പിക്കുകയും ചെയ്യുന്നു. എന്റെ മുൻകഴിഞ്ഞതും പിന്നീടുള്ളതും രഹസ്യവും പരസ്യവുമായ പാപങ്ങൾ പൊറുത്തുതരേണമേ.',
  },
  {
    id: 'dua_h_muslim_aslih_deen',
    source: 'Sahih Muslim',
    sourceType: 'hadith',
    tags: ['deen', 'dunya', 'akhirah', 'life', 'good', 'comprehensive'],
    titleEn: 'Rectifying Deen, Dunya & Hereafter',
    titleMl: 'ദീനും ദുനിയാവും ആഖിറത്തും നന്നാകാനുള്ള ദുആ',
    arabic:
      'اللَّهُمَّ أَصْلِحْ لِي دِينِيَ الَّذِي هُوَ عِصْمَةُ أَمْرِي وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ وَاجْعَلِ الْمَوْتَ رَاحَةً لِي فِي كُلِّ شَرٍّ',
    transliteration:
      "Allahumma aslih li diniyalladhi huwa 'ismatu amri wa aslih li dunyayallati fiha ma'ashi wa aslih li akhiratillati fiha ma'adi waj'alil-hayata ziyadatan li fi kulli khayr waj'alil-mawta rahatan li fi kulli sharr",
    meaningEn:
      'O Allah, set aright my religion which is the safeguard of all my affairs, set aright my worldly life in which is my livelihood, set aright my Hereafter unto which I return, make my life a source of increase in every good, and make death a relief for me from every evil.',
    meaningMl:
      'അല്ലാഹുവേ, എന്റെ എല്ലാ കാര്യങ്ങളുടെയും സംരക്ഷണമായ എന്റെ ദീനും എന്റെ ജീവിതമാർഗ്ഗമായ ദുനിയാവും ഞാൻ മടങ്ങിച്ചെല്ലുന്ന ആഖിറത്തും എനിക്ക് നന്നാക്കിത്തരേണമേ. ജീവിതത്തെ എല്ലാ നന്മകളിലും വർദ്ധനവും മരണത്തെ എല്ലാ തിന്മകളിൽ നിന്നും ആശ്വാസവുമാക്കേണമേ.',
  },
];

/**
 * Compact prompt catalog summarizing all 39 learned Duas for Vibey's AI instructions.
 */
export function buildDuaKnowledgePrompt(lang: Language, userQuery = ''): string {
  const q = userQuery.toLowerCase().trim();
  const wantsDua =
    /(dua|prayer|zikr|dhikr|rabbi|rabbana|allahumma|supplication|ദുആ|പ്രാർത്ഥന|ദിക്ർ)/i.test(q);
  const terms = q
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3)
    .slice(0, 10);

  const scored = COMPREHENSIVE_DUAS.map((d) => {
    const hay = `${d.titleEn} ${d.titleMl} ${d.tags.join(' ')} ${d.meaningEn} ${d.meaningMl}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (hay.includes(t)) score += 2;
    }
    return { dua: d, score };
  }).filter((item) => item.score > 0);

  scored.sort((a, b) => b.score - a.score);
  const selected =
    scored.length > 0
      ? scored.slice(0, 4).map((s) => s.dua)
      : wantsDua
        ? COMPREHENSIVE_DUAS.slice(0, 4)
        : [];

  if (selected.length === 0) {
    return 'DUA KNOWLEDGE: You know 39 authentic Quranic and Hadith Duas (available in Dew Library). Share authentic Arabic duas with meaning when relevant.';
  }

  const lines = selected.map(
    (d, i) =>
      `${i + 1}. ${d.source} (${d.titleEn})\n   Arabic: ${d.arabic}\n   Meaning: ${lang === 'ml' ? d.meaningMl : d.meaningEn}`
  );
  return `RELEVANT AUTHENTIC DUAS:\n${lines.join('\n')}`;
}
