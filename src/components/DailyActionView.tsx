import React, { useEffect, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { MicroStep, TaskStatus, VaultItem } from "../types/syla";
import { ParallaxDepth, ScrollParallax, TiltCard3D } from "./MotionPrimitives";

export function DailyActionView() {
  const {
    tasks,
    taskSubView,
    setTaskSubView,
    dailyCapacityHours,
    weeklyCapacityHours,
    activeOrgHours,
    todayFocusHours,
    vaultItems,
    teamMembers,
    searchQuery,
    setSearchQuery,
    selectedAiModel,
    customAiModelName,
    updateTaskStatus,
    shiftTaskWeek,
    updateMicroStep,
    setTaskMicroSteps,
    acceptAllMicroSteps,
    resetMicroSteps,
    logFocusSession,
    addVaultItem,
    updateTeamMemberPercent,
    showToast,
  } = useSyla();

  const [inspectorWeek, setInspectorWeek] = useState(6);
  const [selectedTaskId, setSelectedTaskId] = useState("task-imk-proj");
  const [isBreakingDown, setIsBreakingDown] = useState(false);

  const [totalSeconds, setTotalSeconds] = useState(24 * 60 + 15);
  const [timerRunning, setTimerRunning] = useState(false);
  const maxSeconds = 25 * 60;
  const circumference = 263.89;

  const [previewVault, setPreviewVault] = useState<VaultItem | null>(null);
  const [kanbanCourseFilter, setKanbanCourseFilter] = useState<string>("all");

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTotalSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const q = searchQuery.trim().toLowerCase();
  const matchesSearch = (t: (typeof tasks)[number]) =>
    !q ||
    t.title.toLowerCase().includes(q) ||
    t.courseCode.toLowerCase().includes(q) ||
    t.courseName.toLowerCase().includes(q);

  const weekTasks = tasks.filter(
    (t) => t.weekNumber === inspectorWeek && t.status !== "Selesai" && matchesSearch(t)
  );
  const weekCourseHours = Number(
    tasks
      .filter((t) => t.weekNumber === inspectorWeek && t.status !== "Selesai")
      .reduce((sum, t) => sum + t.estimatedHours, 0)
      .toFixed(1)
  );
  const weekTotalHours = Number((weekCourseHours + activeOrgHours).toFixed(1));
  const capacityRatioPct = Math.min(
    100,
    Math.round((weekTotalHours / Math.max(1, weeklyCapacityHours)) * 100)
  );
  const courseBarPct = Math.min(
    100,
    Math.round((weekCourseHours / Math.max(1, weeklyCapacityHours)) * 100)
  );
  const orgBarPct = Math.min(
    Math.max(0, 100 - courseBarPct),
    Math.round((activeOrgHours / Math.max(1, weeklyCapacityHours)) * 100)
  );

  const selectedTask =
    tasks.find((t) => t.id === selectedTaskId) ||
    tasks.find((t) => t.microSteps && t.microSteps.length > 0) ||
    tasks[0];

  const steps: MicroStep[] = selectedTask?.microSteps || [];
  const activeStep = steps.find((s) => s.status === "active") || steps[0];

  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const timerProgress = 1 - totalSeconds / maxSeconds;
  const strokeDashoffset = (circumference * timerProgress).toFixed(2);

  const handleBreakdownWithAI = async () => {
    if (!selectedTask) return;
    setIsBreakingDown(true);
    try {
      const res = await fetch("/api/syla/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskTitle: selectedTask.title,
          courseCode: selectedTask.courseCode,
          estimatedHours: selectedTask.estimatedHours,
          modelId: selectedAiModel,
          customModelName: customAiModelName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memecah tugas.");
      const generated: MicroStep[] = (data.steps || []).map(
        (st: { title: string; dayLabel: string; durationMinutes: number }, idx: number) => ({
          id: `step-ai-${Date.now()}-${idx}`,
          title: st.title,
          dayLabel: st.dayLabel,
          durationMinutes: st.durationMinutes || 45,
          status: idx === 0 ? "active" : "upcoming",
        })
      );
      if (generated.length > 0) {
        setTaskMicroSteps(selectedTask.id, generated);
        showToast(`SylaAI memecah "${selectedTask.title}" menjadi ${generated.length} sesi fokus`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal menghubungi SylaAI.");
    } finally {
      setIsBreakingDown(false);
    }
  };

  const handleCopySummaryWA = () => {
    const summary = `[SylaRadar] Update Minggu ke-${inspectorWeek}: Beban terkendali di ${String(
      weekTotalHours
    ).replace(".", ",")} Jam (Kuliah ${String(weekCourseHours).replace(
      ".",
      ","
    )}j + Organisasi ${String(activeOrgHours).replace(".", ",")}j). Fokus hari ini: ${
      activeStep?.title || selectedTask?.title
    }.`;
    navigator.clipboard?.writeText(summary);
    showToast("Ringkasan jadwal tersalin ke Clipboard!");
  };

  const handleCopyTeamWA = () => {
    const lines = teamMembers
      .map((m) => `• ${m.name} (${m.role}): ${m.percent}%`)
      .join("\n");
    navigator.clipboard?.writeText(`[Progres Tim: Proyek IMK]\n${lines}`);
    showToast("Update tim tersalin untuk Grup WA!");
  };

  const moveStepOrder = (index: number, delta: number) => {
    if (!selectedTask?.microSteps) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= selectedTask.microSteps.length) return;
    const copy = [...selectedTask.microSteps];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setTaskMicroSteps(selectedTask.id, copy);
  };

  const cycleDayLabel = (step: MicroStep) => {
    if (!selectedTask) return;
    const days = ["Hari Ini", "Besok", "Kamis", "Jumat", "Sabtu"];
    const next = days[(days.indexOf(step.dayLabel) + 1) % days.length];
    updateMicroStep(selectedTask.id, step.id, { dayLabel: next });
    showToast(`Sesi digeser ke "${next}"`);
  };

  const toggleStepStatus = (step: MicroStep) => {
    if (!selectedTask) return;
    const order: MicroStep["status"][] = ["upcoming", "active", "done"];
    const next = order[(order.indexOf(step.status) + 1) % order.length];
    updateMicroStep(selectedTask.id, step.id, { status: next });
  };

  const totalBreakdownMinutes = steps.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-4">
      {/* Compact Header & Sub-View Switcher */}
      <ParallaxDepth speed={0.14}>
        <section className="space-y-3 animate-stagger">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <p className="font-mono-tabular text-[11px] text-on-surface-variant flex items-center gap-1.5">
                  <CalendarClock className="w-3 h-3 text-primary" />
                  <span>Semester 3 · Minggu ke-{inspectorWeek}</span>
                </p>
                <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface mt-0.5">
                  {taskSubView === "daily" ? "Daily Action & Task Breakdown" : "Kanban Prioritas"}
                </h1>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-surface-container border border-outline-variant/25">
                <button
                  type="button"
                  onClick={() => setTaskSubView("daily")}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                    taskSubView === "daily"
                      ? "bg-surface-container-highest text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Aksi &amp; Pecah Tugas
                </button>
                <button
                  type="button"
                  onClick={() => setTaskSubView("kanban")}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                    taskSubView === "kanban"
                      ? "bg-surface-container-highest text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Kanban
                </button>
              </div>
            </div>

            {/* Compact KPI Strip */}
            <div className="bento-card px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-5 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant/20">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-container shrink-0" />
                <div>
                  <span className="text-[11px] text-on-surface-variant block leading-none">
                    Fokus Hari Ini
                  </span>
                  <span className="font-mono-tabular text-[14px] font-semibold text-on-surface whitespace-nowrap">
                    {todayFocusHours.toFixed(1).replace(".", ",")} /{" "}
                    {dailyCapacityHours.toFixed(1).replace(".", ",")}j
                  </span>
                </div>
              </div>
              <div className="sm:pl-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-tertiary shrink-0" />
                <div>
                  <span className="text-[11px] text-on-surface-variant block leading-none">
                    Dicicil
                  </span>
                  <span className="font-mono-tabular text-[14px] font-semibold text-on-surface whitespace-nowrap">
                    {steps.length} Sesi
                  </span>
                </div>
              </div>
              <div className="sm:pl-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-secondary shrink-0" />
                <div>
                  <span className="text-[11px] text-on-surface-variant block leading-none">
                    Status M{inspectorWeek}
                  </span>
                  <span
                    className={`font-mono-tabular text-[14px] font-semibold whitespace-nowrap ${
                      weekTotalHours > 20
                        ? "text-primary-container"
                        : weekTotalHours >= 10
                        ? "text-tertiary"
                        : "text-secondary"
                    }`}
                  >
                    {weekTotalHours > 20
                      ? "Merah"
                      : weekTotalHours >= 10
                      ? "Kuning"
                      : "Aman"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Slim Workload Reduction Banner */}
          <div className="bento-card px-4 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 border-secondary/25">
            <div className="flex items-center gap-2 min-w-0">
              <Check className="w-4 h-4 text-secondary shrink-0" />
              <p className="text-[12px] text-on-surface">
                <span className="text-secondary font-medium">Rencana Diterapkan:</span> Beban
                Minggu ke-{inspectorWeek} turun dari{" "}
                <span className="font-mono-tabular text-primary">23,5j</span> menjadi{" "}
                <span className="font-mono-tabular text-tertiary">
                  {String(weekTotalHours).replace(".", ",")}j (
                  {weekTotalHours > 20 ? "Merah" : weekTotalHours >= 10 ? "Kuning" : "Aman"})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySummaryWA}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/25 text-[12px] font-medium text-on-surface transition-all active:scale-95 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 text-secondary" />
              <span>Salin Ringkasan WA</span>
            </button>
          </div>
        </section>
      </ParallaxDepth>

      {/* Active Search Notice */}
      {q && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-primary-container/10 border border-primary-container/25 text-[12px]">
          <span className="text-on-surface">
            Filter tugas aktif untuk{" "}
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

      {taskSubView === "kanban" ? (
        /* KANBAN PRIORITAS SUB-VIEW */
        <section className="space-y-3 animate-stagger animate-delay-1">
          <div className="flex flex-wrap items-center gap-1 bg-surface-container p-1 rounded-lg border border-outline-variant/25 w-fit">
            {["all", "IF304", "IF302", "IF305", "IF301"].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setKanbanCourseFilter(code)}
                className={`px-3 py-1 rounded-md text-[12px] font-mono-tabular transition-colors whitespace-nowrap ${
                  kanbanCourseFilter === code
                    ? "bg-surface-container-highest text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {code === "all" ? "Semua" : code}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            {(["Belum", "Dikerjakan", "Selesai"] as TaskStatus[]).map((col) => {
              const colTasks = tasks.filter(
                (t) =>
                  t.status === col &&
                  matchesSearch(t) &&
                  (kanbanCourseFilter === "all" || t.courseCode === kanbanCourseFilter)
              );
              return (
                <div key={col} className="bento-card p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-outline-variant/15">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          col === "Selesai"
                            ? "bg-secondary"
                            : col === "Dikerjakan"
                            ? "bg-tertiary"
                            : "bg-primary-container"
                        }`}
                      />
                      <h3 className="font-headline text-[14px] font-semibold text-on-surface">
                        {col}
                      </h3>
                    </div>
                    <span className="font-mono-tabular text-[12px] text-on-surface-variant">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {colTasks.map((task) => (
                      <TiltCard3D
                        key={task.id}
                        maxTilt={2.8}
                        className="bg-surface-container-low border border-outline-variant/20 rounded-xl p-3 space-y-2.5 hover:border-outline-variant/45"
                      >
                        <div>
                          <span className="font-mono-tabular text-[11px] text-primary">
                            {task.courseCode} · {task.weightNote || `${task.weightPercent}%`}
                          </span>
                          <h4 className="text-[13px] font-medium text-on-surface mt-0.5 leading-snug">
                            {task.title}
                          </h4>
                          <p className="font-mono-tabular text-[11px] text-on-surface-variant mt-0.5">
                            {task.deadlineLabel} · {String(task.estimatedHours).replace(".", ",")}j
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/15">
                          <div className="flex items-center gap-1">
                            {(["Belum", "Dikerjakan", "Selesai"] as TaskStatus[])
                              .filter((s) => s !== col)
                              .map((target) => (
                                <button
                                  key={target}
                                  type="button"
                                  onClick={() => {
                                    updateTaskStatus(task.id, target);
                                    showToast(`Dipindahkan ke "${target}"`);
                                  }}
                                  className="px-2 py-0.5 rounded-md bg-surface-container-high border border-outline-variant/20 text-[11px] text-on-surface-variant hover:text-on-surface transition-colors whitespace-nowrap"
                                >
                                  → {target}
                                </button>
                              ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTaskId(task.id);
                              setTaskSubView("daily");
                            }}
                            className="text-[11px] font-mono-tabular text-primary hover:underline whitespace-nowrap"
                          >
                            Pecah
                          </button>
                        </div>
                      </TiltCard3D>
                    ))}
                    {colTasks.length === 0 && (
                      <p className="text-[12px] text-on-surface-variant/70 text-center py-6">
                        Kosong di kolom {col}.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* 3-COLUMN ASYMMETRIC BENTO WORKSPACE */
        <section className="grid grid-cols-1 lg:grid-cols-[31fr_39fr_30fr] gap-4 items-start animate-stagger animate-delay-1">
          {/* LEFT: Collision Inspector */}
          <ScrollParallax offsetPx={-14} tiltDeg={1.0}>
            <TiltCard3D maxTilt={1.5} className="bento-card p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                  Collision Inspector
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  Deteksi bentrok beban &amp; bobot
                </p>
              </div>
              <div className="inline-flex items-center gap-0.5 bg-surface-container-low border border-outline-variant/20 rounded-lg px-1.5 py-1 shrink-0">
                <button
                  type="button"
                  aria-label="Minggu sebelumnya"
                  onClick={() => setInspectorWeek((w) => Math.max(1, w - 1))}
                  className="text-on-surface-variant hover:text-on-surface p-0.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-tabular text-[11px] text-on-surface px-1 whitespace-nowrap">
                  M{inspectorWeek}
                </span>
                <button
                  type="button"
                  aria-label="Minggu berikutnya"
                  onClick={() => setInspectorWeek((w) => Math.min(16, w + 1))}
                  className="text-on-surface-variant hover:text-on-surface p-0.5"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clean Stacked Capacity Bar */}
            <div className="space-y-2 pb-3 border-b border-outline-variant/15">
              <div className="flex items-center justify-between text-[12px]">
                <span
                  className={`font-mono-tabular font-medium ${
                    weekTotalHours > weeklyCapacityHours ? "text-primary-container" : "text-tertiary"
                  }`}
                >
                  {String(weekTotalHours).replace(".", ",")}j ·{" "}
                  {weekTotalHours > weeklyCapacityHours ? "Overload" : "Terkendali"}
                </span>
                <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                  {capacityRatioPct}% dari {weeklyCapacityHours.toFixed(1).replace(".", ",")}j
                </span>
              </div>
              <div className="relative h-2.5 w-full bg-surface-container-high rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-primary-container transition-all duration-500 ease-out"
                  style={{ width: `${courseBarPct}%` }}
                />
                <div
                  className="h-full bg-tertiary transition-all duration-500 ease-out"
                  style={{ width: `${orgBarPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>
                  Kuliah{" "}
                  <strong className="font-mono-tabular text-on-surface font-normal">
                    {String(weekCourseHours).replace(".", ",")}j
                  </strong>
                </span>
                <span>
                  Organisasi{" "}
                  <strong className="font-mono-tabular text-on-surface font-normal">
                    {String(activeOrgHours).replace(".", ",")}j
                  </strong>
                </span>
              </div>
            </div>

            {/* Colliding Items List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-on-surface-variant">Tugas Berimpitan</span>
                <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                  {weekTasks.length} Item
                </span>
              </div>

              <div className="divide-y divide-outline-variant/15">
                {weekTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className={`py-2.5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                      selectedTask?.id === task.id
                        ? "bg-primary-container/10"
                        : "hover:bg-surface-container-high/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-on-surface leading-snug">
                        {task.title}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-on-surface-variant mt-0.5">
                        <span className="text-primary">{task.courseCode}</span> ·{" "}
                        {task.weightNote || `${task.weightPercent}%`} ·{" "}
                        {task.estimatedHours.toFixed(1).replace(".", ",")}j
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        shiftTaskWeek(task.id, inspectorWeek + 1);
                        showToast(
                          `"${task.title}" digeser ke Minggu ke-${inspectorWeek + 1}`
                        );
                      }}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-surface-container-high border border-outline-variant/20 text-[11px] text-on-surface hover:border-primary-container/50 transition-colors active:scale-95 whitespace-nowrap"
                    >
                      <CalendarPlus className="w-3 h-3 text-primary-container" />
                      <span>Geser</span>
                    </button>
                  </div>
                ))}
                {weekTasks.length === 0 && (
                  <p className="py-5 text-center text-[12px] text-on-surface-variant">
                    Tidak ada tugas berimpitan di Minggu ke-{inspectorWeek}.
                  </p>
                )}
              </div>
            </div>
            </TiltCard3D>
          </ScrollParallax>

          {/* CENTER: Auto-Breakdown Tugas Besar */}
          <ScrollParallax offsetPx={12} tiltDeg={0.8}>
            <TiltCard3D maxTilt={1.5} className="bento-card p-4 sm:p-5 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-headline text-[15px] font-semibold text-on-surface leading-snug">
                    Pecah Tugas: {selectedTask?.title.replace("Proyek Desain Antarmuka ", "Proyek ")}
                  </h2>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    Total {(totalBreakdownMinutes / 60).toFixed(1).replace(".", ",")} jam ·{" "}
                    {steps.length} sesi fokus
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isBreakingDown}
                  onClick={handleBreakdownWithAI}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-container/15 border border-primary-container/30 text-primary font-mono-tabular text-[11px] shrink-0 hover:bg-primary-container/25 transition-colors whitespace-nowrap"
                >
                  {isBreakingDown ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  <span>{isBreakingDown ? "Memecah..." : "Saran SylaAI"}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectedTask && acceptAllMicroSteps(selectedTask.id)}
                  className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 active:scale-95 whitespace-nowrap"
                >
                  Terima Semua
                </button>
                <button
                  type="button"
                  onClick={() => selectedTask && resetMicroSteps(selectedTask.id)}
                  className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-on-surface text-[12px] font-medium hover:border-outline-variant/50 active:scale-95 whitespace-nowrap"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => showToast("Pengingat Evening Check-In disetel pukul 21:15")}
                  className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-on-surface-variant hover:text-on-surface text-[12px] font-medium active:scale-95 whitespace-nowrap"
                >
                  Ingatkan 21:15
                </button>
              </div>
            </div>

            {steps.length === 0 ? (
              <div className="border-t border-outline-variant/15 pt-6 pb-4 text-center space-y-2.5">
                <p className="text-[12px] text-on-surface-variant">
                  Tugas ini belum dipecah menjadi sesi mikro.
                </p>
                <button
                  type="button"
                  disabled={isBreakingDown}
                  onClick={handleBreakdownWithAI}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Pecah Otomatis</span>
                </button>
              </div>
            ) : (
              <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-[7px] before:top-3 before:bottom-3 before:w-px before:bg-outline-variant/30">
                {steps.map((step, idx) => {
                  const isDone = step.status === "done";
                  const isActive = step.status === "active";
                  const durationLabel =
                    step.durationMinutes >= 60
                      ? `${(step.durationMinutes / 60).toFixed(1).replace(".", ",")}j`
                      : `${step.durationMinutes}m`;

                  return (
                    <div
                      key={step.id}
                      className={`relative rounded-xl p-3 border transition-colors space-y-2 ${
                        isActive
                          ? "bg-surface-container-high/65 border-primary-container/40"
                          : "bg-surface-container-low/70 border-outline-variant/15"
                      }`}
                    >
                      <button
                        type="button"
                        aria-label="Ubah status langkah"
                        onClick={() => toggleStepStatus(step)}
                        className={`absolute -left-[19px] top-3.5 w-3 h-3 rounded-full border-2 border-surface-container transition-colors ${
                          isDone
                            ? "bg-secondary"
                            : isActive
                            ? "bg-primary-container shadow-[0_0_8px_rgba(249,148,110,0.7)]"
                            : "bg-surface-container-highest border-outline-variant"
                        }`}
                      />

                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono-tabular text-[11px] ${
                            isActive ? "text-primary" : "text-on-surface-variant"
                          }`}
                        >
                          Sesi {idx + 1} · {step.dayLabel} · {durationLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleStepStatus(step)}
                          className={`shrink-0 font-mono-tabular text-[11px] font-medium whitespace-nowrap ${
                            isDone
                              ? "text-secondary"
                              : isActive
                              ? "text-primary"
                              : "text-on-surface-variant"
                          }`}
                        >
                          {isDone ? "Selesai" : isActive ? "Aktif" : "Terjadwal"}
                        </button>
                      </div>

                      <p
                        onClick={() => toggleStepStatus(step)}
                        className={`text-[13px] leading-snug cursor-pointer ${
                          isDone
                            ? "text-on-surface-variant line-through"
                            : isActive
                            ? "font-medium text-on-surface"
                            : "text-on-surface"
                        }`}
                      >
                        {step.title}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-outline-variant/15">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => cycleDayLabel(step)}
                            className="px-2 py-0.5 rounded-md bg-surface-container-high border border-outline-variant/20 text-[11px] text-on-surface hover:border-primary-container/50 transition-colors whitespace-nowrap"
                          >
                            Geser Hari
                          </button>

                          <div className="inline-flex items-center bg-surface-container-high border border-outline-variant/20 rounded-md">
                            <button
                              type="button"
                              aria-label="Kurangi durasi"
                              onClick={() =>
                                selectedTask &&
                                updateMicroStep(selectedTask.id, step.id, {
                                  durationMinutes: Math.max(15, step.durationMinutes - 15),
                                })
                              }
                              className="w-5 h-5 flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-1 font-mono-tabular text-[10px] text-on-surface">
                              15m
                            </span>
                            <button
                              type="button"
                              aria-label="Tambah durasi"
                              onClick={() =>
                                selectedTask &&
                                updateMicroStep(selectedTask.id, step.id, {
                                  durationMinutes: Math.min(180, step.durationMinutes + 15),
                                })
                              }
                              className="w-5 h-5 flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 text-on-surface-variant">
                          <button
                            type="button"
                            aria-label="Naikkan urutan"
                            onClick={() => moveStepOrder(idx, -1)}
                            className="p-1 rounded hover:bg-surface-container-high hover:text-on-surface"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Turunkan urutan"
                            onClick={() => moveStepOrder(idx, 1)}
                            className="p-1 rounded hover:bg-surface-container-high hover:text-on-surface"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </TiltCard3D>
          </ScrollParallax>

          {/* RIGHT: Focus Timer, Brankas & Progres Tim */}
          <ScrollParallax offsetPx={-18} tiltDeg={1.1}>
            <div className="space-y-4">
            <TiltCard3D maxTilt={2.2} className="bento-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                  Focus Timer
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTotalSeconds(25 * 60);
                  }}
                  className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-primary hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset 25:00</span>
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      className="text-surface-container-high"
                      cx="50"
                      cy="50"
                      fill="transparent"
                      r="42"
                      stroke="currentColor"
                      strokeWidth="6"
                    />
                    <circle
                      className="text-primary-container transition-all duration-1000 linear"
                      cx="50"
                      cy="50"
                      fill="transparent"
                      r="42"
                      stroke="currentColor"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      strokeWidth="6"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono-tabular text-[16px] font-semibold text-on-surface">
                      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
                    </span>
                  </div>
                </div>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] text-on-surface-variant">Sesi aktif:</p>
                  <p className="text-[13px] font-medium text-on-surface line-clamp-2 leading-snug">
                    {activeStep?.title || selectedTask?.title}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="px-3.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-[12px] font-medium text-on-surface hover:border-outline-variant/50 active:scale-95 whitespace-nowrap"
                >
                  {timerRunning ? "Jeda" : "Mulai"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    const elapsedMins = Math.max(25, Math.round((maxSeconds - totalSeconds) / 60));
                    logFocusSession(elapsedMins);
                    if (selectedTask && activeStep) {
                      updateMicroStep(selectedTask.id, activeStep.id, { status: "done" });
                    }
                    setTotalSeconds(25 * 60);
                  }}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 active:scale-95 text-center whitespace-nowrap"
                >
                  Selesai &amp; Catat Streak
                </button>
              </div>
            </TiltCard3D>

            <TiltCard3D maxTilt={2.2} className="bento-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                  Brankas Modul
                </h2>
                <span className="font-mono-tabular text-[11px] text-secondary">Offline Siap</span>
              </div>

              <div className="divide-y divide-outline-variant/15">
                {vaultItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreviewVault(item)}
                    className="w-full text-left py-2 first:pt-0 last:pb-0 flex items-center gap-2.5 hover:text-primary transition-colors"
                  >
                    {item.type === "pdf" ? (
                      <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-tertiary shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] text-on-surface truncate">{item.fileName}</p>
                      <p className="font-mono-tabular text-secondary text-[10px]">
                        Offline · {item.size}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-[11px] text-on-surface-variant hover:text-on-surface cursor-pointer transition-colors">
                <Plus className="w-3.5 h-3.5" />
                <span>Simpan File Offline</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    addVaultItem({
                      fileName: f.name,
                      type: f.type.startsWith("image/") ? "image" : "pdf",
                      course: selectedTask?.courseCode || "UMUM",
                      size: `${Math.max(100, Math.round(f.size / 1024))} KB`,
                      summary: "Dokumen disimpan ke Brankas Offline lokal untuk akses cepat.",
                    });
                    showToast(`${f.name} disimpan ke Brankas Offline`);
                    e.target.value = "";
                  }}
                />
              </label>
            </TiltCard3D>

            <TiltCard3D maxTilt={2.2} className="bento-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                  Progres Tim: Proyek IMK
                </h2>
                <Users className="w-4 h-4 text-on-surface-variant shrink-0" />
              </div>

              <div className="space-y-2">
                {teamMembers.map((member) => {
                  const barColor =
                    member.color === "secondary"
                      ? "bg-secondary"
                      : member.color === "tertiary"
                      ? "bg-tertiary"
                      : "bg-primary-container";
                  const textColor =
                    member.color === "secondary"
                      ? "text-secondary"
                      : member.color === "tertiary"
                      ? "text-tertiary"
                      : "text-primary";

                  return (
                    <div key={member.id} className="space-y-1">
                      <div className="flex justify-between text-[11px] gap-2">
                        <span className="text-on-surface truncate">
                          {member.name}{" "}
                          <span className="text-on-surface-variant">· {member.role}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateTeamMemberPercent(
                              member.id,
                              member.percent >= 100 ? 50 : Math.min(100, member.percent + 25)
                            )
                          }
                          className={`font-mono-tabular ${textColor} hover:underline shrink-0`}
                        >
                          {member.percent}%
                        </button>
                      </div>
                      <div className="h-1.5 w-full bg-surface-container-high rounded-full overflow-hidden">
                        <div
                          className={`h-full ${barColor} rounded-full transition-all duration-300`}
                          style={{ width: `${member.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleCopyTeamWA}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/25 text-[12px] font-medium text-on-surface transition-colors active:scale-95 whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5 text-secondary" />
                <span>Salin Update ke Grup WA</span>
              </button>
            </TiltCard3D>
            </div>
          </ScrollParallax>
        </section>
      )}

      {/* Vault Preview Modal */}
      {previewVault && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface-container border border-outline-variant/30 p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono-tabular text-[11px] text-secondary">
                  Brankas Offline · {previewVault.course}
                </span>
                <h3 className="font-headline text-[16px] font-semibold text-on-surface mt-0.5 break-all">
                  {previewVault.fileName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewVault(null)}
                className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[13px] text-on-surface-variant leading-relaxed bg-surface-container-low border border-outline-variant/20 rounded-xl p-3.5">
              {previewVault.summary}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewVault(null)}
                className="px-4 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
