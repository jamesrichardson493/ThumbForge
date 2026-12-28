import { useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Trophy,
  Upload,
} from 'lucide-react';
import type { ProgressState } from '../types/thumb';
import { ALL_LESSONS, getLessonById, PILLARS } from '../data/routines';
import { formatTimeMMSS } from '../audio/metronomeMath';
import { exportProgressJson, importAndMergeProgressJson } from '../utils/storage';

interface ProgressViewProps {
  progress: ProgressState;
  onImportProgress: (next: ProgressState) => void;
  onSelectLessonId: (lessonId: string) => void;
}

function formatPracticeTime(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}m`;
}

export function ProgressView({
  progress,
  onImportProgress,
  onSelectLessonId,
}: ProgressViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const completedSet = useMemo(
    () => new Set(progress.completedLessonIds),
    [progress.completedLessonIds]
  );

  const masteredCount = useMemo(
    () => ALL_LESSONS.filter((l) => completedSet.has(l.id)).length,
    [completedSet]
  );

  const fastestPb = useMemo(() => {
    const vals = Object.values(progress.personalBests);
    return vals.length > 0 ? Math.max(...vals) : 0;
  }, [progress.personalBests]);

  const handleExport = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thumbforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const merged = importAndMergeProgressJson(progress, String(reader.result));
        const added = merged.completedLessonIds.length - progress.completedLessonIds.length;
        onImportProgress(merged);
        setImportStatus(
          `Merged backup: ${merged.completedLessonIds.length} mastered lessons (${added >= 0 ? `+${added}` : added} new).`
        );
      } catch (err) {
        setImportStatus(
          err instanceof Error ? err.message : 'Could not parse backup JSON file.'
        );
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Lessons Mastered
            </span>
            <Award className="h-4 w-4 text-[#34d399]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {masteredCount}
            <span className="ml-1 text-sm font-medium text-[#8e7f72]">
              / {ALL_LESSONS.length}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Practice Time
            </span>
            <Clock className="h-4 w-4 text-[#fbbf24]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {formatPracticeTime(progress.totalPracticeSec)}
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Daily Streak
            </span>
            <Flame className="h-4 w-4 text-[#fb923c]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {progress.streakDays}
            <span className="ml-1 text-sm font-medium text-[#8e7f72]">days</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Fastest PB
            </span>
            <Trophy className="h-4 w-4 text-[#38bdf8]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {fastestPb > 0 ? fastestPb : '—'}
            {fastestPb > 0 && (
              <span className="ml-1 text-sm font-medium text-[#8e7f72]">BPM</span>
            )}
          </div>
        </div>
      </div>

      {/* Pillar Mastery Bars */}
      <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#f5efe6]">Pillar Mastery</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d2621] bg-[#14100d] px-3 py-1.5 text-xs font-semibold text-[#d6c9bc] hover:border-[#fbbf24]/50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d2621] bg-[#14100d] px-3 py-1.5 text-xs font-semibold text-[#d6c9bc] hover:border-[#34d399]/50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import / Merge JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportFile(e.target.files?.[0])}
            />
          </div>
        </div>
        {importStatus && (
          <div className="mb-3 rounded-lg border border-[#34d399]/40 bg-[#34d399]/10 px-3 py-1.5 text-xs text-[#a7f3d0]">
            {importStatus}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PILLARS.map((pillar) => {
            const pLessons = ALL_LESSONS.filter((l) => l.pillar === pillar.id);
            const done = pLessons.filter((l) => completedSet.has(l.id)).length;
            const pct = pLessons.length > 0 ? Math.round((done / pLessons.length) * 100) : 0;

            return (
              <div
                key={pillar.id}
                className="rounded-xl border border-[#2d2621] bg-[#14100d] p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#f5efe6]">{pillar.label}</span>
                  <span className="font-mono text-[#a79889]">
                    {done} / {pLessons.length} ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#241e1a]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: pillar.accentColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Practice Log */}
      <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-5">
        <h2 className="mb-3 text-lg font-bold text-[#f5efe6]">Recent Practice Log</h2>
        {progress.sessions.length === 0 ? (
          <p className="text-sm text-[#8e7f72]">
            No practice sessions logged yet. Open any single lesson in the Practice Studio or check off mastered drills in the checklist to build your log.
          </p>
        ) : (
          <div className="divide-y divide-[#241e1a]">
            {progress.sessions.slice(0, 20).map((s) => {
              const lesson = getLessonById(s.lessonId);
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded bg-[#241e1a] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#fde68a]">
                      {s.lessonId}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectLessonId(s.lessonId)}
                      className="text-left font-semibold text-[#f5efe6] transition hover:text-[#34d399]"
                    >
                      {lesson ? lesson.title : s.lessonId}
                    </button>
                    {s.completedFull && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#34d399]/40 bg-[#34d399]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#a7f3d0]">
                        <CheckCircle2 className="h-3 w-3" />
                        Mastered
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 font-mono text-xs text-[#a79889]">
                    <span className="text-[#34d399]">{s.maxBpm} BPM</span>
                    <span>{formatTimeMMSS(s.durationSec)}</span>
                    <span>{s.dateIso}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
