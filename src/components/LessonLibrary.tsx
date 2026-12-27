import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Flame,
  Heart,
  Play,
  Search,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import type { PillarId, ProgressState, ThumbLesson } from '../types/thumb';
import {
  ALL_LESSONS,
  ALL_MODULES,
  PILLAR_MAP,
  PILLARS,
  pickNextLesson,
} from '../data/routines';
import { formatTimeMMSS } from '../audio/metronomeMath';

interface LessonLibraryProps {
  progress: ProgressState;
  activeLessonId?: string;
  onSelectLesson: (lesson: ThumbLesson) => void;
  onToggleCompleted: (lessonId: string) => void;
  onToggleFavorite: (lessonId: string) => void;
}

type StatusFilter = 'all' | 'todo' | 'mastered' | 'saved';

export function LessonLibrary({
  progress,
  activeLessonId,
  onSelectLesson,
  onToggleCompleted,
  onToggleFavorite,
}: LessonLibraryProps) {
  const [selectedPillar, setSelectedPillar] = useState<PillarId | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');

  const completedSet = useMemo(
    () => new Set(progress.completedLessonIds),
    [progress.completedLessonIds]
  );
  const favoriteSet = useMemo(
    () => new Set(progress.favoriteLessonIds),
    [progress.favoriteLessonIds]
  );

  const nextLesson = useMemo(() => pickNextLesson(progress), [progress]);
  const nextPillar = PILLAR_MAP[nextLesson.pillar];

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_LESSONS.filter((lesson) => {
      if (selectedPillar !== 'all' && lesson.pillar !== selectedPillar) return false;
      if (selectedDifficulty !== 'all' && lesson.difficulty !== selectedDifficulty) return false;
      if (statusFilter === 'todo' && completedSet.has(lesson.id)) return false;
      if (statusFilter === 'mastered' && !completedSet.has(lesson.id)) return false;
      if (statusFilter === 'saved' && !favoriteSet.has(lesson.id)) return false;
      if (q) {
        const hay = `${lesson.id} ${lesson.title} ${lesson.moduleId} ${lesson.moduleCode} ${lesson.moduleTitle} ${lesson.thumbPattern} ${lesson.focusCue} ${lesson.keySignature}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedPillar, selectedDifficulty, statusFilter, search, completedSet, favoriteSet]);

  const groupedModules = useMemo(() => {
    const map = new Map<string, ThumbLesson[]>();
    for (const lesson of filteredLessons) {
      const list = map.get(lesson.moduleId);
      if (list) list.push(lesson);
      else map.set(lesson.moduleId, [lesson]);
    }
    return ALL_MODULES.filter((mod) => map.has(mod.id)).map((mod) => {
      const allModuleLessons = ALL_LESSONS.filter((l) => l.moduleId === mod.id);
      const moduleDone = allModuleLessons.filter((l) => completedSet.has(l.id)).length;
      return {
        module: mod,
        lessons: map.get(mod.id) ?? [],
        moduleDone,
        moduleTotal: allModuleLessons.length,
      };
    });
  }, [filteredLessons, completedSet]);

  const totalMastered = useMemo(
    () => ALL_LESSONS.filter((l) => completedSet.has(l.id)).length,
    [completedSet]
  );
  const overallPct = Math.round((totalMastered / ALL_LESSONS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Next Lesson to Master Hero Card */}
      <section className="relative overflow-hidden rounded-2xl border border-[#fbbf24]/40 bg-gradient-to-br from-[#241c13] via-[#1a1613] to-[#11201a] p-5 shadow-2xl shadow-black/45 sm:p-6">
        <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-[#fbbf24]/12 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#34d399]/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fbbf24]/45 bg-[#fbbf24]/15 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde68a]">
                <Sparkles className="h-3 w-3" />
                Next Lesson to Master
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0d0b0a]"
                style={{ backgroundColor: nextPillar.accentColor }}
              >
                {nextPillar.shortLabel}
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#a79889]">
                Lesson #{nextLesson.lessonNumber} of {ALL_LESSONS.length} · {nextLesson.moduleCode} ({nextLesson.partNumber}/4)
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#f5efe6] sm:text-3xl">
              {nextLesson.title}
            </h1>
            <p className="max-w-2xl text-sm text-[#c7b9aa]">
              {nextLesson.moduleTitle} — {nextLesson.focusCue}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs text-[#a79889]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#fbbf24]" />
                rec {formatTimeMMSS(nextLesson.recommendedDurationSec)} focus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#fb923c]" />
                {nextLesson.targetBpm} BPM target
              </span>
              <span className="rounded-md border border-[#34d399]/35 bg-[#34d399]/10 px-2 py-0.5 text-[#a7f3d0]">
                {nextLesson.thumbPattern}
              </span>
              <span className="rounded-md border border-[#2d2621] bg-[#14100d] px-2 py-0.5 text-[#d6c9bc]">
                {nextLesson.keySignature}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[136px] rounded-xl border border-[#2d2621] bg-[#14100d]/90 px-4 py-2.5 text-center">
              <div className="tabular-nums font-mono text-xl font-bold text-[#f5efe6]">
                {totalMastered}/{ALL_LESSONS.length}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#8e7f72]">
                {overallPct}% Mastered
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#241e1a]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#fbbf24] to-[#34d399] transition-all duration-500"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectLesson(nextLesson)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#34d399] px-5 py-3 text-sm font-bold text-[#0d0b0a] shadow-[0_0_24px_rgba(52,211,153,0.38)] transition hover:bg-[#6ee7b7]"
            >
              <Play className="h-4 w-4 fill-current" />
              Practice Lesson
            </button>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-3 rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/30">
        {/* Pillar Tabs with done/total counts */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedPillar('all')}
            className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
              selectedPillar === 'all'
                ? 'border-[#fbbf24]/60 bg-[#fbbf24]/18 text-[#fde68a]'
                : 'border-[#2d2621] bg-[#14100d] text-[#a79889] hover:border-[#3a312a] hover:text-[#f5efe6]'
            }`}
          >
            All ({totalMastered}/{ALL_LESSONS.length})
          </button>
          {PILLARS.map((pillar) => {
            const pLessons = ALL_LESSONS.filter((l) => l.pillar === pillar.id);
            const pDone = pLessons.filter((l) => completedSet.has(l.id)).length;
            const active = selectedPillar === pillar.id;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setSelectedPillar(pillar.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                  active
                    ? 'border-[#f5efe6]/45 bg-[#26201b] text-[#f5efe6]'
                    : 'border-[#2d2621] bg-[#14100d] text-[#a79889] hover:border-[#3a312a] hover:text-[#f5efe6]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: pillar.accentColor }}
                />
                <span>
                  {pillar.shortLabel} ({pDone}/{pLessons.length})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Status + Difficulty */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#241e1a] pt-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#76695e]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lessons, series, patterns, keys..."
              className="w-full rounded-xl border border-[#2d2621] bg-[#14100d] py-1.5 pr-3 pl-8 text-xs text-[#f5efe6] placeholder-[#66584b] outline-none transition focus:border-[#fbbf24]/55"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center gap-0.5 rounded-xl border border-[#2d2621] bg-[#14100d] p-0.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'todo', label: 'To Master' },
                  { id: 'mastered', label: 'Mastered' },
                  { id: 'saved', label: 'Saved' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter(item.id)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                    statusFilter === item.id
                      ? item.id === 'mastered'
                        ? 'bg-[#34d399]/20 text-[#a7f3d0]'
                        : item.id === 'saved'
                          ? 'bg-[#fbbf24]/20 text-[#fde68a]'
                          : 'bg-[#2a221c] text-[#f5efe6]'
                      : 'text-[#8e7f72] hover:text-[#f5efe6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Difficulty Filter */}
            <div className="flex items-center gap-0.5 rounded-xl border border-[#2d2621] bg-[#14100d] p-0.5">
              {(['all', 1, 2, 3, 4, 5] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`rounded-lg px-2 py-1 font-mono text-[10px] font-semibold transition ${
                    selectedDifficulty === diff
                      ? 'bg-[#2a221c] text-[#fde68a]'
                      : 'text-[#8e7f72] hover:text-[#f5efe6]'
                  }`}
                >
                  {diff === 'all' ? 'All ★' : `${diff}★`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between px-1 font-mono text-[11px] text-[#8e7f72]">
        <span>
          Showing <span className="text-[#f5efe6]">{filteredLessons.length}</span> single lessons across{' '}
          <span className="text-[#f5efe6]">{groupedModules.length}</span> series
        </span>
        <span className="hidden sm:inline">Click any ○ checkbox to toggle mastery inline</span>
      </div>

      {/* Grouped Module Series with Single-Lesson Rows */}
      <div className="space-y-4">
        {groupedModules.map(({ module: mod, lessons, moduleDone, moduleTotal }) => {
          const pillar = PILLAR_MAP[mod.pillar];
          const modPct = Math.round((moduleDone / Math.max(1, moduleTotal)) * 100);

          return (
            <section
              key={mod.id}
              className="overflow-hidden rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 shadow-lg shadow-black/30"
            >
              {/* Module Grouping Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#241e1a] bg-[#15110e] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold text-[#0d0b0a]"
                    style={{ backgroundColor: pillar.accentColor }}
                  >
                    {mod.code}
                  </span>
                  <h2 className="text-sm font-bold text-[#f5efe6] sm:text-base">
                    {mod.title}
                  </h2>
                  <span className="hidden rounded border border-[#2d2621] bg-[#1a1613] px-1.5 py-0.5 font-mono text-[10px] text-[#9c8d7f] sm:inline">
                    {mod.keySignature}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#a79889]">
                    <span className={moduleDone === moduleTotal ? 'text-[#34d399]' : 'text-[#f5efe6]'}>
                      {moduleDone}/{moduleTotal}
                    </span>{' '}
                    mastered
                  </span>
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#241e1a]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${modPct}%`,
                        backgroundColor: moduleDone === moduleTotal ? '#34d399' : pillar.accentColor,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Child Single-Lesson Checklist Rows */}
              <div className="divide-y divide-[#241e1a]">
                {lessons.map((lesson) => {
                  const isDone = completedSet.has(lesson.id);
                  const isFav = favoriteSet.has(lesson.id);
                  const isActive = lesson.id === activeLessonId;
                  const pb = progress.personalBests[lesson.id];

                  return (
                    <div
                      key={lesson.id}
                      className={`group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition sm:flex-nowrap ${
                        isActive
                          ? 'bg-[#241c13]/85'
                          : isDone
                            ? 'bg-[#101a16]/50 hover:bg-[#14211b]/75'
                            : 'hover:bg-[#201a15]/75'
                      }`}
                    >
                      {/* Left: Inline Checkbox + #Num + Title + Pattern Chip */}
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleCompleted(lesson.id)}
                          aria-label={
                            isDone
                              ? `Unmark ${lesson.title} as mastered`
                              : `Mark ${lesson.title} as mastered`
                          }
                          title={isDone ? 'Mastered — click to uncheck' : 'Mark as Mastered'}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                            isDone
                              ? 'border-[#34d399] bg-[#34d399] text-[#0d0b0a] shadow-[0_0_10px_rgba(52,211,153,0.45)]'
                              : 'border-[#4b3e34] bg-[#14100d] text-transparent hover:border-[#34d399]/75'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </button>

                        <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-[#76695e]">
                          #{String(lesson.lessonNumber).padStart(2, '0')}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectLesson(lesson)}
                              className={`truncate text-left text-sm font-semibold transition hover:text-[#fde68a] ${
                                isDone ? 'text-[#d1fae5]' : 'text-[#f5efe6]'
                              }`}
                            >
                              {lesson.title}
                            </button>
                            <span className="shrink-0 rounded-md border border-[#2d2621] bg-[#14100d] px-1.5 py-0.5 font-mono text-[10px] text-[#34d399]">
                              {lesson.thumbPattern}
                            </span>
                            {lesson.swingAmount ? (
                              <span className="shrink-0 rounded-md border border-[#fb923c]/35 bg-[#fb923c]/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#fed7aa]">
                                Swing
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Right: Stars + Target BPM + PB + Favorite + Practice Button */}
                      <div className="flex shrink-0 items-center gap-3 pl-9 sm:pl-0">
                        <span
                          className="hidden items-center gap-0.5 md:inline-flex"
                          title={`Difficulty Tier ${lesson.difficulty}/5`}
                        >
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < lesson.difficulty
                                  ? 'fill-[#fbbf24] text-[#fbbf24]'
                                  : 'text-[#312924]'
                              }`}
                            />
                          ))}
                        </span>

                        <span className="w-[70px] text-right font-mono text-xs tabular-nums text-[#d6c9bc]">
                          {lesson.targetBpm}{' '}
                          <span className="text-[10px] text-[#76695e]">BPM</span>
                        </span>

                        <div className="hidden w-[66px] justify-end lg:flex">
                          {pb ? (
                            <span className="inline-flex items-center gap-1 rounded border border-[#fbbf24]/35 bg-[#fbbf24]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#fde68a]">
                              <Trophy className="h-2.5 w-2.5" />
                              {pb}
                            </span>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleFavorite(lesson.id)}
                          aria-label={isFav ? 'Remove from saved' : 'Save lesson'}
                          className={`rounded-lg p-1.5 transition ${
                            isFav
                              ? 'text-[#fbbf24]'
                              : 'text-[#5b4f45] hover:text-[#d6c9bc]'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectLesson(lesson)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            isActive
                              ? 'bg-[#fbbf24] text-[#0d0b0a]'
                              : 'bg-[#2a221c] text-[#fde68a] hover:bg-[#34d399] hover:text-[#0d0b0a]'
                          }`}
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>Practice</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {filteredLessons.length === 0 && (
        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613] p-10 text-center text-sm text-[#9c8d7f]">
          No single lessons match your current filters. Try clearing search or adjusting status/tier filters.
        </div>
      )}
    </div>
  );
}
