import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart2,
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  PlusCircle,
  Radar,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { STUDENT_PROFILE } from "../data/initialData";
import { NavTab } from "../types/syla";

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: "radar", label: "Radar" },
  { id: "kanban", label: "Tugas" },
  { id: "kalender", label: "Kalender" },
  { id: "input", label: "Input" },
  { id: "laporan", label: "Laporan" },
];

export function TopNav() {
  const {
    activeTab,
    setActiveTab,
    setTaskSubView,
    setDrawerOpen,
    searchQuery,
    setSearchQuery,
    extractedItems,
    tasks,
    calendarEvents,
    courses,
  } = useSyla();

  const [imgError, setImgError] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  const ambiguousCount = extractedItems.filter((i) => i.isAmbiguous).length;
  const activeDeadlines = tasks.filter((t) => t.status !== "Selesai").length;

  // Cmd/Ctrl+K or "/" shortcut to focus global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileInputRef.current?.focus(), 40);
        } else {
          desktopInputRef.current?.focus();
        }
        setSearchFocused(true);
      } else if (e.key === "Escape") {
        setSearchFocused(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close search dropdown / notification popover when clicking outside
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { tasks: [], events: [], extracted: [], courses: [] };

    return {
      tasks: tasks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.courseCode.toLowerCase().includes(q) ||
            t.courseName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      events: calendarEvents
        .filter(
          (ev) =>
            ev.title.toLowerCase().includes(q) ||
            (ev.courseCode && ev.courseCode.toLowerCase().includes(q)) ||
            (ev.location && ev.location.toLowerCase().includes(q))
        )
        .slice(0, 3),
      extracted: extractedItems
        .filter(
          (ex) =>
            ex.title.toLowerCase().includes(q) ||
            ex.courseCode.toLowerCase().includes(q) ||
            ex.courseName.toLowerCase().includes(q)
        )
        .slice(0, 3),
      courses: courses
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, tasks, calendarEvents, extractedItems, courses]);

  const totalMatches =
    searchResults.tasks.length +
    searchResults.events.length +
    searchResults.extracted.length +
    searchResults.courses.length;

  const showDropdown = searchFocused && searchQuery.trim().length > 0;

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface/85 backdrop-blur-md border-b border-outline-variant/20">
        <nav className="max-w-[1180px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Zone 1: Compact Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("radar")}
            className="flex items-center gap-2 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded-lg pr-1"
          >
            <div className="w-7 h-7 rounded-lg bg-surface-container-high border border-outline-variant/30 flex items-center justify-center shrink-0">
              <Radar className="w-4 h-4 text-primary-container" strokeWidth={1.8} />
            </div>
            <span className="font-headline text-[16px] leading-none text-on-surface tracking-tight font-bold whitespace-nowrap">
              SylaRadar
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Typographic Nav */}
          <div className="hidden md:flex items-center gap-1 lg:gap-2 shrink-0">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    isActive
                      ? "text-primary bg-primary-container/10"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-[9px] h-[2px] rounded-full bg-primary-container" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Zone 3: Global Search Bar, Notifications, SylaAI & Profile */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop Always-Ready Search Bar with Instant Results Popover */}
            <div ref={searchWrapRef} className="relative hidden sm:block">
              <div
                className={`flex items-center gap-2 h-8 px-2.5 rounded-lg border transition-all duration-150 w-44 lg:w-60 ${
                  searchFocused || searchQuery
                    ? "bg-surface-container-high border-primary-container/60"
                    : "bg-surface-container-low border-outline-variant/25 hover:border-outline-variant/50"
                }`}
              >
                <Search className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                <input
                  ref={desktopInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Cari tugas, matkul..."
                  aria-label="Cari tugas atau mata kuliah"
                  className="bg-transparent border-none p-0 text-[12px] text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none w-full min-w-0"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      setSearchQuery("");
                      desktopInputRef.current?.focus();
                    }}
                    className="text-on-surface-variant hover:text-on-surface shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden lg:inline-block font-mono-tabular text-[10px] text-on-surface-variant/70 px-1.5 py-0.5 rounded bg-surface-container border border-outline-variant/20 shrink-0">
                    ⌘K
                  </kbd>
                )}
              </div>

              {/* Instant Search Results Dropdown */}
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-surface-container border border-outline-variant/35 shadow-2xl z-50 overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-outline-variant/20 flex items-center justify-between text-[11px] font-mono-tabular text-on-surface-variant">
                    <span>{totalMatches} hasil ditemukan</span>
                    <span>ESC untuk tutup</span>
                  </div>

                  {totalMatches === 0 ? (
                    <div className="p-5 text-center text-[12px] text-on-surface-variant">
                      Tidak ada item yang cocok dengan &ldquo;{searchQuery}&rdquo;.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/15">
                      {searchResults.tasks.length > 0 && (
                        <div className="p-2 space-y-1">
                          <div className="px-2 py-1 text-[11px] font-mono-tabular text-on-surface-variant">
                            Tugas &amp; Prioritas
                          </div>
                          {searchResults.tasks.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setTaskSubView("daily");
                                setActiveTab("kanban");
                                setSearchFocused(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <CheckSquare className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="text-[12px] text-on-surface truncate">
                                  {t.title}
                                </span>
                              </div>
                              <span className="font-mono-tabular text-[11px] text-on-surface-variant shrink-0">
                                {t.courseCode}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.events.length > 0 && (
                        <div className="p-2 space-y-1">
                          <div className="px-2 py-1 text-[11px] font-mono-tabular text-on-surface-variant">
                            Kalender Mingguan
                          </div>
                          {searchResults.events.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => {
                                setActiveTab("kalender");
                                setSearchFocused(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Calendar className="w-3.5 h-3.5 text-secondary shrink-0" />
                                <span className="text-[12px] text-on-surface truncate">
                                  {ev.title}
                                </span>
                              </div>
                              <span className="font-mono-tabular text-[11px] text-on-surface-variant shrink-0">
                                {ev.timeLabel}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.extracted.length > 0 && (
                        <div className="p-2 space-y-1">
                          <div className="px-2 py-1 text-[11px] font-mono-tabular text-on-surface-variant">
                            Hasil Ekstraksi Silabus
                          </div>
                          {searchResults.extracted.map((ex) => (
                            <button
                              key={ex.id}
                              type="button"
                              onClick={() => {
                                setActiveTab("input");
                                setSearchFocused(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-3.5 h-3.5 text-tertiary shrink-0" />
                                <span className="text-[12px] text-on-surface truncate">
                                  {ex.title}
                                </span>
                              </div>
                              <span className="font-mono-tabular text-[11px] text-on-surface-variant shrink-0">
                                {ex.courseCode}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.courses.length > 0 && (
                        <div className="p-2 space-y-1">
                          <div className="px-2 py-1 text-[11px] font-mono-tabular text-on-surface-variant">
                            Mata Kuliah &amp; Progres
                          </div>
                          {searchResults.courses.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setActiveTab("laporan");
                                setSearchFocused(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-surface-container-high transition-colors flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="text-[12px] text-on-surface truncate">
                                  {c.code} · {c.name}
                                </span>
                              </div>
                              <span className="font-mono-tabular text-[11px] text-on-surface-variant shrink-0">
                                {c.progressPercent}%
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Search Button */}
            <button
              type="button"
              aria-label="Cari"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                setTimeout(() => mobileInputRef.current?.focus(), 40);
              }}
              className="sm:hidden w-8 h-8 rounded-lg bg-surface-container-low border border-outline-variant/25 flex items-center justify-center text-on-surface-variant hover:text-on-surface shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Notifications */}
            <div className="relative shrink-0">
              <button
                type="button"
                aria-label="Notifikasi"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-8 h-8 rounded-lg bg-surface-container-low border border-outline-variant/25 flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
              >
                <Bell className="w-4 h-4" strokeWidth={1.6} />
                {(ambiguousCount > 0 || activeDeadlines > 0) && (
                  <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-primary-container" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-surface-container border border-outline-variant/35 p-3 shadow-2xl z-50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-headline text-[13px] font-semibold text-on-surface">
                      Notifikasi Akademik
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-on-surface-variant hover:text-on-surface"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5 text-[12px]">
                    {ambiguousCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("input");
                          setNotifOpen(false);
                        }}
                        className="w-full text-left p-2.5 rounded-lg bg-primary-container/10 border border-primary-container/25 hover:bg-primary-container/15 transition-colors"
                      >
                        <p className="font-medium text-primary">
                          {ambiguousCount} Tanggal Ambigu Perlu Konfirmasi
                        </p>
                        <p className="text-on-surface-variant mt-0.5 text-[11px]">
                          Konfirmasi jadwal di Input Parser.
                        </p>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("kanban");
                        setNotifOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/20 hover:border-outline-variant/40 transition-colors"
                    >
                      <p className="font-medium text-on-surface">
                        {activeDeadlines} Deadline Aktif Minggu ke-6
                      </p>
                      <p className="text-on-surface-variant mt-0.5 text-[11px]">
                        Proyek IMK berprioritas tinggi.
                      </p>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Primary SylaAI Trigger */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>SylaAI</span>
            </button>

            {/* Compact Student Avatar */}
            <div
              title={`${STUDENT_PROFILE.name} · ${STUDENT_PROFILE.subtitle}`}
              className="hidden sm:flex items-center shrink-0"
            >
              {!imgError ? (
                <img
                  src={STUDENT_PROFILE.avatarUrl}
                  alt={STUDENT_PROFILE.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-7 h-7 rounded-full object-cover border border-outline-variant/40 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-primary-container/20 text-primary flex items-center justify-center font-mono-tabular text-[11px] font-semibold shrink-0">
                  {STUDENT_PROFILE.initials}
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Mobile Expandable Search Strip */}
        {mobileSearchOpen && (
          <div className="sm:hidden px-4 pb-3 border-t border-outline-variant/15 pt-2.5 bg-surface/95">
            <div className="flex items-center gap-2 h-9 px-3 rounded-lg bg-surface-container-high border border-primary-container/50">
              <Search className="w-3.5 h-3.5 text-primary-container shrink-0" />
              <input
                ref={mobileInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tugas, jadwal, atau mata kuliah..."
                className="bg-transparent border-none p-0 text-[13px] text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none w-full min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-on-surface-variant hover:text-on-surface shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Companion Bottom Navigation + SylaAI FAB */}
      <div className="md:hidden fixed bottom-3 inset-x-3 z-40 flex items-center justify-between gap-2.5">
        <nav className="flex-1 h-12 px-1.5 rounded-2xl bg-surface-container-high/95 backdrop-blur-md border border-outline-variant/30 flex items-center justify-around shadow-2xl">
          {[
            { id: "radar" as NavTab, label: "Radar", icon: Radar },
            { id: "kanban" as NavTab, label: "Tugas", icon: CheckSquare },
            { id: "kalender" as NavTab, label: "Kalender", icon: Calendar },
            { id: "input" as NavTab, label: "Input", icon: PlusCircle },
            { id: "laporan" as NavTab, label: "Laporan", icon: BarChart2 },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] h-10 rounded-lg ${
                  active ? "text-primary" : "text-on-surface-variant"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="font-mono-tabular text-[10px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          aria-label="SylaAI"
          onClick={() => setDrawerOpen(true)}
          className="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-fixed flex flex-col items-center justify-center shrink-0 active:scale-95 transition-transform shadow-xl"
        >
          <Sparkles className="w-4 h-4" />
          <span className="font-mono-tabular text-[9px] font-semibold leading-none mt-0.5">
            AI
          </span>
        </button>
      </div>
    </>
  );
}
