import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Flame, Guitar, Library, SlidersHorizontal } from 'lucide-react';
import { ThumbAudioEngine } from './audio/ThumbAudioEngine';
import {
  ALL_LESSONS,
  getLessonById,
  getNextLesson,
  getPrevLesson,
  pickNextLesson,
} from './data/routines';
import {
  loadProgress,
  recordLessonSession,
  saveProgress,
  toggleFavoriteLesson,
  toggleLessonCompleted,
  updateLessonPersonalBest,
} from './utils/storage';
import type { AppView, ProgressState, ThumbLesson } from './types/thumb';
import { LessonLibrary } from './components/LessonLibrary';
import { PracticeStudio } from './components/PracticeStudio';
import { IndependenceLabView } from './components/IndependenceLabView';
import { ProgressView } from './components/ProgressView';

export function App() {
  const engineRef = useRef<ThumbAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new ThumbAudioEngine();
  }
  const engine = engineRef.current;

  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [view, setView] = useState<AppView>('library');
  const [activeLesson, setActiveLesson] = useState<ThumbLesson>(() =>
    pickNextLesson(loadProgress())
  );

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    return () => {
      engine.dispose();
    };
  }, [engine]);

  const handleSelectLesson = useCallback(
    (lesson: ThumbLesson) => {
      engine.stop();
      setActiveLesson(lesson);
      setView('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [engine]
  );

  const switchView = (next: AppView) => {
    if (next !== view) {
      engine.stop();
      setView(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleCompleted = useCallback((lessonId: string) => {
    setProgress((prev) => toggleLessonCompleted(prev, lessonId));
  }, []);

  const handleToggleFavorite = useCallback((lessonId: string) => {
    setProgress((prev) => toggleFavoriteLesson(prev, lessonId));
  }, []);

  const handleLogSession = useCallback(
    (params: { durationSec: number; maxBpm: number; markCompleted: boolean }) => {
      setProgress((prev) =>
        recordLessonSession(prev, {
          lessonId: activeLesson.id,
          durationSec: params.durationSec,
          maxBpm: params.maxBpm,
          markCompleted: params.markCompleted,
        })
      );
    },
    [activeLesson.id]
  );

  const handleSavePb = useCallback(
    (bpm: number) => {
      setProgress((prev) => updateLessonPersonalBest(prev, activeLesson.id, bpm));
    },
    [activeLesson.id]
  );

  const prevLesson = useMemo(() => getPrevLesson(activeLesson.id), [activeLesson.id]);
  const nextLesson = useMemo(() => getNextLesson(activeLesson.id), [activeLesson.id]);

  const masteredCount = useMemo(() => {
    const valid = new Set(progress.completedLessonIds);
    return ALL_LESSONS.filter((l) => valid.has(l.id)).length;
  }, [progress.completedLessonIds]);

  const navItems: { id: AppView; label: string; icon: typeof Guitar }[] = [
    { id: 'library', label: `${ALL_LESSONS.length} Lessons`, icon: Library },
    { id: 'studio', label: 'Practice Studio', icon: Guitar },
    { id: 'lab', label: 'Independence Lab', icon: SlidersHorizontal },
    { id: 'progress', label: 'Progress', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen text-[#f5efe6]">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[#2d2621] bg-[#0d0b0a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => switchView('library')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#fbbf24]/50 bg-gradient-to-br from-[#2a2015] to-[#14241c] shadow-[0_0_16px_rgba(251,191,36,0.2)]">
              <Guitar className="h-5 w-5 text-[#fbbf24]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-lg font-bold tracking-tight text-[#f5efe6]">
                  Thumb<span className="text-[#fbbf24]">Forge</span>
                </span>
                <span className="rounded bg-[#34d399]/18 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-[#34d399] uppercase">
                  150°
                </span>
              </div>
              <div className="text-[11px] text-[#8e7f72]">
                Fingerstyle Thumbpick Independence Studio
              </div>
            </div>
          </button>

          {/* Navigation Pills */}
          <nav className="flex flex-wrap items-center gap-1.5">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = view === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchView(id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#fbbf24]/60 bg-[#241c13] text-[#fde68a] shadow-inner'
                      : 'border-transparent bg-transparent text-[#a79889] hover:border-[#2d2621] hover:bg-[#1a1613] hover:text-[#f5efe6]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Mastery & Streak Badge */}
          <div className="hidden items-center gap-2.5 font-mono text-xs sm:flex">
            <span className="rounded-xl border border-[#2d2621] bg-[#1a1613] px-3 py-1.5 tabular-nums text-[#a79889]">
              <span className="font-bold text-[#34d399]">{masteredCount}</span>/{ALL_LESSONS.length} Mastered
            </span>
            {progress.streakDays > 0 && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-[#fb923c]/35 bg-[#fb923c]/12 px-2.5 py-1.5 text-[#fed7aa] tabular-nums">
                <Flame className="h-3.5 w-3.5 text-[#fb923c]" />
                {progress.streakDays}d
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {view === 'library' && (
          <LessonLibrary
            progress={progress}
            activeLessonId={activeLesson.id}
            onSelectLesson={handleSelectLesson}
            onToggleCompleted={handleToggleCompleted}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {view === 'studio' && (
          <PracticeStudio
            engine={engine}
            lesson={activeLesson}
            totalLessonCount={ALL_LESSONS.length}
            isCompleted={progress.completedLessonIds.includes(activeLesson.id)}
            isFavorite={progress.favoriteLessonIds.includes(activeLesson.id)}
            personalBestBpm={progress.personalBests[activeLesson.id]}
            prevLesson={prevLesson}
            nextLesson={nextLesson}
            onBack={() => switchView('library')}
            onSelectLesson={handleSelectLesson}
            onToggleCompleted={() => handleToggleCompleted(activeLesson.id)}
            onToggleFavorite={() => handleToggleFavorite(activeLesson.id)}
            onSavePersonalBest={handleSavePb}
            onLogSession={handleLogSession}
          />
        )}

        {view === 'lab' && <IndependenceLabView engine={engine} />}

        {view === 'progress' && (
          <ProgressView
            progress={progress}
            onImportProgress={(next) => setProgress(next)}
            onSelectLessonId={(id) => {
              const found = getLessonById(id);
              if (found) handleSelectLesson(found);
            }}
          />
        )}
      </main>
    </div>
  );
}
