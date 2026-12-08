import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AcademicTask,
  AgentActionChange,
  AgentMessage,
  AiModelId,
  CalendarEvent,
  CourseSummary,
  ExtractedItem,
  MicroStep,
  NavTab,
  OrganizationBlock,
  TaskStatus,
  TeamMemberProgress,
  VaultItem,
} from "../types/syla";
import {
  INITIAL_AGENT_MESSAGES,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_COURSES,
  INITIAL_EXTRACTED_ITEMS,
  INITIAL_ORG_BLOCKS,
  INITIAL_TASKS,
  INITIAL_TEAM_MEMBERS,
  INITIAL_VAULT_ITEMS,
  INITIAL_WEEK_LOADS,
} from "../data/initialData";

interface SylaState {
  activeTab: NavTab;
  taskSubView: "daily" | "kanban";
  drawerOpen: boolean;
  searchQuery: string;
  dailyCapacityHours: number;
  orgBlocks: OrganizationBlock[];
  extractedItems: ExtractedItem[];
  tasks: AcademicTask[];
  calendarEvents: CalendarEvent[];
  courses: CourseSummary[];
  vaultItems: VaultItem[];
  teamMembers: TeamMemberProgress[];
  agentMessages: AgentMessage[];
  streakDays: number;
  restFreezesRemaining: number;
  todayFocusHours: number;
  weekLoads: number[];
  parsedFiles: { name: string; type: "pdf" | "image"; status: string }[];
  syncedClassCodes: string[];
  gcalSynced: boolean;
  selectedAiModel: AiModelId;
  customAiModelName: string;
}

const STORAGE_KEY = "sylaradar_state_v1";

const DEFAULT_STATE: SylaState = {
  activeTab: "radar",
  taskSubView: "daily",
  drawerOpen: false,
  searchQuery: "",
  dailyCapacityHours: 3.0,
  orgBlocks: INITIAL_ORG_BLOCKS,
  extractedItems: INITIAL_EXTRACTED_ITEMS,
  tasks: INITIAL_TASKS,
  calendarEvents: INITIAL_CALENDAR_EVENTS,
  courses: INITIAL_COURSES,
  vaultItems: INITIAL_VAULT_ITEMS,
  teamMembers: INITIAL_TEAM_MEMBERS,
  agentMessages: INITIAL_AGENT_MESSAGES,
  streakDays: 14,
  restFreezesRemaining: 2,
  todayFocusHours: 2.5,
  weekLoads: INITIAL_WEEK_LOADS,
  parsedFiles: [
    { name: "RPS_IMK_IF304.pdf", type: "pdf", status: "Selesai" },
    { name: "Jadwal_Praktikum_OS.jpg", type: "image", status: "Selesai" },
  ],
  syncedClassCodes: ["UISI-IF3A-2026"],
  gcalSynced: true,
  selectedAiModel: "free-builtin",
  customAiModelName: "",
};

