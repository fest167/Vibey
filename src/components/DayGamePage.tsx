import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import { Vibey3D } from './Vibey3D';
import type { Language, UserGameProgress, VibeyMood, VibeyState } from '../types';

export interface StoryScene {
  id: string;
  stepNumber: number;
  timeOfDay: 'dawn' | 'morning' | 'noon' | 'afternoon' | 'sunset' | 'night';
  titleEn: string;
  titleMl: string;
  promptEn: string;
  promptMl: string;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningMl: string;
  actionLabelEn: string;
  actionLabelMl: string;
  vibeyMood: VibeyMood;
  points: number;
  choiceQuestion?: {
    questionEn: string;
    questionMl: string;
    options: Array<{
      id: string;
      labelEn: string;
      labelMl: string;
      isBest: boolean;
      feedbackEn: string;
      feedbackMl: string;
    }>;
  };
}

export const STORY_SCENES: StoryScene[] = [
  {
    id: 'wake_up',
    stepNumber: 1,
    timeOfDay: 'dawn',
    titleEn: 'Scene 1 · Waking Up at Fajr',
    titleMl: 'രംഗം 1 · പ്രഭാതത്തിൽ ഉണരുമ്പോൾ',
    promptEn:
      'Assalamu Alaikum! A brand new morning has begun. Before getting out of bed, recite the Waking-Up Zikr displayed on screen!',
    promptMl:
      'അസ്സലാമു അലൈക്കും! പുതിയൊരു പ്രഭാതം വിരിഞ്ഞു. കിടക്കയിൽ നിന്ന് എഴുന്നേൽക്കുമ്പോൾ തന്നെ ഈ ദിക്ർ ചൊല്ലൂ!',
    arabic:
      'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    transliteration:
      "Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur",
    meaningEn:
      'All praise is for Allah who gave us life after causing us to sleep, and unto Him is the resurrection.',
    meaningMl:
      'നമ്മെ ഉറക്കിയതിന് ശേഷം വീണ്ടും ജീവൻ നൽകിയ അല്ലാഹുവിനാണ് സർവ്വ സ്തുതിയും. അവനിലേക്കാണ് നമ്മുടെ മടക്കം.',
    actionLabelEn: 'I Recited Wake-Up Zikr!',
    actionLabelMl: 'ഉണർന്ന ദിക്ർ ചൊല്ലി!',
    vibeyMood: 'happy',
    points: 15,
  },
  {
    id: 'washroom',
    stepNumber: 2,
    timeOfDay: 'dawn',
    titleEn: 'Scene 2 · Entering the Washroom',
    titleMl: 'രംഗം 2 · വൃത്തിയാകാൻ പ്രവേശിക്കുമ്പോൾ',
    promptEn:
      'Time to freshen up for Wudu! Step in with your left foot and recite this brief protective Dua.',
    promptMl:
      'വുളൂഅ് ചെയ്യാൻ തയ്യാറാകാം. ഇടതുകാൽ വെച്ച് പ്രവേശിക്കുമ്പോൾ ഈ പ്രാർത്ഥന ചൊല്ലൂ.',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ',
    transliteration: "Allahumma inni a'udhu bika minal-khubuthi wal-khaba'ith",
    meaningEn: 'O Allah, I seek refuge in You from all impure and harmful things.',
    meaningMl:
      'അല്ലാഹുവേ, എല്ലാവിധ മാലിന്യങ്ങളിൽ നിന്നും തിന്മകളിൽ നിന്നും നിന്നോട് ഞാൻ അഭയം തേടുന്നു.',
    actionLabelEn: 'Recite & Freshen Up',
    actionLabelMl: 'ചൊല്ലി വൃത്തിയായി',
    vibeyMood: 'main',
    points: 10,
  },
  {
    id: 'dressing',
    stepNumber: 3,
    timeOfDay: 'morning',
    titleEn: 'Scene 3 · Getting Dressed with Gratitude',
    titleMl: 'രംഗം 3 · വസ്ത്രം ധരിക്കുമ്പോൾ',
    promptEn:
      'Putting on clean clothes! Start from your right sleeve and thank Allah with the Dressing Zikr.',
    promptMl:
      'വൃത്തിയുള്ള വസ്ത്രം ധരിക്കുമ്പോൾ വലതു ഭാഗം ആദ്യം ധരിച്ച് അല്ലാഹുവിന് നന്ദി പറയൂ.',
    arabic:
      'الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا الثَّوْبَ وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    transliteration:
      'Alhamdu lillahil-ladhi kasani hadhath-thawba wa razaqanihi min ghayri hawlin minni wa la quwwah',
    meaningEn:
      'Praise be to Allah who has clothed me with this garment and provided it for me without any might or power from myself.',
    meaningMl:
      'എന്റെ യാതൊരു കഴിവോ ശക്തിയോ കൂടാതെ എനിക്ക് ഈ വസ്ത്രം നൽകിയ അല്ലാഹുവിനാണ് സർവ്വ സ്തുതിയും.',
    actionLabelEn: 'Say Dressing Zikr',
    actionLabelMl: 'വസ്ത്ര ദിക്ർ ചൊല്ലി',
    vibeyMood: 'reading',
    points: 10,
  },
  {
    id: 'leaving_home',
    stepNumber: 4,
    timeOfDay: 'morning',
    titleEn: 'Scene 4 · Leaving Home Safely',
    titleMl: 'രംഗം 4 · വീട്ടിൽ നിന്ന് പുറത്തിറങ്ങുമ്പോൾ',
    promptEn:
      'Ready to go for study or work! Recite the Dua for leaving home so angels guard your path.',
    promptMl:
      'പഠിക്കാനോ ജോലിക്കോ പുറപ്പെടുകയാണോ? അല്ലാഹുവിൽ ഭരമേൽപ്പിച്ച് ഈ ദിക്ർ ചൊല്ലി ഇറങ്ങൂ.',
    arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Bismillahi tawakkaltu alallahi wa la hawla wa la quwwata illa billah',
    meaningEn:
      'In the name of Allah, I place my trust in Allah; there is no might nor power except through Allah.',
    meaningMl:
      'അല്ലാഹുവിന്റെ നാമത്തിൽ, ഞാൻ അവനിൽ ഭരമേൽപ്പിക്കുന്നു. അല്ലാഹുവിലൂടെയല്ലാതെ യാതൊരു ശക്തിയുമില്ല.',
    actionLabelEn: 'Trust Allah & Step Out',
    actionLabelMl: 'തവക്കുൽ ചൊല്ലി ഇറങ്ങി',
    vibeyMood: 'standing',
    points: 15,
  },
  {
    id: 'meal_time',
    stepNumber: 5,
    timeOfDay: 'noon',
    titleEn: 'Scene 5 · Noon Meal & Gratitude',
    titleMl: 'രംഗം 5 · ഉച്ചഭക്ഷണ സമയത്ത്',
    promptEn:
      'Before tasting your meal, say Bismillah; afterwards praise Allah for nourishing you!',
    promptMl:
      'ഭക്ഷണം കഴിക്കുന്നതിന് മുമ്പ് ബിസ്മില്ലാഹ് പറയാനും ശേഷം അല്ലാഹുവിനെ സ്തുതിക്കാനും മറക്കല്ലേ.',
    arabic:
      'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
    transliteration: 'Alhamdu lillahil-ladhi at-amana wa saqana wa ja-alana muslimin',
    meaningEn:
      'All praise is for Allah who fed us, gave us drink, and made us Muslims.',
    meaningMl:
      'നമുക്ക് ഭക്ഷണവും വെള്ളവും നൽകുകയും നമ്മെ മുസ്‌ലിംകളാക്കുകയും ചെയ്ത അല്ലാഹുവിന് സർവ്വ സ്തുതിയും.',
    actionLabelEn: 'Say Meal Zikr',
    actionLabelMl: 'ഭക്ഷണ ദിക്ർ ചൊല്ലി',
    vibeyMood: 'happy',
    points: 10,
  },
  {
    id: 'kindness_choice',
    stepNumber: 6,
    timeOfDay: 'afternoon',
    titleEn: 'Scene 6 · Vibe in Values Challenge',
    titleMl: 'രംഗം 6 · മൂല്യബോധ പരീക്ഷണം',
    promptEn:
      'Your friend accidentally drops their books in the hallway while everyone watches. What does Vibey do?',
    promptMl:
      'നിങ്ങളുടെ കൂട്ടുകാരന്റെ പുസ്തകങ്ങൾ എല്ലാവരുടെയും മുന്നിൽ താഴെ വീണു. വൈബിയും നിങ്ങളും എന്താണ് ചെയ്യുക?',
    arabic: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ',
    transliteration: 'Khayrun-nasi anfa-uhum lin-nas',
    meaningEn: 'The best of people are those who are most beneficial to people.',
    meaningMl: 'മനുഷ്യരിൽ ഏറ്റവും ഉത്തമൻ മറ്റുള്ളവർക്ക് ഉപകാരം ചെയ്യുന്നവനാണ്.',
    actionLabelEn: 'Complete Kindness Scene',
    actionLabelMl: 'സഹായം പൂർത്തിയാക്കി',
    vibeyMood: 'smile',
    points: 20,
    choiceQuestion: {
      questionEn: 'Pick the Prophetic response:',
      questionMl: 'നല്ല സ്വഭാവം തിരഞ്ഞെടുക്കൂ:',
      options: [
        {
          id: 'help',
          labelEn: 'Smile, help pick up the books, and say a kind word',
          labelMl: 'പുഞ്ചിരിയോടെ പുസ്തകങ്ങൾ എടുത്തു കൊടുക്കുകയും ആശ്വസിപ്പിക്കുകയും ചെയ്യുക',
          isBest: true,
          feedbackEn: 'MashaAllah! Helping a friend with a smile brings mercy and barakah.',
          feedbackMl: 'മാഷാ അല്ലാഹ്! പുഞ്ചിരിയോടെ സഹായിക്കുന്നത് വലിയ പുണ്യമാണ്.',
        },
        {
          id: 'walk',
          labelEn: 'Walk past quickly so nobody notices you',
          labelMl: 'ശ്രദ്ധിക്കാതെ വേഗത്തിൽ നടന്നു പോകുക',
          isBest: false,
          feedbackEn: 'Vibey reminds you: a gentle helping hand builds a caring community!',
          feedbackMl: 'വൈബി ഓർമ്മിപ്പിക്കുന്നു: സഹായിക്കാൻ മുന്നോട്ട് വരുന്നതാണ് ഇസ്‌ലാമിക മൂല്യം!',
        },
      ],
    },
  },
  {
    id: 'evening_zikr',
    stepNumber: 7,
    timeOfDay: 'sunset',
    titleEn: 'Scene 7 · Evening Askar Protection',
    titleMl: 'രംഗം 7 · സായാഹ്ന അസ്കാർ',
    promptEn:
      'As the golden sun sets after Asr, pause for a calm evening Zikr to wrap your heart in peace.',
    promptMl:
      'സൂര്യൻ അസ്തമിക്കുമ്പോൾ മനസ്സിന് ശാന്തി ലഭിക്കാൻ സായാഹ്ന ദിക്ർ ചൊല്ലാം.',
    arabic:
      'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    transliteration:
      "Hasbiyallahu la ilaha illa Huwa 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Adheem",
    meaningEn:
      'Allah is sufficient for me; there is no deity except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.',
    meaningMl:
      'എനിക്ക് അല്ലാഹു മതി. അവനല്ലാതെ ആരാധ്യനില്ല. അവനിൽ ഞാൻ ഭരമേൽപ്പിക്കുന്നു; അവനാണ് മഹത്തായ സിംഹാസനത്തിന്റെ നാഥൻ.',
    actionLabelEn: 'Recite Evening Zikr',
    actionLabelMl: 'സായാഹ്ന ദിക്ർ ചൊല്ലി',
    vibeyMood: 'reading',
    points: 15,
  },
  {
    id: 'bedtime',
    stepNumber: 8,
    timeOfDay: 'night',
    titleEn: 'Scene 8 · Starry Night & Bedtime Zikr',
    titleMl: 'രംഗം 8 · ഉറങ്ങുന്നതിന് മുമ്പുള്ള ദിക്ർ',
    promptEn:
      'What a blessed day! Before closing your eyes tonight, recite the Bedtime Zikr & forgive anyone who hurt you.',
    promptMl:
      'നല്ലൊരു ദിവസം കടന്നുപോയി! ഉറങ്ങുന്നതിന് മുമ്പ് ഈ ദിക്ർ ചൊല്ലി മനസ്സു ശുദ്ധമാക്കൂ.',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismika Allahumma amutu wa ahya',
    meaningEn: 'In Your name, O Allah, I die (sleep) and I live (wake).',
    meaningMl: 'അല്ലാഹുവേ, നിന്റെ നാമത്തിൽ ഞാൻ ഉറങ്ങുകയും ഉണരുകയും ചെയ്യുന്നു.',
    actionLabelEn: 'Complete Day with Bedtime Zikr!',
    actionLabelMl: 'ഉറങ്ങുന്ന ദിക്ർ ചൊല്ലി ദിവസം പൂർത്തിയാക്കി!',
    vibeyMood: 'sleeping',
    points: 20,
  },
];

