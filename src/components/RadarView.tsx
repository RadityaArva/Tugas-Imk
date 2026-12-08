import React, { useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  Flame,
  ShieldAlert,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { TaskStatus } from "../types/syla";
import { ParallaxDepth, ScrollParallax, TiltCard3D } from "./MotionPrimitives";

export function RadarView() {
  const {
    tasks,
    weekLoads,
    weeklyCapacityHours,
    week6TotalHours,
    streakDays,
    searchQuery,
    setSearchQuery,
    updateTaskStatus,
    setActiveTab,
    setTaskSubView,
    setDrawerOpen,
    showToast,
  } = useSyla();

  const [selectedWeekIdx, setSelectedWeekIdx] = useState(5);

  const q = searchQuery.trim().toLowerCase();
  const filteredTasks = tasks.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.courseCode.toLowerCase().includes(q) ||
      t.courseName.toLowerCase().includes(q)
  );

  const activeDeadlines = tasks.filter((t) => t.status !== "Selesai").length;
  const highPriorityCount = tasks.filter(
    (t) => t.status !== "Selesai" && t.priority === "Tinggi"
  ).length;

  const selectedWeekHours =
    selectedWeekIdx === 5 ? week6TotalHours : weekLoads[selectedWeekIdx] ?? 15;
  const selectedStatus =
    selectedWeekHours > 20 ? "Kritis" : selectedWeekHours >= 10 ? "Padat" : "Aman";

  const cycleTaskStatus = (id: string, current: TaskStatus) => {
    const order: TaskStatus[] = ["Belum", "Dikerjakan", "Selesai"];
    const next = order[(order.indexOf(current) + 1) % order.length];
    updateTaskStatus(id, next);
    showToast(`Status tugas diubah menjadi "${next}"`);
  };

  return (
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-4">
      {/* Compact Hero Header */}
      <ParallaxDepth speed={0.14}>
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-stagger">
          <div>
            <p className="font-mono-tabular text-[11px] text-on-surface-variant">
              Semester Ganjil 2026 · Minggu ke-6
            </p>
            <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.02em] font-semibold text-on-surface mt-0.5">
              Peta Kepadatan &amp; Radar Prioritas
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("input")}
              className="px-3.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-[12px] font-medium text-on-surface hover:border-outline-variant/60 transition-colors active:scale-95 whitespace-nowrap"
            >
              + Unggah Silabus
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 active:scale-95 transition-all whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Tanya SylaAI</span>
            </button>
          </div>
        </section>
      </ParallaxDepth>

      {/* Compact 3-Metric Strip */}
      <ScrollParallax offsetPx={12} tiltDeg={1.4}>
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 animate-stagger animate-delay-1">
        <TiltCard3D maxTilt={2.5} className="bento-card p-3.5 sm:p-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-[12px] text-on-surface-variant">Beban Minggu Ini</span>
            <div className="font-mono-tabular text-[22px] leading-[28px] font-semibold text-on-surface mt-0.5">
              {String(week6TotalHours).replace(".", ",")}j
            </div>
          </div>
          <div className="text-right">
            <span
              className={`font-mono-tabular text-[12px] font-medium block ${
                week6TotalHours <= weeklyCapacityHours
                  ? "text-secondary"
                  : "text-primary-container"
              }`}
            >
              {week6TotalHours <= weeklyCapacityHours ? "Aman" : "Padat"}
            </span>
            <span className="font-mono-tabular text-[11px] text-on-surface-variant">
              Target {String(weeklyCapacityHours).replace(".", ",")}j
            </span>
          </div>
        </TiltCard3D>

        <TiltCard3D maxTilt={2.5} className="bento-card p-3.5 sm:p-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-[12px] text-on-surface-variant">Deadline Aktif</span>
            <div className="font-mono-tabular text-[22px] leading-[28px] font-semibold text-on-surface mt-0.5">
              {String(activeDeadlines).padStart(2, "0")}
            </div>
          </div>
          <div className="text-right">
            <span className="font-mono-tabular text-[12px] font-medium text-primary block">
              {highPriorityCount} Prioritas Tinggi
            </span>
            <span className="font-mono-tabular text-[11px] text-on-surface-variant">
              Minggu ke-6
            </span>
          </div>
        </TiltCard3D>

        <TiltCard3D maxTilt={2.5} className="bento-card p-3.5 sm:p-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-[12px] text-on-surface-variant">Konsistensi Belajar</span>
            <div className="font-mono-tabular text-[22px] leading-[28px] font-semibold text-on-surface mt-0.5 flex items-center gap-1.5">
              <span>{streakDays}d</span>
              <Flame className="w-4 h-4 text-tertiary" />
            </div>
          </div>
          <div className="text-right">
            <span className="font-mono-tabular text-[12px] font-medium text-tertiary block">
              Rekor Aktif
            </span>
            <span className="font-mono-tabular text-[11px] text-on-surface-variant">
              Semester 3
            </span>
          </div>
        </TiltCard3D>
      </section>
      </ScrollParallax>

      {/* Active Search Indicator */}
      {q && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-primary-container/10 border border-primary-container/25 text-[12px]">
          <span className="text-on-surface">
            Menampilkan hasil pencarian untuk{" "}
            <strong className="text-primary font-medium">&ldquo;{searchQuery}&rdquo;</strong> (
            {filteredTasks.length} tugas)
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

      {/* Middle 12-Col Bento: 16-Week Density Radar + Agenda Terdekat */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch animate-stagger animate-delay-2">
        {/* Left 7 Cols: Peta Kepadatan 16 Pekan */}
        <ScrollParallax offsetPx={-14} tiltDeg={1.2} className="lg:col-span-7 flex">
          <TiltCard3D maxTilt={1.6} className="w-full bento-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                Peta Kepadatan 16 Pekan
              </h2>
              <p className="text-[12px] text-on-surface-variant">
                Klik pekan untuk inspeksi intensitas jam
              </p>
            </div>
            <span className="font-mono-tabular text-[12px] text-primary whitespace-nowrap">
              Pekan ke-{selectedWeekIdx + 1} · {String(selectedWeekHours).replace(".", ",")}j
            </span>
          </div>

          {/* 16-Week Interactive 3D Bar Matrix */}
          <div className="grid grid-cols-8 sm:grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5 items-end pt-1">
            {weekLoads.map((load, idx) => {
              const effectiveLoad = idx === 5 ? week6TotalHours : load;
              const isSelected = idx === selectedWeekIdx;
              const heightPct = Math.min(100, Math.max(24, (effectiveLoad / 24) * 100));
              const barColor =
                effectiveLoad > 20
                  ? "bg-gradient-to-t from-primary-container/85 to-primary"
                  : effectiveLoad >= 15
                  ? "bg-gradient-to-t from-primary-container/45 to-primary-container/75"
                  : effectiveLoad >= 12
                  ? "bg-primary-container/35"
                  : "bg-surface-container-high";

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedWeekIdx(idx)}
                  className="flex flex-col items-center gap-1 group focus:outline-none min-w-0"
                  title={`Minggu ${idx + 1}: ${effectiveLoad} Jam`}
                >
                  <div className="w-full h-20 rounded-lg bg-surface-container-lowest/70 p-0.5 flex items-end overflow-hidden border border-outline-variant/15 transition-transform duration-200 group-hover:-translate-y-1">
                    <div
                      className={`w-full rounded-md transition-all duration-200 ${barColor} ${
                        isSelected
                          ? "ring-1 ring-primary shadow-[0_0_12px_rgba(249,148,110,0.4)]"
                          : "group-hover:opacity-90"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono-tabular text-[10px] ${
                      isSelected ? "text-primary font-semibold" : "text-on-surface-variant"
                    }`}
                  >
                    M{idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Inspector Footer Row (Clean inline strip instead of heavy nested box) */}
          <div className="pt-3 border-t border-outline-variant/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldAlert className="w-4 h-4 text-primary-container shrink-0" />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-on-surface truncate">
                  Minggu ke-{selectedWeekIdx + 1}:{" "}
                  <span className="font-mono-tabular text-primary">
                    {String(selectedWeekHours).replace(".", ",")} Jam
                  </span>{" "}
                  · {selectedStatus}
                </p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  Batas mingguan: {String(weeklyCapacityHours).replace(".", ",")}j
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setTaskSubView("daily");
                setActiveTab("kanban");
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-[12px] font-medium text-on-surface hover:border-primary-container/50 transition-colors shrink-0 whitespace-nowrap"
            >
              <span>Inspeksi Bentrok</span>
              <ArrowRight className="w-3.5 h-3.5 text-primary" />
            </button>
          </div>
          </TiltCard3D>
        </ScrollParallax>

        {/* Right 5 Cols: Agenda Terdekat */}
        <ScrollParallax offsetPx={16} tiltDeg={1.2} className="lg:col-span-5 flex">
          <TiltCard3D maxTilt={1.6} className="w-full bento-card p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              Agenda Terdekat
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab("kalender")}
              className="text-[12px] font-mono-tabular text-primary hover:underline whitespace-nowrap"
            >
              Kalender →
            </button>
          </div>

          <div className="divide-y divide-outline-variant/15 flex-1 flex flex-col justify-center">
            {filteredTasks
              .filter((t) => t.status !== "Selesai")
              .slice(0, 3)
              .map((task) => (
                <div
                  key={task.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                      <span className="text-primary">{task.courseCode}</span> ·{" "}
                      {task.weightNote || `${task.weightPercent}%`}
                    </span>
                    <p className="text-[13px] font-medium text-on-surface truncate mt-0.5">
                      {task.title}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-on-surface-variant mt-0.5 flex items-center gap-1">
                      <CalendarClock className="w-3 h-3 shrink-0" />
                      <span className="truncate">{task.deadlineLabel}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => cycleTaskStatus(task.id, task.status)}
                    className={`shrink-0 px-2.5 py-1 rounded-md font-mono-tabular text-[11px] whitespace-nowrap transition-colors ${
                      task.status === "Dikerjakan"
                        ? "bg-tertiary/15 text-tertiary"
                        : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {task.status}
                  </button>
                </div>
              ))}
          </div>
          </TiltCard3D>
        </ScrollParallax>
      </section>

      {/* Bottom Bento: Prioritas Hari Ini */}
      <ScrollParallax offsetPx={18} tiltDeg={1.0}>
        <section className="space-y-3 animate-stagger animate-delay-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[15px] font-semibold text-on-surface">
            Prioritas Hari Ini
          </h2>
          <span className="font-mono-tabular text-[12px] text-on-surface-variant">
            {filteredTasks.length} Tugas Terdaftar
          </span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="bento-card p-6 text-center text-[13px] text-on-surface-variant">
            Tidak ada tugas yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredTasks.map((task) => {
              const statusClass =
                task.status === "Selesai"
                  ? "bg-secondary/15 text-secondary"
                  : task.status === "Dikerjakan"
                  ? "bg-tertiary/15 text-tertiary"
                  : "bg-surface-container-high text-on-surface-variant";

              return (
                <TiltCard3D
                  key={task.id}
                  maxTilt={2.6}
                  className="bento-card p-4 flex flex-col justify-between gap-3 h-full hover:border-outline-variant/45 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="font-mono-tabular text-[11px] text-primary block truncate">
                        {task.courseName} · {task.courseCode}
                      </span>
                      <h3 className="text-[14px] font-medium text-on-surface mt-0.5 leading-snug">
                        {task.title}
                      </h3>
                      <p className="font-mono-tabular text-[11px] text-on-surface-variant mt-1">
                        {task.deadlineLabel} · {String(task.estimatedHours).replace(".", ",")}j
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => cycleTaskStatus(task.id, task.status)}
                      className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] shrink-0 whitespace-nowrap transition-transform active:scale-95 ${statusClass}`}
                    >
                      {task.status}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-outline-variant/15">
                    <button
                      type="button"
                      onClick={() => {
                        setTaskSubView("daily");
                        setActiveTab("kanban");
                      }}
                      className="px-2.5 py-1 rounded-md bg-surface-container-high border border-outline-variant/20 text-on-surface font-mono-tabular text-[11px] flex items-center gap-1.5 hover:border-primary-container/50 transition-colors whitespace-nowrap"
                    >
                      <Timer className="w-3 h-3 text-primary" />
                      <span>25:00 Fokus</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTaskSubView("daily");
                        setActiveTab("kanban");
                      }}
                      className="text-[11px] font-medium text-on-surface-variant flex items-center gap-1 hover:text-on-surface transition-colors whitespace-nowrap"
                    >
                      {task.status === "Selesai" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-secondary" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      <span>Brankas Offline</span>
                    </button>
                  </div>
                </TiltCard3D>
              );
            })}
          </div>
        )}
      </section>
      </ScrollParallax>
    </main>
  );
}
