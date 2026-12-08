import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Gauge,
  ShieldCheck,
  Snowflake,
  TrendingUp,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { ParallaxDepth, ScrollParallax, TiltCard3D } from "./MotionPrimitives";

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const LEVEL_CLASSES = [
  "bg-surface-container-high border border-outline-variant/20",
  "bg-on-primary-fixed",
  "bg-on-primary-fixed-variant",
  "bg-inverse-primary",
  "bg-primary-container",
];
const HOURS_MAP = ["0 Jam", "0,75 Jam", "1,5 Jam", "3,25 Jam", "4,5 Jam"];
const SAMPLE_TASKS = [
  { name: "Wireframe SylaRadar", hours: "1,5j" },
  { name: "Latihan Query SQL", hours: "1,0j" },
  { name: "Ringkasan Modul OS", hours: "0,75j" },
  { name: "Eksperimen Metode Numerik", hours: "1,25j" },
  { name: "Review Paper IMK", hours: "0,5j" },
];

export function ProgressReportView() {
  const {
    courses,
    streakDays,
    restFreezesRemaining,
    useRestFreeze,
    week6TotalHours,
    weeklyCapacityHours,
    todayFocusHours,
    searchQuery,
    setSearchQuery,
  } = useSyla();

  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({
    row: 3,
    col: 13,
  });
  const [courseFilter, setCourseFilter] = useState<"all" | "praktikum" | "teori">("all");

  const utilizationPct = Math.min(
    100,
    Math.round((week6TotalHours / Math.max(1, weeklyCapacityHours)) * 100)
  );

  const heatmapData = useMemo(() => {
    const grid: number[][] = [];
    for (let r = 0; r < 7; r++) {
      const row: number[] = [];
      for (let c = 0; c < 16; c++) {
        const seed = (r * 7 + c * 13) % 11;
        let level = 0;
        if (c >= 11) {
          level = seed > 8 ? 4 : seed > 5 ? 3 : seed > 2 ? 2 : 1;
        } else {
          level = seed > 9 ? 4 : seed > 6 ? 3 : seed > 3 ? 2 : seed > 1 ? 1 : 0;
        }
        if (r === 3 && c === 13) level = 3;
        if (r === 2 && c === 15) {
          level = todayFocusHours >= 4 ? 4 : todayFocusHours >= 2.5 ? 3 : 2;
        }
        row.push(level);
      }
      grid.push(row);
    }
    return grid;
  }, [todayFocusHours]);

  const activeLevel = heatmapData[selectedCell.row]?.[selectedCell.col] ?? 3;
  const isDefaultCell = selectedCell.row === 3 && selectedCell.col === 13;
  const inspectorDateLabel = isDefaultCell
    ? "Kamis, 4 Des 2026"
    : `${DAYS[selectedCell.row]}, Minggu ke-${selectedCell.col + 1}`;

  const inspectorTasks = useMemo(() => {
    if (activeLevel === 0) return [];
    if (isDefaultCell) return SAMPLE_TASKS.slice(0, 3);
    const count = Math.min(activeLevel, 3);
    return Array.from({ length: count }, (_, i) => {
      return SAMPLE_TASKS[(selectedCell.row + selectedCell.col + i) % SAMPLE_TASKS.length];
    });
  }, [activeLevel, isDefaultCell, selectedCell]);

  const q = searchQuery.trim().toLowerCase();
  const visibleCourses = courses.filter((c) => {
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (courseFilter === "all") return true;
    return c.category === courseFilter;
  });

  return (
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-4">
      {/* Compact Header & Metric Strip */}
      <ParallaxDepth speed={0.14}>
        <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 animate-stagger">
          <div>
            <p className="font-mono-tabular text-[11px] text-on-surface-variant">
              Semester Ganjil 2026 · Ringkasan Performa
            </p>
            <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface tracking-tight mt-0.5">
              Academic Progress Report
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full xl:w-auto">
            <TiltCard3D maxTilt={2.5} className="bento-card px-4 py-3 flex items-center gap-3">
              <Gauge className="w-4 h-4 text-tertiary shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-on-surface-variant truncate">Utilisasi Kapasitas</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-[18px] font-semibold text-on-surface">
                    {utilizationPct}%
                  </span>
                  <span className="font-mono-tabular text-[11px] text-tertiary whitespace-nowrap">
                    {String(week6TotalHours).replace(".", ",")} /{" "}
                    {String(weeklyCapacityHours).replace(".", ",")}j
                  </span>
                </div>
              </div>
            </TiltCard3D>

            <TiltCard3D maxTilt={2.5} className="bento-card px-4 py-3 flex items-center gap-3">
              <TrendingUp className="w-4 h-4 text-secondary shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-on-surface-variant truncate">Rasio Cicilan</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-[18px] font-semibold text-on-surface">
                    78%
                  </span>
                  <span className="font-mono-tabular text-[11px] text-secondary whitespace-nowrap">
                    +24% ↗
                  </span>
                </div>
              </div>
            </TiltCard3D>

            <TiltCard3D maxTilt={2.5} className="bento-card px-4 py-3 flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-primary-container shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-on-surface-variant truncate">Pekan Dinetralkan</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-[18px] font-semibold text-on-surface">
                    3 Pekan
                  </span>
                  <span className="font-mono-tabular text-[11px] text-primary-container whitespace-nowrap">
                    M3, 5, 6
                  </span>
                </div>
              </div>
            </TiltCard3D>
          </div>
        </section>
      </ParallaxDepth>

      {/* Active Search Indicator */}
      {q && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-primary-container/10 border border-primary-container/25 text-[12px]">
          <span className="text-on-surface">
            Menampilkan mata kuliah untuk{" "}
            <strong className="text-primary font-medium">&ldquo;{searchQuery}&rdquo;</strong>
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
          >
            <X className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      )}

      {/* 16-Week Consistency Streak & Day Inspector */}
      <ScrollParallax offsetPx={14} tiltDeg={1.0}>
        <TiltCard3D maxTilt={1.2} className="bento-card p-4 sm:p-5 animate-stagger animate-delay-1">
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                  Konsistensi Belajar Harian (16 Pekan)
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  Pilih kotak tanggal untuk melihat rincian sesi fokus
                </p>
              </div>
              <div className="flex items-center gap-1 font-mono-tabular text-[11px] text-on-surface-variant shrink-0">
                <span>0j</span>
                <span className="w-3 h-3 rounded-xs bg-surface-container-high border border-outline-variant/20" />
                <span className="w-3 h-3 rounded-xs bg-on-primary-fixed" />
                <span className="w-3 h-3 rounded-xs bg-on-primary-fixed-variant" />
                <span className="w-3 h-3 rounded-xs bg-inverse-primary" />
                <span className="w-3 h-3 rounded-xs bg-primary-container" />
                <span>&gt;4j</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1 no-scrollbar">
              <div className="min-w-[540px]">
                <div className="grid grid-cols-[32px_repeat(16,minmax(0,1fr))] gap-1 mb-1.5 font-mono-tabular text-[10px] text-on-surface-variant text-center">
                  <span />
                  {Array.from({ length: 16 }, (_, i) => (
                    <span key={i}>M{i + 1}</span>
                  ))}
                </div>

                <div className="space-y-1">
                  {DAYS.map((dayName, rIdx) => (
                    <div
                      key={dayName}
                      className="grid grid-cols-[32px_repeat(16,minmax(0,1fr))] gap-1 items-center"
                    >
                      <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                        {dayName}
                      </span>
                      {heatmapData[rIdx].map((level, cIdx) => {
                        const isSelected =
                          selectedCell.row === rIdx && selectedCell.col === cIdx;
                        return (
                          <button
                            key={cIdx}
                            type="button"
                            onClick={() => setSelectedCell({ row: rIdx, col: cIdx })}
                            onMouseEnter={() => setSelectedCell({ row: rIdx, col: cIdx })}
                            aria-label={`${dayName} Minggu ${cIdx + 1}: ${HOURS_MAP[level]}`}
                            className={`w-full aspect-square rounded-[4px] transition-transform duration-150 focus:outline-none ${
                              LEVEL_CLASSES[level]
                            } ${
                              isSelected
                                ? "scale-125 z-10 ring-1 ring-primary-container shadow-md"
                                : "hover:scale-125 hover:z-10"
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Day Inspector */}
          <div className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-outline-variant/20 pt-4 lg:pt-0 lg:pl-5 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[12px] text-primary font-medium">
                  <Flame className="w-3.5 h-3.5" />
                  {streakDays} Hari Streak
                </span>
                <button
                  type="button"
                  disabled={restFreezesRemaining <= 0}
                  onClick={useRestFreeze}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-container-high border border-outline-variant/20 text-[11px] text-secondary hover:border-secondary/40 disabled:opacity-50 transition-colors"
                >
                  <Snowflake className="w-3 h-3" />
                  <span>Libur ({restFreezesRemaining}/2)</span>
                </button>
              </div>

              <div className="pt-2 border-t border-outline-variant/15">
                <p className="text-[13px] font-medium text-on-surface">{inspectorDateLabel}</p>
                <p className="font-mono-tabular text-[11px] text-primary mt-0.5">
                  Total Fokus: {HOURS_MAP[activeLevel]}
                </p>
              </div>

              <ul className="space-y-1.5 text-[12px] text-on-surface-variant">
                {inspectorTasks.length === 0 ? (
                  <li>Hari istirahat (0 sesi fokus).</li>
                ) : (
                  inspectorTasks.map((t, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-on-surface min-w-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0" />
                        <span className="truncate">{t.name}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] shrink-0">{t.hours}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>
        </TiltCard3D>
      </ScrollParallax>

      {/* Bottom 2-Column Bento */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 animate-stagger animate-delay-2">
        <ScrollParallax offsetPx={-14} tiltDeg={1.2} className="lg:col-span-7 flex">
          <TiltCard3D maxTilt={1.6} className="w-full bento-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              Progres Per Mata Kuliah
            </h2>
            <div className="flex items-center gap-1 bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/20 self-start sm:self-auto shrink-0">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "praktikum", label: "Praktikum" },
                  { id: "teori", label: "Teori" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCourseFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                    courseFilter === f.id
                      ? "bg-surface-container-highest text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {visibleCourses.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-on-surface-variant">
              Tidak ada mata kuliah yang cocok dengan filter saat ini.
            </p>
          ) : (
            <div className="space-y-3">
              {visibleCourses.map((course) => (
                <div key={course.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-on-surface">
                      {course.code} · {course.name}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] text-on-surface-variant whitespace-nowrap">
                      <span className="text-on-surface">
                        {course.totalHours.toFixed(1).replace(".", ",")}j
                      </span>
                      <span>·</span>
                      <span>{course.summaryText}</span>
                      <span>·</span>
                      <span
                        className={
                          course.category === "organisasi"
                            ? "text-secondary"
                            : "text-primary-container"
                        }
                      >
                        {course.statusText}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        course.category === "organisasi" ? "bg-secondary" : "bg-primary-container"
                      }`}
                      style={{ width: `${course.progressPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          </TiltCard3D>
        </ScrollParallax>

        <ScrollParallax offsetPx={18} tiltDeg={1.2} className="lg:col-span-5 flex">
          <TiltCard3D maxTilt={1.6} className="w-full bento-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              Evaluasi Kebiasaan &amp; Log Pekan Neraka
            </h2>

            <div className="space-y-2 pb-3 border-b border-outline-variant/15">
              <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                <span className="text-secondary">Cicilan Harian (78%)</span>
                <span className="text-primary-container">Mepet H-1 (22%)</span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-container-high overflow-hidden flex gap-0.5">
                <div className="h-full rounded-l-full bg-secondary" style={{ width: "78%" }} />
                <div
                  className="h-full rounded-r-full bg-primary-container"
                  style={{ width: "22%" }}
                />
              </div>
              <p className="text-[11px] text-on-surface-variant">
                Mayoritas tugas diselesaikan bertahap minimal 3 hari sebelum tenggat.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-on-surface">
                Log Pekan Neraka Dinetralkan
              </span>
              <span className="font-mono-tabular text-[11px] text-secondary whitespace-nowrap">
                16,0 Jam Dihemat
              </span>
            </div>

            <div className="divide-y divide-outline-variant/15">
              {[
                {
                  week: "Minggu ke-6",
                  before: "23,5j",
                  after: `${String(week6TotalHours).replace(".", ",")}j`,
                },
                { week: "Minggu ke-5", before: "21,0j", after: "16,0j" },
                { week: "Minggu ke-3", before: "22,0j", after: "17,0j" },
              ].map((entry) => (
                <div
                  key={entry.week}
                  className="flex items-center justify-between py-2 first:pt-1 last:pb-0"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-secondary shrink-0" />
                    <span className="text-[12px] font-medium text-on-surface">{entry.week}</span>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-on-surface-variant whitespace-nowrap">
                    {entry.before} → <span className="text-secondary">{entry.after}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
          </TiltCard3D>
        </ScrollParallax>
      </section>
    </main>
  );
}