interface DayGamePageProps {
  language: Language;
  vibeyState: VibeyState;
  mood: VibeyMood;
  talkPulse: number;
  isMuted: boolean;
  gameProgress: UserGameProgress;
  onUpdateProgress: (next: UserGameProgress) => void;
  onSpeakText: (text: string, lang: Language, mood?: VibeyMood, happy?: boolean) => void;
  onPokeVibey: () => void;
}

const SKY_BY_TIME: Record<StoryScene['timeOfDay'], string> = {
  dawn: 'from-[#fff0d6] via-[#ffe2c4] to-[#fde68a]',
  morning: 'from-[#fef9c3] via-[#ffedd5] to-[#bae6fd]',
  noon: 'from-[#fef3c7] via-[#fde68a] to-[#e0f2fe]',
  afternoon: 'from-[#ffedd5] via-[#fed7aa] to-[#fde047]',
  sunset: 'from-[#fed7aa] via-[#fdba74] to-[#f9a8d4]',
  night: 'from-[#1e1b4b] via-[#312e81] to-[#4c1d95]',
};

export function DayGamePage({
  language,
  vibeyState,
  talkPulse,
  isMuted,
  gameProgress,
  onUpdateProgress,
  onSpeakText,
  onPokeVibey,
}: DayGamePageProps) {
  const isMl = language === 'ml';
  const [sceneIndex, setSceneIndex] = useState<number>(() => {
    const firstIncomplete = STORY_SCENES.findIndex(
      (s) => !gameProgress.completedScenes.includes(s.id)
    );
    return firstIncomplete >= 0 ? firstIncomplete : 0;
  });
  const scene = STORY_SCENES[sceneIndex] || STORY_SCENES[0];
  const isNight = scene.timeOfDay === 'night';
  const isCompleted = gameProgress.completedScenes.includes(scene.id);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [choiceFeedback, setChoiceFeedback] = useState<string | null>(null);
  const [webGLFailed, setWebGLFailed] = useState(false);

  const handleCompleteScene = () => {
    if (scene.choiceQuestion && selectedChoice !== 'help') {
      const bestMsg = isMl
        ? 'മൂല്യബോധമുള്ള നല്ല തീരുമാനം തിരഞ്ഞെടുക്കൂ!'
        : 'Pick the kind, Prophetic choice first!';
      setChoiceFeedback(bestMsg);
      return;
    }

    const alreadyDone = gameProgress.completedScenes.includes(scene.id);
    const nextCompleted = alreadyDone
      ? gameProgress.completedScenes
      : [...gameProgress.completedScenes, scene.id];
    const nextPoints = alreadyDone
      ? gameProgress.points
      : gameProgress.points + scene.points;
    const nextStep =
      sceneIndex < STORY_SCENES.length - 1 ? sceneIndex + 1 : sceneIndex;

    onUpdateProgress({
      date: new Date().toISOString().slice(0, 10),
      completedScenes: nextCompleted,
      points: nextPoints,
    });
    setSceneIndex(nextStep);

    onSpeakText(
      isMl
        ? `മാഷാ അല്ലാഹ്! ${scene.transliteration} പൂർത്തിയാക്കി! ${scene.points} നൂർ പോയിന്റുകൾ നേടി.`
        : `MashaAllah! You completed ${scene.titleEn.replace(/^Scene \d+ · /, '')} and earned ${scene.points} Noor points!`,
      language,
      'happy',
      true
    );
    setSelectedChoice(null);
    setChoiceFeedback(null);
  };

  const handleResetGame = () => {
    setSelectedChoice(null);
    setChoiceFeedback(null);
    setSceneIndex(0);
    onUpdateProgress({
      date: new Date().toISOString().slice(0, 10),
      completedScenes: [],
      points: 0,
    });
  };

  const goScene = (idx: number) => {
    setSelectedChoice(null);
    setChoiceFeedback(null);
    setSceneIndex(Math.max(0, Math.min(STORY_SCENES.length - 1, idx)));
  };

  const TimeIcon =
    scene.timeOfDay === 'dawn'
      ? Sunrise
      : scene.timeOfDay === 'sunset'
        ? Sunset
        : scene.timeOfDay === 'night'
          ? Moon
          : Sun;

  return (
    <div className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
      {/* Top Progress Strip */}
      <div className="shrink-0 vibey-card-surface border rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-[#6e452b] text-xs font-extrabold">
            <TimeIcon className="w-3.5 h-3.5 text-amber-600" />
            <span>A Day with Vibey · 3D Storyboard</span>
          </span>
          <span className="text-xs font-bold text-[#7c553b] hidden sm:inline">
            {gameProgress.completedScenes.length}/{STORY_SCENES.length} Scenes
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
            <Award className="w-3.5 h-3.5 text-emerald-700" />
            <span>{gameProgress.points} Noor</span>
          </span>
          <button
            type="button"
            onClick={handleResetGame}
            title="Restart Day Story"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#e6ccb3] text-[#6e452b] text-[11px] font-bold hover:bg-amber-50 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage: 3D Vibey Left + Zikr Storyboard Card Right */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[42%_58%] gap-3 overflow-hidden">
        {/* 3D Character Stage */}
        <div
          className={`relative rounded-3xl border border-white/70 bg-gradient-to-br ${SKY_BY_TIME[scene.timeOfDay]} p-3 flex flex-col justify-between overflow-hidden min-h-[210px] shadow-sm`}
        >
          <div className="flex items-center justify-between z-10">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold backdrop-blur-xs ${
                isNight
                  ? 'bg-white/15 text-amber-100 border border-white/25'
                  : 'bg-white/80 text-[#5c3a24] border border-amber-200'
              }`}
            >
              {isMl ? scene.titleMl : scene.titleEn}
            </span>
            <button
              type="button"
              onClick={() =>
                onSpeakText(
                  isMl ? scene.promptMl : scene.promptEn,
                  language,
                  scene.vibeyMood,
                  false
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[#4b2e1b] text-[11px] font-extrabold shadow-xs cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Story Voice</span>
            </button>
          </div>

          <div className="relative flex-1 min-h-[150px] flex items-center justify-center">
            {!webGLFailed ? (
              <Vibey3D
                vibeyState={vibeyState === 'idle' ? 'idle' : vibeyState}
                mood={vibeyState === 'idle' ? scene.vibeyMood : scene.vibeyMood}
                talkPulse={talkPulse}
                isMuted={isMuted}
                ariaLabel="3D Vibey Story Character"
                onPoke={onPokeVibey}
                onWebGLUnavailable={() => setWebGLFailed(true)}
              />
            ) : (
              <img
                src="/assets/vibey/happy.png"
                alt="Vibey"
                className="w-36 h-36 object-contain drop-shadow-md"
              />
            )}
          </div>

          <div
            className={`z-10 rounded-2xl px-3 py-2 text-xs font-semibold leading-snug backdrop-blur-md ${
              isNight
                ? 'bg-indigo-950/65 text-amber-50 border border-white/20'
                : 'bg-white/85 text-[#4b2e1b] border border-amber-200/80'
            }`}
          >
            {isMl ? scene.promptMl : scene.promptEn}
          </div>
        </div>

        {/* Right Zikr Display & Interaction Card */}
        <div className="vibey-card-surface border rounded-3xl p-4 flex flex-col justify-between min-h-0 overflow-hidden shadow-sm">
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 space-y-3">
            {/* Arabic & Transliteration Zikr Screen */}
            <div className="rounded-2xl bg-gradient-to-br from-[#fffaf1] to-[#fef3c7] border border-amber-200/90 p-3.5 text-center space-y-2 shadow-xs">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-200/60 text-[#6e452b] text-[10px] font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                <span>Zikr on Screen</span>
              </div>

              <p
                dir="rtl"
                className="text-lg sm:text-xl font-bold leading-loose text-[#3b2110]"
              >
                {scene.arabic}
              </p>

              <p className="text-xs sm:text-sm font-extrabold text-[#854d0e]">
                {scene.transliteration}
              </p>

              <div className="pt-1 border-t border-amber-200/70 space-y-1 text-left">
                <p className="text-xs font-semibold text-[#5c3a24]">
                  <span className="font-extrabold">EN:</span> {scene.meaningEn}
                </p>
                <p className="text-xs font-semibold text-[#6e452b]">
                  <span className="font-extrabold">ML:</span> {scene.meaningMl}
                </p>
              </div>
            </div>

            {/* Optional Kindness Interactive Question */}
            {scene.choiceQuestion && (
              <div className="rounded-2xl bg-white/85 border border-[#edd4bc] p-3 space-y-2">
                <p className="text-xs font-extrabold text-[#4b2e1b]">
                  {isMl ? scene.choiceQuestion.questionMl : scene.choiceQuestion.questionEn}
                </p>
                <div className="space-y-1.5">
                  {scene.choiceQuestion.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedChoice(opt.id);
                        setChoiceFeedback(isMl ? opt.feedbackMl : opt.feedbackEn);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        selectedChoice === opt.id
                          ? opt.isBest
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                          : 'bg-[#fffdf9] border-[#e6ccb3] text-[#5c3a24] hover:bg-amber-50'
                      }`}
                    >
                      {isMl ? opt.labelMl : opt.labelEn}
                    </button>
                  ))}
                </div>
                {choiceFeedback && (
                  <p className="text-[11px] font-bold text-[#6e452b] px-1">
                    {choiceFeedback}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons & Stepper */}
          <div className="shrink-0 pt-3 mt-2 border-t border-[#edd4bc] space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onSpeakText(
                    `${scene.transliteration}. ${isMl ? scene.meaningMl : scene.meaningEn}`,
                    language,
                    'reading',
                    false
                  )
                }
                className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl bg-white border border-[#e6ccb3] hover:bg-amber-50 text-[#4b2e1b] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-amber-600" />
                <span>Hear Vibey Recite</span>
              </button>

              <button
                type="button"
                onClick={handleCompleteScene}
                className={`flex-[1.5] min-w-[180px] py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                  isCompleted
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-gradient-to-r from-[#fde047] via-[#facc15] to-[#f59e0b] hover:brightness-105 text-[#4b2e1b]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isCompleted
                    ? 'Completed · Next Scene'
                    : `${isMl ? scene.actionLabelMl : scene.actionLabelEn} (+${scene.points})`}
                </span>
              </button>
            </div>

            {/* Scene Navigation Pills */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={sceneIndex === 0}
                onClick={() => goScene(sceneIndex - 1)}
                className="p-1.5 rounded-lg bg-white border border-[#e6ccb3] text-[#6e452b] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex-1 flex items-center justify-center gap-1.5 overflow-x-auto py-0.5">
                {STORY_SCENES.map((s, idx) => {
                  const done = gameProgress.completedScenes.includes(s.id);
                  const active = idx === sceneIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goScene(idx)}
                      title={s.titleEn}
                      className={`w-7 h-7 rounded-full text-[11px] font-extrabold border transition-all cursor-pointer shrink-0 ${
                        active
                          ? 'bg-[#6e452b] text-white border-[#6e452b] scale-105'
                          : done
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : 'bg-white text-[#7c553b] border-[#e6ccb3]'
                      }`}
                    >
                      {s.stepNumber}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={sceneIndex === STORY_SCENES.length - 1}
                onClick={() => goScene(sceneIndex + 1)}
                className="p-1.5 rounded-lg bg-white border border-[#e6ccb3] text-[#6e452b] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
