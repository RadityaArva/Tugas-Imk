export type NavTab = "radar" | "kanban" | "kalender" | "input" | "laporan";

export type TaskStatus = "Belum" | "Dikerjakan" | "Selesai";

export type ExtractedCategory =
  | "Tugas"
  | "Laporan Praktikum"
  | "Kuis"
  | "Proyek"
  | "UTS"
  | "UAS";

export interface ExtractedItem {
  id: string;
  courseCode: string;
  courseName: string;
  title: string;
  category: ExtractedCategory;
  deadlineText: string;
  suggestedDateText: string;
  isAmbiguous: boolean;
  estimatedHours: number;
  weightPercent: number;
  weightNote?: string;
}

export interface MicroStep {
  id: string;
  title: string;
  dayLabel: string;
  durationMinutes: number;
  status: "done" | "active" | "upcoming";
}

export interface AcademicTask {
  id: string;
  courseCode: string;
  courseName: string;
  title: string;
  category: ExtractedCategory;
  deadlineLabel: string;
  weekNumber: number;
  estimatedHours: number;
  weightPercent: number;
  weightNote?: string;
  status: TaskStatus;
  priority: "Tinggi" | "Sedang" | "Normal";
  microSteps?: MicroStep[];
}

export type CalendarEventCategory = "kuliah" | "cicilan" | "organisasi" | "deadline" | "gcal";

export interface CalendarEvent {
  id: string;
  title: string;
  courseCode?: string;
  category: CalendarEventCategory;
  dayIndex: number; // 0 = Senin .. 6 = Minggu
  startHour: number; // e.g. 8 = 08:00, 19.5 = 19:30
  durationHours: number;
  location?: string;
  timeLabel: string;
  weekOffset: number; // 0 = 7-13 Des 2026
}

export interface OrganizationBlock {
  id: string;
  name: string;
  schedule: string;
  hoursPerWeek: number;
  enabled: boolean;
  icon: "users" | "calendar-clock";
}

export interface CourseSummary {
  id: string;
  code: string;
  name: string;
  category: "teori" | "praktikum" | "organisasi";
  totalHours: number;
  summaryText: string;
  progressPercent: number;
  statusText: string;
}

export interface VaultItem {
  id: string;
  fileName: string;
  type: "pdf" | "image";
  course: string;
  size: string;
  summary: string;
}

export interface TeamMemberProgress {
  id: string;
  name: string;
  percent: number;
  color: "primary" | "secondary" | "tertiary";
  role: string;
}

export interface AgentActionChange {
  actionType: "reschedule" | "add" | "split";
  label: string;
  targetSchedule: string;
  taskTitle: string;
  courseCode: string;
  hours: number;
  dayIndex: number;
  startHour: number;
}

export type AiModelId =
  | "free-builtin"
  | "gemini-4-hydrogen"
  | "gemini-4-hydrogen-deep"
  | "gemini-3.1-flash-lite"
  | "claude-sonnet-4"
  | "claude-3-5-haiku"
  | "gpt-4o"
  | "gpt-4o-mini"
  | "custom";

export interface AgentMessage {
  id: string;
  sender: "user" | "syla" | "checkin";
  text?: string;
  timestamp?: string;
  modelLabel?: string;
  actionCard?: {
    title: string;
    courseBadge: string;
    changes: AgentActionChange[];
    impactSummary: string;
    applied?: boolean;
    rejected?: boolean;
  };
  checkInResolved?: "scheduled" | "dismissed";
}
