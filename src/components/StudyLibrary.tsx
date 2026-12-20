import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import type { Language } from '../types';
import { AdditionalStudy } from './AdditionalStudy';
import { STUDY_DUAS, STUDY_LESSONS } from '../data/vibeyKnowledge';

type Course = 'fiqh' | 'tafsir' | 'dua' | 'stories' | 'adhkar' | 'salawat' | 'quran';

export function StudyLibrary({ language, onSpeak }: { language: Language; onSpeak: (text: string, lang: Language) => void }) {
  const [open, setOpen] = useState(false);
  const [course, setCourse] = useState<Course>('fiqh');
  const ml = language === 'ml';
  const displayButton = 'Study library';
  return <>
    <button type="button" onClick={() => setOpen(true)} className="fixed top-16 right-3 z-40 flex items-center gap-1.5 rounded-full bg-[#5c3a24] px-3.5 py-2 text-xs font-bold text-white shadow-lg hover:bg-[#754a2d] lg:top-auto lg:bottom-5 lg:right-5 lg:gap-2 lg:px-5 lg:py-3 lg:text-sm lg:shadow-xl" aria-label={displayButton}>
      <BookOpen className="h-4 w-4" />{displayButton}
    </button>
    {open && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#29180f]/45 p-0 backdrop-blur-sm sm:items-center sm:p-5" onClick={() => setOpen(false)}>
      <section role="dialog" aria-modal="true" aria-label={displayButton} onClick={(e) => e.stopPropagation()} className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-[#efd7c0] bg-[#fffaf5] p-5 shadow-2xl sm:rounded-3xl sm:p-8">
        <header className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a26d47]">{ml ? 'പഠന കുറിപ്പുകളും ദുആകളും' : 'Lessons & supplications'}</p><h2 className="mt-1 text-2xl font-extrabold">{ml ? 'ഇസ്ലാമിക പഠനം' : 'Islamic study'}</h2></div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-[#f5e7d9]" aria-label={ml ? 'അടയ്ക്കുക' : 'Close'}><X className="h-5 w-5" /></button>
        </header>
        <nav className="my-5 flex flex-wrap gap-2" aria-label={ml ? 'വിഷയം തിരഞ്ഞെടുക്കുക' : 'Choose a subject'}>
          {(['fiqh', 'tafsir', 'dua', 'stories', 'adhkar', 'salawat'] as Course[]).map((key) => <button key={key} type="button" onClick={() => setCourse(key)} className={`rounded-full px-4 py-2 text-sm font-bold ${course === key ? 'bg-[#5c3a24] text-white' : 'bg-[#f3e5d7] text-[#67452f]'}`}>{key === 'fiqh' ? 'Fathul Mu’een' : key === 'tafsir' ? 'Al-Jalalayn' : key === 'dua' ? (ml ? 'ദുആകൾ' : 'Study duas') : key === 'stories' ? (ml ? 'കഥകൾ' : 'Stories') : key === 'adhkar' ? (ml ? 'നമസ്കാരശേഷമുള്ള ദിക്റുകൾ' : 'After-salah adhkar') : (ml ? 'സ്വലാത്ത്' : 'Salawat')}</button>)}
          <button type="button" onClick={() => setCourse('quran')} className={`rounded-full px-4 py-2 text-sm font-bold ${course === 'quran' ? 'bg-[#5c3a24] text-white' : 'bg-[#f3e5d7] text-[#67452f]'}`}>Qur’an</button>
        </nav>
        {course === 'stories' || course === 'adhkar' || course === 'salawat' || course === 'quran' ? <AdditionalStudy topic={course} language={language} onSpeak={onSpeak} /> :
        course === 'dua' ? <div className="space-y-4">{STUDY_DUAS.map((dua) => <article key={dua.title} className="rounded-2xl border border-[#efddca] bg-white p-5"><h3 className="font-bold">{dua.title}</h3><p dir="rtl" className="my-4 text-right font-serif text-2xl leading-loose text-[#4b2e1b]">{dua.arabic}</p><p className="text-sm italic text-[#8b674d]">{dua.transliteration}</p><p className="mt-1 text-xs text-[#8b674d]">{dua.reference}</p><p className="mt-3 text-sm"><b>English:</b> {dua.en}</p><p lang="ml" className="mt-2 text-sm"><b>മലയാളം:</b> {dua.ml}</p><button type="button" onClick={() => onSpeak(`${dua.arabic}. ${ml ? dua.ml : dua.en}`, language)} className="mt-3 rounded-full bg-[#f5e8d9] px-4 py-2 text-xs font-bold">{ml ? 'കേൾക്കുക' : 'Listen'}</button></article>)}</div> : <article className="rounded-2xl border border-[#efddca] bg-white p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-wider text-[#a26d47]">{ml ? 'ആരംഭക പാഠം' : 'Starter lesson'}</p><h3 className="mt-1 text-xl font-extrabold">{STUDY_LESSONS[course].title}</h3><p className="text-sm text-[#8b674d]">{STUDY_LESSONS[course].subtitle}</p><p className="mt-4 text-sm leading-7">{STUDY_LESSONS[course].intro}</p><div className="mt-5 space-y-4">{STUDY_LESSONS[course].points.map(([title, en, titleMl, mal]) => <section key={title} className="border-t border-[#f1e5d9] pt-4"><h4 className="font-extrabold">{ml ? titleMl : title}</h4><p className="mt-1 text-sm leading-7">{ml ? mal : en}</p>{!ml && <p lang="ml" className="mt-2 text-sm leading-7 text-[#795a44]">{mal}</p>}{ml && <p className="mt-2 text-sm leading-7 text-[#795a44]">{en}</p>}</section>)}</div><p className="mt-5 rounded-xl bg-[#fff5e9] p-3 text-xs leading-5 text-[#795a44]">{ml ? 'ഇവ പൊതുവായ പഠനസഹായികളാണ്. മതവിധികൾക്ക് യോഗ്യനായ അധ്യാപകനെയോ പണ്ഡിതനെയോ സമീപിക്കുക.' : 'These are general study aids. Ask a qualified teacher or scholar for religious rulings.'}</p></article>
        }
      </section>
    </div>}
  </>;
}
