import type { Language } from '../types';
import {
  AFTER_SALAH_ADHKAR,
  MORAL_STORIES,
  QURAN_LESSONS,
  SALAWAT_ITEM,
} from '../data/vibeyKnowledge';

type ExtraTopic = 'stories' | 'adhkar' | 'salawat' | 'quran';

export function AdditionalStudy({
  topic,
  language,
  onSpeak,
}: {
  topic: ExtraTopic;
  language: Language;
  onSpeak: (text: string, lang: Language) => void;
}) {
  const ml = language === 'ml';
  if (topic === 'quran')
    return (
      <div className="space-y-4">
        {QURAN_LESSONS.map((lesson) => (
          <article key={lesson.title} className="rounded-2xl border border-[#efddca] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#a26d47]">
              {lesson.reference}
            </p>
            <h3 className="mt-1 font-extrabold">{lesson.title}</h3>
            <p className="mt-3 text-sm leading-7">{lesson.en}</p>
            <p lang="ml" className="mt-2 text-sm leading-7">
              {lesson.ml}
            </p>
          </article>
        ))}
      </div>
    );
  if (topic === 'stories')
    return (
      <div className="space-y-4">
        <p className="text-sm leading-6 text-[#795a44]">
          These short retellings are adapted from stories.odt. Read each story in English and
          Malayalam, then discuss its lesson.
        </p>
        {MORAL_STORIES.map((story) => (
          <article key={story.title} className="rounded-2xl border border-[#efddca] bg-white p-5">
            <h3 className="font-bold">{story.title}</h3>
            <p className="mt-3 text-sm leading-7">{story.en}</p>
            <p lang="ml" className="mt-2 text-sm leading-7">
              {story.ml}
            </p>
            <p className="mt-3 rounded-xl bg-[#fff5e9] p-3 text-sm">
              <b>{ml ? 'പാഠം' : 'Lesson'}:</b> {ml ? story.lessonMl : story.lessonEn}
              <br />
              <span lang="ml">{ml ? story.lessonEn : story.lessonMl}</span>
            </p>
          </article>
        ))}
      </div>
    );
  if (topic === 'salawat')
    return (
      <article className="rounded-2xl border border-[#efddca] bg-white p-5">
        <p className="text-sm leading-6 text-[#795a44]">
          A short starter salawat for memorization. The attached azkarslawat.pdf is scanned, so
          this wording is presented as a general study aid, not as a transcription of that file.
        </p>
        <p dir="rtl" className="my-5 text-right font-serif text-2xl leading-loose">
          {SALAWAT_ITEM.arabic}
        </p>
        <p className="text-sm italic">{SALAWAT_ITEM.transliteration}</p>
        <p className="mt-3 text-sm">
          <b>English:</b> {SALAWAT_ITEM.en}
        </p>
        <p lang="ml" className="mt-2 text-sm">
          <b>മലയാളം:</b> {SALAWAT_ITEM.ml}
        </p>
        <button
          type="button"
          onClick={() =>
            onSpeak(`${SALAWAT_ITEM.arabic}. ${ml ? SALAWAT_ITEM.ml : SALAWAT_ITEM.en}`, language)
          }
          className="mt-4 rounded-full bg-[#f5e8d9] px-4 py-2 text-xs font-bold"
        >
          {ml ? 'കേൾക്കുക' : 'Listen'}
        </button>
      </article>
    );
  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-[#795a44]">
        Starter after-prayer adhkār from the supplied collection. Counts and references are shown
        with each item. Follow the wording and practice taught by your teacher.
      </p>
      {AFTER_SALAH_ADHKAR.map((item) => (
        <article key={item.title} className="rounded-2xl border border-[#efddca] bg-white p-5">
          <h3 className="font-bold">{item.title}</h3>
          <p dir="rtl" className="my-4 text-right font-serif text-2xl leading-loose">
            {item.arabic}
          </p>
          <p className="text-sm italic">{item.transliteration}</p>
          <p className="mt-1 text-xs text-[#8b674d]">
            {item.count} &middot; {item.ref}
          </p>
          <p className="mt-3 text-sm">
            <b>English:</b> {item.en}
          </p>
          <p lang="ml" className="mt-2 text-sm">
            <b>മലയാളം:</b> {item.ml}
          </p>
          <button
            type="button"
            onClick={() => onSpeak(`${item.arabic}. ${ml ? item.ml : item.en}`, language)}
            className="mt-3 rounded-full bg-[#f5e8d9] px-4 py-2 text-xs font-bold"
          >
            {ml ? 'കേൾക്കുക' : 'Listen'}
          </button>
        </article>
      ))}
    </div>
  );
}
