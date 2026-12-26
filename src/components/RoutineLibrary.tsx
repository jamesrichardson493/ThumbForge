import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  Play,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import type { PillarId, Routine, ThumbForgeProgress } from '../types/thumb';
import { getPillarMeta, PILLARS } from '../data/routines';
import { recommendNextRoutine } from '../utils/storage';

interface RoutineLibraryProps {
  routines: Routine[];
  progress: ThumbForgeProgress;
  activeRoutineId: string;
  onSelectRoutine: (routineId: string) => void;
  onToggleFavorite: (routineId: string) => void;
}

export function RoutineLibrary({
  routines,
  progress,
  activeRoutineId,
  onSelectRoutine,
  onToggleFavorite,
}: RoutineLibraryProps) {
  const [selectedPillar, setSelectedPillar] = useState<PillarId | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<number | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const recommended = useMemo(
    () => recommendNextRoutine(routines, progress),
    [routines, progress]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return routines.filter((r) => {
      if (selectedPillar !== 'all' && r.pillar !== selectedPillar) return false;
      if (selectedDifficulty !== 'all' && r.difficulty !== selectedDifficulty) return false;
      if (favoritesOnly && !progress.favorites.includes(r.id)) return false;
      if (q) {
        const hay = `${r.code} ${r.title} ${r.description} ${r.keySignature}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [routines, selectedPillar, selectedDifficulty, favoritesOnly, searchQuery, progress.favorites]);

  const completedCount = routines.filter((r) => (progress.routines[r.id]?.completedCount ?? 0) > 0).length;

  return (
    <div className="space-y-5">
      {/* Spotlight Recommended 10-Min Session */}
      {recommended && (
        <div className="relative overflow-hidden rounded-2xl border border-[#fbbf24]/40 bg-gradient-to-r from-[#241c13] via-[#1a1613] to-[#11201a] p-5 shadow-2xl shadow-black/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="mb-1.5 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#fbbf24]" />
                <span className="text-[11px] font-semibold tracking-[0.16em] text-[#fde68a] uppercase">
                  Recommended Next 10-Minute Routine
                </span>
                <span className="rounded-md bg-[#34d399]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#a7f3d0]">
                  {recommended.code}
                </span>
              </div>
              <h2 className="text-xl font-bold text-[#f5efe6] sm:text-2xl">
                {recommended.title}
              </h2>
              <p className="mt-1 text-sm text-[#c7b9aa]">{recommended.description}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#a79889]">
                <span>{recommended.keySignature}</span>
                <span>•</span>
                <span>
                  {recommended.stages[0].startBpm} → {recommended.stages[3].targetBpm} BPM
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> 10:00 (4 stages)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectRoutine(recommended.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#34d399] px-5 py-3 text-sm font-bold text-[#0d0b0a] shadow-[0_0_24px_rgba(52,211,153,0.4)] transition hover:bg-[#6ee7b7]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start 10-Min Session</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Pillar Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPillar('all')}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                selectedPillar === 'all'
                  ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fde68a]'
                  : 'border-[#2d2621] bg-[#14100d] text-[#a79889] hover:text-[#f5efe6]'
              }`}
            >
              All ({routines.length})
            </button>
            {PILLARS.map((pillar) => {
              const active = selectedPillar === pillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setSelectedPillar(pillar.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-[#f5efe6]/40 bg-[#26201b] text-[#f5efe6]'
                      : 'border-[#2d2621] bg-[#14100d] text-[#a79889] hover:text-[#f5efe6]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: pillar.accentColor }}
                  />
                  <span>{pillar.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#76695e]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search routines, keys..."
              className="w-full rounded-lg border border-[#2d2621] bg-[#14100d] py-1.5 pr-3 pl-8 text-xs text-[#f5efe6] placeholder-[#66584b] outline-none focus:border-[#fbbf24]/60"
            />
          </div>
        </div>

        {/* Difficulty Tier + Favorites + Summary */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#241e1a] pt-3">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="mr-1 font-semibold tracking-wider text-[#8e7f72] uppercase">
              Tier:
            </span>
            <button
              type="button"
              onClick={() => setSelectedDifficulty('all')}
              className={`rounded-md border px-2 py-0.5 font-medium ${
                selectedDifficulty === 'all'
                  ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fde68a]'
                  : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f]'
              }`}
            >
              Any
            </button>
            {[1, 2, 3, 4, 5].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedDifficulty(tier)}
                className={`rounded-md border px-2 py-0.5 font-mono font-medium ${
                  selectedDifficulty === tier
                    ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fde68a]'
                    : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f]'
                }`}
              >
                T{tier}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`ml-2 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${
                favoritesOnly
                  ? 'border-[#fbbf24]/60 bg-[#fbbf24]/18 text-[#fde68a]'
                  : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f]'
              }`}
            >
              <Heart className={`h-3 w-3 ${favoritesOnly ? 'fill-current' : ''}`} />
              <span>Saved</span>
            </button>
          </div>

          <div className="font-mono text-[11px] text-[#8e7f72]">
            Showing <span className="text-[#f5efe6]">{filtered.length}</span> / {routines.length} routines •{' '}
            <span className="text-[#34d399]">{completedCount}</span> completed
          </div>
        </div>
      </div>

      {/* Routine Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((routine) => {
          const pillar = getPillarMeta(routine.pillar);
          const rp = progress.routines[routine.id];
          const isFav = progress.favorites.includes(routine.id);
          const isActive = routine.id === activeRoutineId;
          const minBpm = routine.stages[0].startBpm;
          const maxBpm = routine.stages[routine.stages.length - 1].targetBpm;

          return (
            <div
              key={routine.id}
              className={`group flex flex-col justify-between rounded-2xl border p-4 transition ${
                isActive
                  ? 'border-[#fbbf24]/65 bg-[#201a14]'
                  : 'border-[#2d2621] bg-[#1a1613]/95 hover:border-[#4b3e34]'
              }`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold text-[#0d0b0a]"
                      style={{ backgroundColor: pillar.accentColor }}
                    >
                      {routine.code}
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < routine.difficulty
                              ? 'fill-[#fbbf24] text-[#fbbf24]'
                              : 'text-[#312924]'
                          }`}
                        />
                      ))}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(routine.id)}
                    className={`rounded-lg p-1 transition ${
                      isFav ? 'text-[#fbbf24]' : 'text-[#5b4f45] hover:text-[#d6c9bc]'
                    }`}
                    title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h3 className="text-base font-bold text-[#f5efe6] group-hover:text-[#fde68a]">
                  {routine.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#a79889]">
                  {routine.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#9c8d7f]">
                  <span className="rounded border border-[#2d2621] bg-[#14100d] px-1.5 py-0.5">
                    {routine.keySignature}
                  </span>
                  <span className="rounded border border-[#2d2621] bg-[#14100d] px-1.5 py-0.5">
                    {minBpm}–{maxBpm} BPM
                  </span>
                  <span className="rounded border border-[#2d2621] bg-[#14100d] px-1.5 py-0.5">
                    10:00
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#241e1a] pt-3">
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  {rp?.completedCount ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-[#34d399]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {rp.completedCount}×
                      </span>
                      <span className="text-[#a79889]">PB {rp.bestBpm}</span>
                    </>
                  ) : (
                    <span className="text-[#76695e]">Not started</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRoutine(routine.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2a221c] px-3 py-1.5 text-xs font-semibold text-[#fde68a] transition hover:bg-[#34d399] hover:text-[#0d0b0a]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{isActive ? 'Resume' : 'Practice'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613] p-10 text-center text-sm text-[#9c8d7f]">
          No routines match your current filters. Try clearing your search or switching pillars.
        </div>
      )}
    </div>
  );
}