interface SylaContextValue extends SylaState {
  weeklyCapacityHours: number;
  activeOrgHours: number;
  week6CourseHours: number;
  week6TotalHours: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  setActiveTab: (tab: NavTab) => void;
  setTaskSubView: (view: "daily" | "kanban") => void;
  setDrawerOpen: (open: boolean) => void;
  setSearchQuery: (q: string) => void;
  setDailyCapacityHours: (hours: number) => void;
  toggleOrgBlock: (id: string) => void;
  addOrgBlock: (name: string, schedule: string, hours: number) => void;
  resolveExtractedDate: (id: string, resolvedText?: string) => void;
  stepExtractedHours: (id: string, delta: number) => void;
  deleteExtractedItem: (id: string) => void;
  updateExtractedItem: (id: string, patch: Partial<ExtractedItem>) => void;
  addExtractedItems: (items: Omit<ExtractedItem, "id">[], fileName?: string, fileType?: "pdf" | "image") => void;
  commitExtractedToRadar: () => number;
  syncClassCode: (code: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  shiftTaskWeek: (id: string, targetWeek: number) => void;
  updateMicroStep: (taskId: string, stepId: string, patch: Partial<MicroStep>) => void;
  setTaskMicroSteps: (taskId: string, steps: MicroStep[]) => void;
  acceptAllMicroSteps: (taskId: string) => void;
  resetMicroSteps: (taskId: string) => void;
  addCalendarEvent: (ev: Omit<CalendarEvent, "id">) => void;
  moveCalendarEventDay: (id: string, deltaDays: number) => void;
  logFocusSession: (minutes: number) => void;
  useRestFreeze: () => void;
  addVaultItem: (item: Omit<VaultItem, "id">) => void;
  updateTeamMemberPercent: (id: string, percent: number) => void;
  addAgentMessage: (msg: AgentMessage) => void;
  applyAgentActionCard: (msgId: string, changes: AgentActionChange[]) => void;
  rejectAgentActionCard: (msgId: string) => void;
  resolveCheckIn: (msgId: string, decision: "scheduled" | "dismissed") => void;
  setSelectedAiModel: (model: AiModelId) => void;
  setCustomAiModelName: (name: string) => void;
  resetAllData: () => void;
}

const SylaContext = createContext<SylaContextValue | null>(null);

export function SylaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SylaState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STATE;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const weeklyCapacityHours = useMemo(
    () => Number((state.dailyCapacityHours * 7).toFixed(1)),
    [state.dailyCapacityHours]
  );

  const activeOrgHours = useMemo(
    () =>
      Number(
        state.orgBlocks
          .filter((b) => b.enabled)
          .reduce((acc, b) => acc + b.hoursPerWeek, 0)
          .toFixed(1)
      ),
    [state.orgBlocks]
  );

  const week6CourseHours = useMemo(() => {
    const sum = state.tasks
      .filter((t) => t.weekNumber === 6 && t.status !== "Selesai")
      .reduce((acc, t) => acc + t.estimatedHours, 0);
    return Number(sum.toFixed(1));
  }, [state.tasks]);

  const week6TotalHours = useMemo(
    () => Number((week6CourseHours + activeOrgHours).toFixed(1)),
    [week6CourseHours, activeOrgHours]
  );

  const setActiveTab = (activeTab: NavTab) => setState((s) => ({ ...s, activeTab }));
  const setTaskSubView = (taskSubView: "daily" | "kanban") =>
    setState((s) => ({ ...s, taskSubView }));
  const setDrawerOpen = (drawerOpen: boolean) => setState((s) => ({ ...s, drawerOpen }));
  const setSearchQuery = (searchQuery: string) => setState((s) => ({ ...s, searchQuery }));
  const setSelectedAiModel = (selectedAiModel: AiModelId) =>
    setState((s) => ({ ...s, selectedAiModel }));
  const setCustomAiModelName = (customAiModelName: string) =>
    setState((s) => ({ ...s, customAiModelName }));

  const setDailyCapacityHours = (dailyCapacityHours: number) =>
    setState((s) => ({ ...s, dailyCapacityHours }));

