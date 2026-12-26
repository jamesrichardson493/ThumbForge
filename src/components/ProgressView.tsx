import { useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Upload,
} from 'lucide-react';
import type { Routine, ThumbForgeProgress } from '../types/thumb';
import { PILLARS } from '../data/routines';
import { exportProgressJson, importProgressJson } from '../utils/storage';

interface ProgressViewProps {
  routines: Routine[];
  progress: ThumbForgeProgress;
  onImportProgress: (next: ThumbForgeProgress) => void;
  onSelectRoutine: (routineId: string) => void;
}

export function ProgressView({
  routines,
  progress,
  onImportProgress,
  onSelectRoutine,
}: ProgressViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const masteredRoutines = routines.filter(
    (r) => (progress.routines[r.id]?.completedCount ?? 0) > 0
  ).length;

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
        const next = importProgressJson(String(reader.result));
        onImportProgress(next);
        setImportStatus('Backup imported cleanly.');
      } catch {
        setImportStatus('Could not parse backup JSON file.');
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
              Sessions Done
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#34d399]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {progress.totalSessions}
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Minutes Logged
            </span>
            <Clock className="h-4 w-4 text-[#fbbf24]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {progress.totalMinutes}
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Current Streak
            </span>
            <Flame className="h-4 w-4 text-[#fb923c]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {progress.currentStreak}
            <span className="ml-1 text-sm font-medium text-[#8e7f72]">days</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4">
          <div className="flex items-center justify-between text-[#8e7f72]">
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Routines Completed
            </span>
            <Award className="h-4 w-4 text-[#38bdf8]" />
          </div>
          <div className="tabular-nums mt-2 font-mono text-3xl font-bold text-[#f5efe6]">
            {masteredRoutines}
            <span className="ml-1 text-sm font-medium text-[#8e7f72]">/ {routines.length}</span>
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
              <span>Import JSON</span>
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
            const pRoutines = routines.filter((r) => r.pillar === pillar.id);
            const done = pRoutines.filter(
              (r) => (progress.routines[r.id]?.completedCount ?? 0) > 0
            ).length;
            const pct = pRoutines.length > 0 ? Math.round((done / pRoutines.length) * 100) : 0;

            return (
              <div
                key={pillar.id}
                className="rounded-xl border border-[#2d2621] bg-[#14100d] p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#f5efe6]">{pillar.label}</span>
                  <span className="font-mono text-[#a79889]">
                    {done} / {pRoutines.length} ({pct}%)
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

      {/* Recent Sessions History */}
      <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-5">
        <h2 className="mb-3 text-lg font-bold text-[#f5efe6]">Recent 10-Minute Sessions</h2>
        {progress.recentSessions.length === 0 ? (
          <p className="text-sm text-[#8e7f72]">
            No sessions logged yet. Finish a 10-minute routine or click &ldquo;Log Done&rdquo; inside the Practice Studio to start building your streak.
          </p>
        ) : (
          <div className="divide-y divide-[#241e1a]">
            {progress.recentSessions.slice(0, 15).map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded bg-[#241e1a] px-2 py-0.5 font-mono text-[11px] font-bold text-[#fde68a]">
                    {s.routineCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectRoutine(s.routineId)}
                    className="font-semibold text-[#f5efe6] hover:text-[#34d399]"
                  >
                    {s.routineTitle}
                  </button>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs text-[#a79889]">
                  <span className="text-[#34d399]">Peak {s.peakBpm} BPM</span>
                  <span>{Math.round(s.durationSeconds / 60)} min</span>
                  <span>{new Date(s.completedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
