import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { CalendarEvent } from "../types/syla";
import { ParallaxDepth, ScrollParallax, TiltCard3D } from "./MotionPrimitives";

const DAYS = [
  { name: "Senin", dateNum: "07" },
  { name: "Selasa", dateNum: "08" },
  { name: "Rabu", dateNum: "09", isToday: true },
  { name: "Kamis", dateNum: "10" },
  { name: "Jumat", dateNum: "11" },
  { name: "Sabtu", dateNum: "12" },
  { name: "Minggu", dateNum: "13" },
];

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 - 21:00
const HOUR_HEIGHT = 34; // Compact 34px/hour -> 510px total fits desktop viewport cleanly

const FREE_SLOTS = [
  {
    id: "slot-1",
    label: "Selasa 19:00–21:00",
    meta: "Fokus tinggi · 2,0j",
    dayIndex: 1,
    startHour: 19,
    durationHours: 2.0,
    timeLabel: "19:00–21:00",
  },
  {
    id: "slot-2",
    label: "Rabu 19:30–21:00",
    meta: "Bebas bentrok · 1,5j",
    dayIndex: 2,
    startHour: 19.5,
    durationHours: 1.5,
    timeLabel: "19:30–21:00",
  },
  {
    id: "slot-3",
    label: "Sabtu 13:00–16:00",
    meta: "Deep work · 3,0j",
    dayIndex: 5,
    startHour: 13,
    durationHours: 3.0,
    timeLabel: "13:00–16:00",
  },
];

