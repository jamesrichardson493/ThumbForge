import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Flame, Guitar, Library, SlidersHorizontal } from 'lucide-react';
import { ThumbAudioEngine } from './audio/ThumbAudioEngine';
import { ALL_ROUTINES, getRoutineById } from './data/routines';
import {
  loadProgress,
  recordSessionCompletion,
  saveProgress,
  toggleFavoriteRoutine,
} from './utils/storage';
import type { ThumbForgeProgress } from './types/thumb';
import { PracticeStudio } from './components/PracticeStudio';
import { RoutineLibrary } from './components/RoutineLibrary';
import { IndependenceLabView } from './components/IndependenceLabView';
import { ProgressView } from './components/ProgressView';

type AppTab = 'studio' | 'library' | 'lab' | 'progress';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [activeRoutineId, setActiveRoutineId] = useState<string>(ALL_ROUTINES[0].id);
  const [progress, setProgress] = useState<ThumbForgeProgress>(() => loadProgress());

  const engineRef = useRef<ThumbAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new ThumbAudioEngine();
  }
  const engine = engineRef.current;

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    return () => {
      engine.dispose();
    };
  }, [engine]);

  const activeRoutine = useMemo(
    () => getRoutineById(activeRoutineId) ?? ALL_ROUTINES[0],
    [activeRoutineId]
  );

  const switchTab = (next: AppTab) => {
    if (next !== activeTab) {
      engine.stop();
      setActiveTab(next);
    }
  };

  const handleSelectRoutine = (routineId: string) => {
    engine.stop();
    setActiveRoutineId(routineId);
    setActiveTab('studio');
  };

  const handleToggleFavorite = useCallback((routineId: string) => {
    setProgress((prev) => toggleFavoriteRoutine(prev, routineId));
  }, []);

  const handleCompleteSession = useCallback(
    (peakBpm: number, stageBestBpmMap: Record<string, number>) => {
      setProgress((prev) =>
        recordSessionCompletion(prev, activeRoutine, peakBpm, stageBestBpmMap, 600)
      );
    },
    [activeRoutine]
  );

  const handleNextRoutine = () => {
    const idx = ALL_ROUTINES.findIndex((r) => r.id === activeRoutine.id);
    const next = ALL_ROUTINES[(idx + 1) % ALL_ROUTINES.length];
    handleSelectRoutine(next.id);
  };

  const navItems: { id: AppTab; label: string; icon: typeof Guitar }[] = [
    { id: 'studio', label: 'Practice Studio', icon: Guitar },
    { id: 'library', label: `${ALL_ROUTINES.length} Routines`, icon: Library },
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
            onClick={() => switchTab('studio')}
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
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTab(id)}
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

          {/* Streak Badge */}
          <div className="hidden items-center gap-2 rounded-xl border border-[#2d2621] bg-[#1a1613] px-3 py-1.5 font-mono text-xs sm:flex">
            <Flame className="h-3.5 w-3.5 text-[#fb923c]" />
            <span className="font-bold text-[#f5efe6]">{progress.currentStreak}d</span>
            <span className="text-[#66584b]">|</span>
            <span className="text-[#34d399]">{progress.totalSessions} done</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {activeTab === 'studio' && (
          <PracticeStudio
            engine={engine}
            routine={activeRoutine}
            routineProgress={progress.routines[activeRoutine.id]}
            isFavorite={progress.favorites.includes(activeRoutine.id)}
            onToggleFavorite={() => handleToggleFavorite(activeRoutine.id)}
            onOpenLibrary={() => switchTab('library')}
            onCompleteSession={handleCompleteSession}
            onNextRoutine={handleNextRoutine}
          />
        )}

        {activeTab === 'library' && (
          <RoutineLibrary
            routines={ALL_ROUTINES}
            progress={progress}
            activeRoutineId={activeRoutine.id}
            onSelectRoutine={handleSelectRoutine}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'lab' && <IndependenceLabView engine={engine} />}

        {activeTab === 'progress' && (
          <ProgressView
            routines={ALL_ROUTINES}
            progress={progress}
            onImportProgress={(next) => setProgress(next)}
            onSelectRoutine={handleSelectRoutine}
          />
        )}
      </main>
    </div>
  );
}