  const toggleOrgBlock = (id: string) =>
    setState((s) => ({
      ...s,
      orgBlocks: s.orgBlocks.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)),
    }));

  const addOrgBlock = (name: string, schedule: string, hoursPerWeek: number) =>
    setState((s) => ({
      ...s,
      orgBlocks: [
        ...s.orgBlocks,
        {
          id: `org-${Date.now()}`,
          name,
          schedule,
          hoursPerWeek,
          enabled: true,
          icon: "calendar-clock",
        },
      ],
    }));

  const resolveExtractedDate = (id: string, resolvedText?: string) =>
    setState((s) => ({
      ...s,
      extractedItems: s.extractedItems.map((item) =>
        item.id === id
          ? {
              ...item,
              isAmbiguous: false,
              deadlineText: resolvedText || item.suggestedDateText,
            }
          : item
      ),
    }));

  const stepExtractedHours = (id: string, delta: number) =>
    setState((s) => ({
      ...s,
      extractedItems: s.extractedItems.map((item) =>
        item.id === id
          ? { ...item, estimatedHours: Math.max(0.5, Number((item.estimatedHours + delta).toFixed(1))) }
          : item
      ),
    }));

  const deleteExtractedItem = (id: string) =>
    setState((s) => ({
      ...s,
      extractedItems: s.extractedItems.filter((item) => item.id !== id),
    }));

  const updateExtractedItem = (id: string, patch: Partial<ExtractedItem>) =>
    setState((s) => ({
      ...s,
      extractedItems: s.extractedItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));

  const addExtractedItems = (
    items: Omit<ExtractedItem, "id">[],
    fileName?: string,
    fileType: "pdf" | "image" = "pdf"
  ) =>
    setState((s) => ({
      ...s,
      extractedItems: [
        ...items.map((it, i) => ({ ...it, id: `ext-${Date.now()}-${i}` })),
        ...s.extractedItems,
      ],
      parsedFiles: fileName
        ? [{ name: fileName, type: fileType, status: "Selesai" }, ...s.parsedFiles].slice(0, 6)
        : s.parsedFiles,
    }));

  const commitExtractedToRadar = (): number => {
    const readyItems = state.extractedItems.filter((it) => !it.isAmbiguous);
    if (readyItems.length === 0) return 0;

    const existingTitles = new Set(state.tasks.map((t) => t.title.toLowerCase()));
    const newTasks: AcademicTask[] = readyItems
      .filter((it) => !existingTitles.has(it.title.toLowerCase()))
      .map((it) => ({
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        courseCode: it.courseCode,
        courseName: it.courseName,
        title: it.title,
        category: it.category,
        deadlineLabel: it.deadlineText,
        weekNumber: 6,
        estimatedHours: it.estimatedHours,
        weightPercent: it.weightPercent,
        weightNote: it.weightNote,
        status: "Belum" as TaskStatus,
        priority: it.weightPercent >= 20 ? "Tinggi" : "Sedang",
      }));

    setState((s) => {
      const nextLoads = [...s.weekLoads];
      const addedHours = newTasks.reduce((a, b) => a + b.estimatedHours, 0);
      nextLoads[5] = Number((nextLoads[5] + addedHours).toFixed(1));
      return {
        ...s,
        tasks: [...newTasks, ...s.tasks],
        weekLoads: nextLoads,
      };
    });
    return newTasks.length || readyItems.length;
  };

  const syncClassCode = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setState((s) => ({
      ...s,
      syncedClassCodes: s.syncedClassCodes.includes(trimmed)
        ? s.syncedClassCodes
        : [...s.syncedClassCodes, trimmed],
      extractedItems: [
        {
          id: `ext-sync-${Date.now()}`,
          courseCode: "IF305",
          courseName: "Basis Data",
          title: `Sinkron PJ (${trimmed}): Tugas Indexing B-Tree`,
          category: "Tugas",
          deadlineText: "Min, 13 Des 2026 • 23:59",
          suggestedDateText: "Min, 13 Des 2026 • 23:59",
          isAmbiguous: false,
          estimatedHours: 2.0,
          weightPercent: 10,
        },
        ...s.extractedItems,
      ],
    }));
    showToast(`Kode kelas ${trimmed} berhasil disinkronkan`);
  };

  const updateTaskStatus = (id: string, status: TaskStatus) =>
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    }));

  const shiftTaskWeek = (id: string, targetWeek: number) =>
    setState((s) => {
      const target = s.tasks.find((t) => t.id === id);
      if (!target) return s;
      const oldWeekIdx = Math.max(0, Math.min(15, target.weekNumber - 1));
      const newWeekIdx = Math.max(0, Math.min(15, targetWeek - 1));
      const nextLoads = [...s.weekLoads];
      nextLoads[oldWeekIdx] = Math.max(0, Number((nextLoads[oldWeekIdx] - target.estimatedHours).toFixed(1)));
      nextLoads[newWeekIdx] = Number((nextLoads[newWeekIdx] + target.estimatedHours).toFixed(1));
      return {
        ...s,
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, weekNumber: targetWeek } : t)),
        weekLoads: nextLoads,
      };
    });

  const updateMicroStep = (taskId: string, stepId: string, patch: Partial<MicroStep>) =>
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId && t.microSteps
          ? {
              ...t,
              microSteps: t.microSteps.map((st) => (st.id === stepId ? { ...st, ...patch } : st)),
            }
          : t
      ),
    }));

  const setTaskMicroSteps = (taskId: string, steps: MicroStep[]) =>
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, microSteps: steps } : t)),
    }));

  const acceptAllMicroSteps = (taskId: string) => {
    setState((s) => {
      const task = s.tasks.find((t) => t.id === taskId);
      if (!task?.microSteps) return s;
      const newEvents: CalendarEvent[] = task.microSteps
        .filter((st) => st.status !== "done")
        .slice(0, 2)
        .map((st, idx) => ({
          id: `ev-micro-${st.id}`,
          title: `Cicilan: ${st.title}`,
          courseCode: task.courseCode,
          category: "cicilan",
          dayIndex: idx === 0 ? 1 : 3,
          startHour: 19 + idx * 0.5,
          durationHours: Number((st.durationMinutes / 60).toFixed(2)),
          timeLabel: idx === 0 ? "19:00–20:00" : "19:30–20:30",
          weekOffset: 0,
        }));
      const existingIds = new Set(s.calendarEvents.map((e) => e.id));
      return {
        ...s,
        calendarEvents: [
          ...s.calendarEvents,
          ...newEvents.filter((e) => !existingIds.has(e.id)),
        ],
      };
    });
    showToast("Semua sesi micro-step dijadwalkan ke kalender");
  };

  const resetMicroSteps = (taskId: string) => {
    const initial = INITIAL_TASKS.find((t) => t.id === taskId)?.microSteps;
    if (!initial) return;
    setTaskMicroSteps(taskId, initial);
    showToast("Urutan micro-step dikembalikan ke awal");
  };

  const addCalendarEvent = (ev: Omit<CalendarEvent, "id">) =>
    setState((s) => ({
      ...s,
      calendarEvents: [...s.calendarEvents, { ...ev, id: `ev-${Date.now()}` }],
    }));

  const moveCalendarEventDay = (id: string, deltaDays: number) =>
    setState((s) => ({
      ...s,
      calendarEvents: s.calendarEvents.map((ev) => {
        if (ev.id !== id) return ev;
        const nextDay = Math.max(0, Math.min(6, ev.dayIndex + deltaDays));
        return { ...ev, dayIndex: nextDay };
      }),
    }));

  const logFocusSession = (minutes: number) => {
    setState((s) => ({
      ...s,
      todayFocusHours: Number((s.todayFocusHours + minutes / 60).toFixed(2)),
      streakDays: s.streakDays + (minutes >= 20 ? 1 : 0),
    }));
    showToast(`+${minutes} menit sesi fokus dicatat ke Streak!`);
  };

  const useRestFreeze = () => {
    setState((s) => {
      if (s.restFreezesRemaining <= 0) return s;
      return { ...s, restFreezesRemaining: s.restFreezesRemaining - 1 };
    });
    showToast("Jatah Libur diaktifkan — streak tetap terjaga hari ini");
  };

  const addVaultItem = (item: Omit<VaultItem, "id">) =>
    setState((s) => ({
      ...s,
      vaultItems: [{ ...item, id: `v-${Date.now()}` }, ...s.vaultItems],
    }));

  const updateTeamMemberPercent = (id: string, percent: number) =>
    setState((s) => ({
      ...s,
      teamMembers: s.teamMembers.map((m) => (m.id === id ? { ...m, percent } : m)),
    }));

  const addAgentMessage = (msg: AgentMessage) =>
    setState((s) => ({ ...s, agentMessages: [...s.agentMessages, msg] }));

  const applyAgentActionCard = (msgId: string, changes: AgentActionChange[]) => {
    setState((s) => {
      const nextTasks = [...s.tasks];
      const nextEvents = [...s.calendarEvents];
      changes.forEach((ch, idx) => {
        if (ch.actionType === "add") {
          nextTasks.unshift({
            id: `task-ai-${Date.now()}-${idx}`,
            courseCode: ch.courseCode,
            courseName: ch.courseCode,
            title: ch.taskTitle,
            category: "Tugas",
            deadlineLabel: ch.targetSchedule,
            weekNumber: 6,
            estimatedHours: ch.hours || 2.0,
            weightPercent: 10,
            status: "Belum",
            priority: "Tinggi",
          });
          nextEvents.push({
            id: `ev-ai-${Date.now()}-${idx}`,
            title: ch.taskTitle,
            courseCode: ch.courseCode,
            category: "cicilan",
            dayIndex: Math.max(0, Math.min(6, ch.dayIndex ?? 4)),
            startHour: Math.max(7, Math.min(21, ch.startHour ?? 17)),
            durationHours: Math.min(3, Math.max(1, ch.hours || 1.5)),
            timeLabel: ch.targetSchedule,
            weekOffset: 0,
          });
        } else if (ch.actionType === "reschedule") {
          const foundIdx = nextTasks.findIndex((t) =>
            t.title.toLowerCase().includes(ch.taskTitle.toLowerCase().slice(0, 8))
          );
          if (foundIdx >= 0) {
            nextTasks[foundIdx] = {
              ...nextTasks[foundIdx],
              deadlineLabel: ch.targetSchedule,
              weekNumber: 7,
            };
          }
        }
      });
      return {
        ...s,
        tasks: nextTasks,
        calendarEvents: nextEvents,
        agentMessages: s.agentMessages.map((m) =>
          m.id === msgId && m.actionCard
            ? { ...m, actionCard: { ...m.actionCard, applied: true, rejected: false } }
            : m
        ),
      };
    });
    showToast("Perubahan jadwal diterapkan ke Radar & Google Calendar");
  };

  const rejectAgentActionCard = (msgId: string) => {
    setState((s) => ({
      ...s,
      agentMessages: s.agentMessages.map((m) =>
        m.id === msgId && m.actionCard
          ? { ...m, actionCard: { ...m.actionCard, rejected: true } }
          : m
      ),
    }));
  };

  const resolveCheckIn = (msgId: string, decision: "scheduled" | "dismissed") => {
    setState((s) => {
      const nextEvents = [...s.calendarEvents];
      if (decision === "scheduled") {
        nextEvents.push({
          id: `ev-checkin-${Date.now()}`,
          title: "Lanjutan Sub-Tugas (Check-In)",
          courseCode: "IF304",
          category: "cicilan",
          dayIndex: 3, // Kamis
          startHour: 19,
          durationHours: 1,
          timeLabel: "19:00–19:30",
          weekOffset: 0,
        });
      }
      return {
        ...s,
        calendarEvents: nextEvents,
        agentMessages: s.agentMessages.map((m) =>
          m.id === msgId ? { ...m, checkInResolved: decision } : m
        ),
      };
    });
    if (decision === "scheduled") {
      showToast("Sub-tugas dijadwalkan ke besok jam 19:00");
    }
  };

  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    showToast("Data demo dikembalikan ke awal");
  };

  return (
    <SylaContext.Provider
      value={{
        ...state,
        weeklyCapacityHours,
        activeOrgHours,
        week6CourseHours,
        week6TotalHours,
        toastMessage,
        showToast,
        setActiveTab,
        setTaskSubView,
        setDrawerOpen,
        setSearchQuery,
        setDailyCapacityHours,
        toggleOrgBlock,
        addOrgBlock,
        resolveExtractedDate,
        stepExtractedHours,
        deleteExtractedItem,
        updateExtractedItem,
        addExtractedItems,
        commitExtractedToRadar,
        syncClassCode,
        updateTaskStatus,
        shiftTaskWeek,
        updateMicroStep,
        setTaskMicroSteps,
        acceptAllMicroSteps,
        resetMicroSteps,
        addCalendarEvent,
        moveCalendarEventDay,
        logFocusSession,
        useRestFreeze,
        addVaultItem,
        updateTeamMemberPercent,
        addAgentMessage,
        applyAgentActionCard,
        rejectAgentActionCard,
        resolveCheckIn,
        setSelectedAiModel,
        setCustomAiModelName,
        resetAllData,
      }}
    >
      {children}
    </SylaContext.Provider>
  );
}

export function useSyla() {
  const ctx = useContext(SylaContext);
  if (!ctx) throw new Error("useSyla must be used inside SylaProvider");
  return ctx;
}