export function CalendarSyncView() {
  const {
    calendarEvents,
    addCalendarEvent,
    moveCalendarEventDay,
    gcalSynced,
    searchQuery,
    setSearchQuery,
    showToast,
  } = useSyla();

  const [calView, setCalView] = useState<"mingguan" | "bulanan" | "agenda">("mingguan");
  const [layerFilter, setLayerFilter] = useState<"all" | "kuliah" | "organisasi">("all");
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedEventId, setSelectedEventId] = useState("ev-4");
  const [syncPulse, setSyncPulse] = useState(false);

  const selectedEvent =
    calendarEvents.find((e) => e.id === selectedEventId) ||
    calendarEvents.find((e) => e.category === "cicilan") ||
    calendarEvents[0];

  const weekRanges = [
    "30 Nov – 6 Des 2026",
    "7 – 13 Des 2026",
    "14 – 20 Des 2026",
  ];
  const currentRangeLabel = weekRanges[Math.min(2, Math.max(0, weekOffset + 1))];

  const freeHours = Math.max(
    4.5,
    Number(
      (
        11.5 -
        calendarEvents.filter((e) => e.category === "cicilan" && e.id !== "ev-4").length * 1.5
      ).toFixed(1)
    )
  );

  const q = searchQuery.trim().toLowerCase();

  const matchesFilter = (ev: CalendarEvent) => {
    const matchesSearch =
      !q ||
      ev.title.toLowerCase().includes(q) ||
      (ev.courseCode && ev.courseCode.toLowerCase().includes(q)) ||
      (ev.location && ev.location.toLowerCase().includes(q));
    if (!matchesSearch) return false;

    if (layerFilter === "all") return true;
    if (layerFilter === "kuliah") {
      return ev.category === "kuliah" || ev.category === "cicilan" || ev.category === "deadline";
    }
    return ev.category === "organisasi" || ev.category === "gcal";
  };

  const positionedEvents = useMemo(() => {
    return calendarEvents.map((ev) => {
      const overlapping = calendarEvents.filter((other) => {
        if (other.dayIndex !== ev.dayIndex) return false;
        const aEnd = ev.startHour + ev.durationHours;
        const bEnd = other.startHour + other.durationHours;
        return ev.startHour < bEnd && other.startHour < aEnd;
      });
      const colCount = overlapping.length;
      const colIdx = Math.max(0, overlapping.findIndex((o) => o.id === ev.id));
      return { ev, colCount, colIdx };
    });
  }, [calendarEvents]);

  const handleExportICS = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SylaRadar//Academic Calendar Sync//ID",
      ...calendarEvents.flatMap((ev) => {
        const day = 7 + ev.dayIndex;
        const startH = Math.floor(ev.startHour);
        const startM = Math.round((ev.startHour - startH) * 60);
        const endTotal = ev.startHour + ev.durationHours;
        const endH = Math.floor(endTotal);
        const endM = Math.round((endTotal - endH) * 60);
        const dtStart = `202612${String(day).padStart(2, "0")}T${String(startH).padStart(
          2,
          "0"
        )}${String(startM).padStart(2, "0")}00`;
        const dtEnd = `202612${String(day).padStart(2, "0")}T${String(endH).padStart(
          2,
          "0"
        )}${String(endM).padStart(2, "0")}00`;
        return [
          "BEGIN:VEVENT",
          `UID:${ev.id}@sylaradar.app`,
          `DTSTART:${dtStart}`,
          `DTEND:${dtEnd}`,
          `SUMMARY:${ev.title}`,
          ev.location ? `LOCATION:${ev.location}` : "",
          "END:VEVENT",
        ].filter(Boolean);
      }),
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sylaradar-minggu6.ics";
    a.click();
    URL.revokeObjectURL(url);
    showToast("File sylaradar-minggu6.ics berhasil diunduh");
  };

  const handleSyncNow = () => {
    setSyncPulse(true);
    setTimeout(() => setSyncPulse(false), 700);
    showToast("Tersinkron ke Google Calendar");
  };

  const handleAddFreeSlot = (slot: (typeof FREE_SLOTS)[number]) => {
    const exists = calendarEvents.some(
      (e) =>
        e.category === "cicilan" &&
        e.dayIndex === slot.dayIndex &&
        Math.abs(e.startHour - slot.startHour) < 0.25
    );
    if (exists) {
      showToast(`Slot ${slot.label} sudah terisi cicilan tugas`);
      return;
    }
    addCalendarEvent({
      title: `Cicilan Tugas (${slot.durationHours}j)`,
      courseCode: "IF305",
      category: "cicilan",
      dayIndex: slot.dayIndex,
      startHour: slot.startHour,
      durationHours: slot.durationHours,
      timeLabel: slot.timeLabel,
      weekOffset: 0,
    });
    showToast(`Blok cicilan ditambahkan ke ${slot.label}`);
  };

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-4">
      {/* Compact Header & Inline Stats */}
      <ParallaxDepth speed={0.14}>
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 animate-stagger">
          <div>
            <p className="font-mono-tabular text-[11px] text-on-surface-variant">
              Two-Way Sync · Semester Ganjil 2026
            </p>
            <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-on-surface tracking-tight mt-0.5">
              Academic Calendar Sync
            </h1>
          </div>

          <div className="bento-card px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-6 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant/20">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${gcalSynced ? "bg-secondary" : "bg-outline"}`}
              />
              <span className="text-[12px] text-secondary font-medium whitespace-nowrap">
                {gcalSynced ? "GCal Terhubung" : "Dijeda"}
              </span>
            </div>
            <div className="sm:pl-5 flex items-baseline gap-2">
              <span className="text-[11px] text-on-surface-variant whitespace-nowrap">Slot Kosong</span>
              <span className="font-mono-tabular text-[15px] font-semibold text-on-surface whitespace-nowrap">
                {String(freeHours).replace(".", ",")}j
              </span>
            </div>
            <div className="sm:pl-5 flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-tertiary shrink-0" />
              <span className="font-mono-tabular text-[12px] text-tertiary whitespace-nowrap">
                0 Bentrok
              </span>
            </div>
          </div>
        </section>
      </ParallaxDepth>

      {/* Active Search Bar Filter Notice */}
      {q && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-primary-container/10 border border-primary-container/25 text-[12px]">
          <span className="text-on-surface">
            Filter kalender aktif untuk{" "}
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

      {/* Compact Control Toolbar */}
      <section className="bento-card px-3.5 py-2.5 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2.5 animate-stagger animate-delay-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/20">
            {(
              [
                { id: "mingguan", label: "Mingguan" },
                { id: "bulanan", label: "Bulanan" },
                { id: "agenda", label: "Agenda" },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setCalView(v.id)}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                  calView === v.id
                    ? "bg-surface-container-highest text-on-surface"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-surface-container-low border border-outline-variant/20 rounded-lg px-2 py-1">
            <button
              type="button"
              aria-label="Minggu Sebelumnya"
              onClick={() => setWeekOffset((w) => Math.max(-1, w - 1))}
              className="text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-tabular text-[11px] text-on-surface px-1 whitespace-nowrap">
              {currentRangeLabel}
            </span>
            <button
              type="button"
              aria-label="Minggu Berikutnya"
              onClick={() => setWeekOffset((w) => Math.min(1, w + 1))}
              className="text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/20">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "kuliah", label: "Kuliah" },
              { id: "organisasi", label: "Organisasi" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLayerFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                layerFilter === f.id
                  ? "bg-surface-container-highest text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto shrink-0">
          <button
            type="button"
            onClick={handleExportICS}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/20 text-[12px] font-medium text-on-surface hover:border-outline-variant/50 active:scale-95 transition-all whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-on-surface-variant" />
            <span>Ekspor .ICS</span>
          </button>
          <button
            type="button"
            onClick={handleSyncNow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:brightness-105 active:scale-95 transition-all whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncPulse ? "animate-spin" : ""}`} />
            <span>Sinkronkan</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Asymmetric Grid */}
      <main className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-4 items-start animate-stagger animate-delay-2">
        <ScrollParallax offsetPx={-12} tiltDeg={0.8}>
          <section className="bento-card p-4 sm:p-5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                {calView === "mingguan"
                  ? "Time-Blocking Mingguan"
                  : calView === "bulanan"
                  ? "Ikhtisar Desember 2026"
                  : "Agenda Terurut Minggu Ini"}
              </h2>
              <p className="text-[11px] text-on-surface-variant">
                Grid 30-menit adaptif dengan proteksi bentrok
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-surface-container-highest border border-outline-variant/50" />
                Kuliah
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-primary-container/60" />
                Cicilan
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-secondary/50" />
                Organisasi
              </span>
            </div>
          </div>

          {calView === "mingguan" && (
            <div className="overflow-x-auto no-scrollbar">
              <div className="min-w-[680px]">
                {/* Day Headers */}
                <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] border-b border-outline-variant/20 pb-2 mb-1.5">
                  <div className="font-mono-tabular text-[11px] text-on-surface-variant/60 flex items-end">
                    WIB
                  </div>
                  {DAYS.map((d) => (
                    <div key={d.name} className="text-center">
                      <span
                        className={`text-[11px] block ${
                          d.isToday ? "text-primary font-medium" : "text-on-surface-variant"
                        }`}
                      >
                        {d.name.slice(0, 3)}
                      </span>
                      {d.isToday ? (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-primary-container text-on-primary-fixed font-mono-tabular text-[11px] font-semibold mt-0.5">
                          {d.dateNum}
                        </span>
                      ) : (
                        <span className="font-mono-tabular text-[11px] text-on-surface mt-0.5 inline-block">
                          {d.dateNum}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Time Grid Body (15 hours * 34px = 510px) */}
                <div
                  className="relative grid grid-cols-[52px_repeat(7,minmax(0,1fr))]"
                  style={{ height: `${HOURS.length * HOUR_HEIGHT}px` }}
                >
                  <div className="relative border-r border-outline-variant/15 font-mono-tabular text-[10px] text-on-surface-variant/70">
                    {HOURS.map((h, i) => (
                      <div
                        key={h}
                        style={{ height: `${HOUR_HEIGHT}px` }}
                        className={`pr-2 text-right ${i > 0 ? "-translate-y-1.5" : ""}`}
                      >
                        {String(h).padStart(2, "0")}:00
                      </div>
                    ))}
                  </div>

                  <div className="col-span-7 relative grid grid-cols-7">
                    <div className="absolute inset-0 pointer-events-none flex flex-col">
                      {HOURS.map((h) => (
                        <div
                          key={h}
                          style={{ height: `${HOUR_HEIGHT}px` }}
                          className="border-b border-outline-variant/10"
                        />
                      ))}
                    </div>

                    {DAYS.map((d, idx) => (
                      <div
                        key={d.name}
                        className={`h-full ${idx < 6 ? "border-r border-outline-variant/10" : ""} ${
                          d.isToday ? "bg-surface-container-low/30" : ""
                        }`}
                      />
                    ))}

                    {/* Current-Time Indicator (14:20) */}
                    <div
                      className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                      style={{ top: `${(14.33 - 7) * HOUR_HEIGHT}px` }}
                    >
                      <div className="w-2 h-2 rounded-full bg-primary-container -ml-1 current-time-glow" />
                      <div className="w-full h-[1.5px] bg-primary-container current-time-glow" />
                    </div>

                    {/* Events */}
                    {positionedEvents.map(({ ev, colCount, colIdx }) => {
                      const visible = matchesFilter(ev);
                      const topPx = Math.max(2, (ev.startHour - 7) * HOUR_HEIGHT);
                      const heightPx = Math.max(42, ev.durationHours * HOUR_HEIGHT - 3);
                      const isSelected = selectedEvent?.id === ev.id;

                      const slotWidthExpr = `((100% / 7) - 4px) / ${colCount}`;
                      const leftExpr = `calc(${ev.dayIndex} * (100% / 7) + 2px + (${colIdx} * (${slotWidthExpr})))`;
                      const widthExpr = `calc(${slotWidthExpr} - ${colCount > 1 ? "2px" : "0px"})`;

                      const baseStyle =
                        ev.category === "organisasi"
                          ? "bg-secondary-container/20 border border-secondary/35 hover:border-secondary/70"
                          : ev.category === "cicilan"
                          ? "bg-primary-container/15 border border-primary-container/45 hover:bg-primary-container/25"
                          : ev.category === "deadline"
                          ? "bg-error-container/25 border border-primary-container/45 hover:border-primary-container/80"
                          : ev.category === "gcal"
                          ? "bg-surface-container-highest/75 border border-outline-variant/25"
                          : "bg-surface-container-high border border-outline-variant/25 hover:border-outline-variant/60";

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedEventId(ev.id)}
                          className={`text-left absolute z-10 rounded-lg p-1.5 flex flex-col justify-between overflow-hidden transition-all duration-150 cursor-pointer hover:-translate-y-0.5 hover:shadow-lg ${baseStyle} ${
                            isSelected ? "ring-1 ring-primary-container" : ""
                          } ${!visible ? "opacity-15 scale-[0.98] pointer-events-none" : ""}`}
                          style={{
                            left: leftExpr,
                            width: widthExpr,
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                          }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`font-mono-tabular text-[10px] truncate block ${
                                  ev.category === "deadline" || ev.category === "cicilan"
                                    ? "text-primary font-medium"
                                    : ev.category === "organisasi"
                                    ? "text-secondary"
                                    : "text-on-surface-variant"
                                }`}
                              >
                                {ev.timeLabel}
                              </span>
                              {ev.category === "deadline" && (
                                <AlertCircle className="w-3 h-3 text-primary shrink-0" />
                              )}
                              {ev.category === "gcal" && (
                                <Calendar className="w-3 h-3 text-on-surface-variant shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-on-surface font-medium leading-tight mt-0.5 line-clamp-2">
                              {ev.title}
                            </p>
                          </div>
                          {ev.location && heightPx >= 54 && (
                            <span className="font-mono-tabular text-[9px] text-on-surface-variant/80 truncate">
                              {ev.location}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {calView === "bulanan" && (
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS.map((d) => (
                <div
                  key={d.name}
                  className="text-center font-mono-tabular text-[11px] text-on-surface-variant pb-1.5"
                >
                  {d.name.slice(0, 3)}
                </div>
              ))}
              <div className="min-h-[72px] rounded-xl p-1.5 bg-surface-container-lowest/40 border border-outline-variant/10" />
              {Array.from({ length: 31 }, (_, i) => i + 1).map((dayNum) => {
                const dayEvents = calendarEvents.filter(
                  (e) => 7 + e.dayIndex === dayNum && matchesFilter(e)
                );
                const isToday = dayNum === 9;
                return (
                  <div
                    key={dayNum}
                    className={`min-h-[72px] rounded-xl p-1.5 border ${
                      isToday
                        ? "bg-primary-container/10 border-primary-container/45"
                        : "bg-surface-container-low border-outline-variant/15"
                    }`}
                  >
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        isToday ? "text-primary font-semibold" : "text-on-surface-variant"
                      }`}
                    >
                      {String(dayNum).padStart(2, "0")}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="text-[10px] truncate px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface"
                        >
                          {ev.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {calView === "agenda" && (
            <div className="divide-y divide-outline-variant/15">
              {calendarEvents
                .filter((e) => matchesFilter(e))
                .sort((a, b) => a.dayIndex - b.dayIndex || a.startHour - b.startHour)
                .map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    className="flex items-center justify-between gap-4 py-3 px-2 rounded-lg hover:bg-surface-container-high/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-tabular text-[11px] text-primary whitespace-nowrap shrink-0 w-24">
                        {DAYS[ev.dayIndex]?.name.slice(0, 3)}, {DAYS[ev.dayIndex]?.dateNum} Des
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-on-surface truncate">
                          {ev.title}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-on-surface-variant">
                          {ev.timeLabel} {ev.location ? `· ${ev.location}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-on-surface-variant shrink-0">
                      {ev.category}
                    </span>
                  </div>
                ))}
            </div>
          )}
          </section>
        </ScrollParallax>

        {/* Right Inspector Sidebar */}
        <ScrollParallax offsetPx={18} tiltDeg={1.2}>
          <aside className="space-y-4">
          <TiltCard3D maxTilt={2.2} className="bento-card p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-tertiary shrink-0" />
                <h3 className="font-headline text-[14px] font-semibold text-on-surface">
                  Conflict Guard
                </h3>
              </div>
              <span className="font-mono-tabular text-[11px] text-tertiary">Aktif</span>
            </div>
            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              Otomatis menghindari jam kuliah, rapat HIMA, dan agenda Google Calendar pribadimu.
            </p>

            <div className="border-t border-outline-variant/15 pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-[12px] font-medium text-on-surface">
                  Rekomendasi Slot Kosong
                </h4>
                <span className="font-mono-tabular text-[11px] text-on-surface-variant">
                  3 Optimal
                </span>
              </div>

              <div className="divide-y divide-outline-variant/15">
                {FREE_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-[12px] text-on-surface whitespace-nowrap">
                        {slot.label}
                      </div>
                      <div className="text-[11px] text-on-surface-variant truncate">
                        {slot.meta}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddFreeSlot(slot)}
                      className="px-2.5 py-1 rounded-md bg-surface-container-high border border-outline-variant/25 text-[11px] text-primary hover:bg-primary-container hover:text-on-primary-fixed active:scale-95 transition-all whitespace-nowrap shrink-0"
                    >
                      + Cicilan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </TiltCard3D>

          <TiltCard3D maxTilt={2.2} className="bento-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[14px] font-semibold text-on-surface">
                Quick-Reschedule
              </h3>
              <CalendarClock className="w-4 h-4 text-primary" />
            </div>

            {selectedEvent && (
              <div className="py-2 border-y border-outline-variant/15">
                <div className="text-[13px] font-medium text-on-surface truncate">
                  {selectedEvent.title}
                </div>
                <div className="font-mono-tabular text-[11px] text-on-surface-variant mt-0.5">
                  {DAYS[selectedEvent.dayIndex]?.name}, {DAYS[selectedEvent.dayIndex]?.dateNum} Des ·{" "}
                  {selectedEvent.timeLabel}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!selectedEvent) return;
                  moveCalendarEventDay(selectedEvent.id, -1);
                  showToast("Agenda dimajukan 1 hari & tersinkron");
                }}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/20 text-[12px] text-on-surface hover:border-outline-variant/50 active:scale-95 transition-all whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Majukan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedEvent) return;
                  moveCalendarEventDay(selectedEvent.id, 1);
                  showToast("Agenda dimundurkan 1 hari & tersinkron");
                }}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/20 text-[12px] text-on-surface hover:border-outline-variant/50 active:scale-95 transition-all whitespace-nowrap"
              >
                <span>Mundurkan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-secondary text-[11px] font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>Tersinkron ke Google Calendar</span>
            </div>
          </TiltCard3D>
          </aside>
        </ScrollParallax>
      </main>
    </div>
  );
}
