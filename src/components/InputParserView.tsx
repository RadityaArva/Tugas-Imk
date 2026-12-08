import React, { useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  FileUp,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Pencil,
  Plus,
  Radio,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { STUDENT_PROFILE } from "../data/initialData";
import { ExtractedCategory, ExtractedItem } from "../types/syla";
import { ParallaxDepth, ScrollParallax, TiltCard3D } from "./MotionPrimitives";

export function InputParserView() {
  const {
    dailyCapacityHours,
    weeklyCapacityHours,
    setDailyCapacityHours,
    orgBlocks,
    toggleOrgBlock,
    extractedItems,
    resolveExtractedDate,
    stepExtractedHours,
    deleteExtractedItem,
    updateExtractedItem,
    addExtractedItems,
    commitExtractedToRadar,
    syncClassCode,
    parsedFiles,
    searchQuery,
    setSearchQuery,
    selectedAiModel,
    customAiModelName,
    setActiveTab,
    showToast,
  } = useSyla();

  const [inputMode, setInputMode] = useState<"upload" | "wa" | "manual">("upload");
  const [waText, setWaText] = useState(
    "[INFO IF304] Teman-teman, deadline laporan praktikum modul 3 dimajukan ke Kamis minggu depan jam 23.59, bobot 15%. Jangan lupa juga kuis singkat hari Jumat jam 10.00."
  );
  const [pjInput, setPjInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [tableFilter, setTableFilter] = useState<"all" | "ambiguous" | "ready">("all");
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDateDraft, setEditDateDraft] = useState("");

  const [manualCourse, setManualCourse] = useState("IF304 • IMK");
  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] = useState<ExtractedCategory>("Tugas");
  const [manualDeadline, setManualDeadline] = useState("Jum, 18 Des 2026 • 23:59");
  const [manualHours, setManualHours] = useState(2.0);
  const [manualWeight, setManualWeight] = useState(10);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const q = searchQuery.trim().toLowerCase();
  const ambiguousCount = extractedItems.filter((i) => i.isAmbiguous).length;
  const readyCount = extractedItems.filter((i) => !i.isAmbiguous).length;
  const visibleItems = extractedItems.filter((item) => {
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.courseCode.toLowerCase().includes(q) ||
      item.courseName.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (tableFilter === "ambiguous") return item.isAmbiguous;
    if (tableFilter === "ready") return !item.isAmbiguous;
    return true;
  });

  const handleCopyClassCode = () => {
    navigator.clipboard?.writeText(STUDENT_PROFILE.classCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleExtractWithAI = async (filePayload?: {
    base64: string;
    mimeType: string;
    fileName: string;
  }) => {
    setIsExtracting(true);
    setExtractError(null);
    try {
      const res = await fetch("/api/syla/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: waText,
          fileBase64: filePayload?.base64,
          fileMimeType: filePayload?.mimeType,
          fileName: filePayload?.fileName,
          modelId: selectedAiModel,
          customModelName: customAiModelName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengekstrak jadwal dari SylaAI.");
      }
      const items = (data.items || []) as Omit<ExtractedItem, "id">[];
      if (items.length === 0) {
        showToast("Tidak ada jadwal baru yang terdeteksi dari teks tersebut.");
        return;
      }
      const fileType: "pdf" | "image" = filePayload?.mimeType.startsWith("image/")
        ? "image"
        : "pdf";
      addExtractedItems(items, filePayload?.fileName, fileType);
      showToast(`${items.length} item berhasil diekstrak oleh SylaAI`);
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : "Terjadi kesalahan saat ekstraksi.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      if (base64) {
        handleExtractWithAI({
          base64,
          mimeType: file.type || "application/pdf",
          fileName: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAddManualRow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = manualCourse.split("•").map((s) => s.trim());
    const title = manualTitle.trim() || "Tugas Tambahan Baru";
    addExtractedItems([
      {
        courseCode: parts[0] || "IF304",
        courseName: parts[1] || "Mata Kuliah",
        title,
        category: manualCategory,
        deadlineText: manualDeadline,
        suggestedDateText: manualDeadline,
        isAmbiguous: false,
        estimatedHours: manualHours,
        weightPercent: manualWeight,
      },
    ]);
    setManualTitle("");
    showToast("Baris tugas ditambahkan ke tabel tinjauan");
  };

  return (
    <main className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-4">
      {/* Compact Header & Metric Strip */}
      <ParallaxDepth speed={0.14}>
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 animate-stagger">
          <div>
            <p className="font-mono-tabular text-[11px] text-on-surface-variant">
              Ekstraksi Silabus &amp; Pengumuman WA
            </p>
            <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.02em] font-semibold text-on-surface mt-0.5">
              Smart Syllabus Input &amp; Parser
            </h1>
          </div>

          <div className="bento-card px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-5 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant/20">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-on-surface-variant shrink-0" />
              <div>
                <span className="text-[11px] text-on-surface-variant block leading-none">
                  Sumber
                </span>
                <span className="font-mono-tabular text-[14px] font-semibold text-on-surface whitespace-nowrap">
                  7 Matkul
                </span>
              </div>
            </div>
            <div className="sm:pl-4 flex items-center gap-2">
              <CalendarCheck2 className="w-4 h-4 text-secondary shrink-0" />
              <div>
                <span className="text-[11px] text-on-surface-variant block leading-none">
                  Terdeteksi
                </span>
                <span className="font-mono-tabular text-[14px] font-semibold text-on-surface whitespace-nowrap">
                  {extractedItems.length + 14} Jadwal
                </span>
              </div>
            </div>
            <div className="sm:pl-4 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-primary-container shrink-0" />
              <div>
                <span className="text-[11px] text-on-surface-variant block leading-none">
                  Ambigu
                </span>
                <span
                  className={`font-mono-tabular text-[14px] font-semibold whitespace-nowrap ${
                    ambiguousCount === 0 ? "text-secondary" : "text-primary-container"
                  }`}
                >
                  {ambiguousCount} Item
                </span>
              </div>
            </div>
          </div>
        </section>
      </ParallaxDepth>

      {/* Slim Class Radar Sync Utility Bar */}
      <section className="bento-card px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 animate-stagger animate-delay-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <Radio className="w-4 h-4 text-primary-container shrink-0" />
          <div className="flex flex-wrap items-center gap-x-2 min-w-0">
            <span className="text-[12px] font-medium text-on-surface whitespace-nowrap">
              Class Radar Sync (PJ Kelas)
            </span>
            <span className="text-[11px] text-on-surface-variant hidden xl:inline truncate">
              · Sinkronkan perubahan jadwal dosen dalam satu klik
            </span>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto justify-end shrink-0">
          <div className="flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant/20 rounded-lg pl-2.5 pr-1 py-1">
            <span className="font-mono-tabular text-[11px] text-primary whitespace-nowrap">
              {STUDENT_PROFILE.classCode}
            </span>
            <button
              type="button"
              onClick={handleCopyClassCode}
              className="px-2 py-0.5 rounded-md bg-surface-container-high hover:bg-surface-bright text-[11px] font-medium text-on-surface transition-colors flex items-center gap-1 active:scale-95 whitespace-nowrap"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3 h-3 text-secondary" />
                  <span className="text-secondary">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center bg-surface-container-lowest border border-outline-variant/20 rounded-lg pl-2.5 pr-1 py-1 flex-1 sm:flex-initial">
            <input
              type="text"
              value={pjInput}
              onChange={(e) => setPjInput(e.target.value)}
              placeholder="Impor kode PJ..."
              className="bg-transparent border-none focus:outline-none text-[12px] text-on-surface placeholder-on-surface-variant/60 w-full sm:w-36 p-0"
            />
            <button
              type="button"
              onClick={() => {
                syncClassCode(pjInput || "UISI-IF3B-2026");
                setPjInput("");
              }}
              className="px-2.5 py-0.5 rounded-md bg-primary-container text-on-primary-fixed text-[11px] font-semibold hover:opacity-90 active:scale-95 whitespace-nowrap shrink-0"
            >
              Sinkron
            </button>
          </div>
        </div>
      </section>

      {/* Upper 2-Column Bento */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch animate-stagger animate-delay-2">
        {/* Left: Upload / WA / Manual */}
        <ScrollParallax offsetPx={-12} tiltDeg={1.0} className="lg:col-span-7 flex">
          <TiltCard3D maxTilt={1.4} className="w-full bento-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                Unggah Silabus / Tempel Chat WhatsApp
              </h2>

              <div className="inline-flex items-center gap-0.5 bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/20">
                {(
                  [
                    { id: "upload", label: "PDF / Foto" },
                    { id: "wa", label: "Chat WA" },
                    { id: "manual", label: "Manual" },
                  ] as const
                ).map((tab) => {
                  const active = inputMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInputMode(tab.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? "bg-surface-container-highest text-on-surface"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {inputMode === "manual" ? (
              <form
                onSubmit={handleAddManualRow}
                className="rounded-xl bg-surface-container-lowest/70 border border-outline-variant/20 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-on-surface-variant mb-1">
                      Mata Kuliah
                    </label>
                    <input
                      type="text"
                      value={manualCourse}
                      onChange={(e) => setManualCourse(e.target.value)}
                      className="w-full rounded-lg bg-surface-container-high border border-outline-variant/25 px-2.5 py-1.5 text-[12px] text-on-surface focus:outline-none focus:border-primary-container"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-on-surface-variant mb-1">
                      Nama Tugas / Evaluasi
                    </label>
                    <input
                      type="text"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="Misal: Makalah Arsitektur Komputer"
                      className="w-full rounded-lg bg-surface-container-high border border-outline-variant/25 px-2.5 py-1.5 text-[12px] text-on-surface focus:outline-none focus:border-primary-container"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-on-surface-variant mb-1">
                      Kategori
                    </label>
                    <select
                      value={manualCategory}
                      onChange={(e) => setManualCategory(e.target.value as ExtractedCategory)}
                      className="w-full rounded-lg bg-surface-container-high border border-outline-variant/25 px-2.5 py-1.5 text-[12px] text-on-surface focus:outline-none focus:border-primary-container"
                    >
                      <option value="Tugas">Tugas</option>
                      <option value="Laporan Praktikum">Laporan Praktikum</option>
                      <option value="Kuis">Kuis</option>
                      <option value="Proyek">Proyek</option>
                      <option value="UTS">UTS</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-on-surface-variant mb-1">
                      Tenggat Waktu
                    </label>
                    <input
                      type="text"
                      value={manualDeadline}
                      onChange={(e) => setManualDeadline(e.target.value)}
                      className="w-full rounded-lg bg-surface-container-high border border-outline-variant/25 px-2.5 py-1.5 text-[12px] text-on-surface focus:outline-none focus:border-primary-container"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-3">
                    <label className="text-[11px] text-on-surface-variant flex items-center gap-1.5">
                      <span>Jam:</span>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={manualHours}
                        onChange={(e) => setManualHours(Number(e.target.value))}
                        className="w-14 rounded-md bg-surface-container-high border border-outline-variant/25 px-2 py-1 text-[12px] text-on-surface"
                      />
                    </label>
                    <label className="text-[11px] text-on-surface-variant flex items-center gap-1.5">
                      <span>Bobot %:</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={manualWeight}
                        onChange={(e) => setManualWeight(Number(e.target.value))}
                        className="w-14 rounded-md bg-surface-container-high border border-outline-variant/25 px-2 py-1 text-[12px] text-on-surface"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 active:scale-95 whitespace-nowrap"
                  >
                    + Tambah ke Tabel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border border-dashed border-primary-container/35 hover:border-primary-container/80 bg-surface-container-lowest/60 rounded-xl py-4 px-4 text-center transition-colors cursor-pointer group"
                >
                  <div className="w-9 h-9 rounded-lg bg-surface-container-high mx-auto flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                    <FileUp className="w-4 h-4 text-primary-container" />
                  </div>
                  <p className="text-[13px] text-on-surface font-medium">
                    Seret file PDF RPS atau tangkapan layar jadwal ke sini
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">
                    PDF, PNG, JPG hingga 15 MB · Ekstraksi otomatis SylaAI
                  </p>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {parsedFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className={`${
                        idx === 0 ? "shimmer-line" : ""
                      } flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-high border border-outline-variant/20 text-[11px] text-on-surface`}
                    >
                      {f.type === "pdf" ? (
                        <FileText className="w-3.5 h-3.5 text-primary-container shrink-0" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-tertiary shrink-0" />
                      )}
                      <span className="font-mono-tabular">{f.name}</span>
                      <span className="text-secondary">· {f.status}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-outline-variant/15">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="wa-input"
                className="text-[12px] font-medium text-on-surface-variant flex items-center gap-1.5"
              >
                <MessageSquareText className="w-3.5 h-3.5 text-primary-container shrink-0" />
                <span>Teks Pengumuman Grup Kelas / WhatsApp</span>
              </label>
              <span className="font-mono-tabular text-[11px] text-on-surface-variant/70 hidden sm:inline">
                Auto-detect deadline
              </span>
            </div>
            <textarea
              id="wa-input"
              rows={2}
              value={waText}
              onChange={(e) => setWaText(e.target.value)}
              className="w-full bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-3 text-[12px] text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:border-primary-container resize-none leading-relaxed"
            />
            {extractError && (
              <p className="text-[12px] text-error bg-error-container/30 border border-error/30 rounded-lg px-3 py-1.5">
                {extractError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isExtracting}
                onClick={() => handleExtractWithAI()}
                className="px-4 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 disabled:opacity-60 transition-all flex items-center gap-1.5 active:scale-95 whitespace-nowrap"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengekstrak...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ekstrak Otomatis</span>
                  </>
                )}
              </button>
            </div>
          </div>
          </TiltCard3D>
        </ScrollParallax>

        {/* Right: Kalibrasi Kapasitas */}
        <ScrollParallax offsetPx={16} tiltDeg={1.0} className="lg:col-span-5 flex">
          <TiltCard3D maxTilt={1.4} className="w-full bento-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                Kalibrasi Kapasitas &amp; Organisasi
              </h2>
              <SlidersHorizontal className="w-4 h-4 text-on-surface-variant shrink-0" />
            </div>

            <div className="space-y-2 pb-3 border-b border-outline-variant/15">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-on-surface-variant">Target Belajar Harian</span>
                <span className="font-mono-tabular text-[16px] font-semibold text-primary-container">
                  {dailyCapacityHours.toFixed(1).replace(".", ",")} Jam/hari
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={0.5}
                value={dailyCapacityHours}
                onChange={(e) => setDailyCapacityHours(parseFloat(e.target.value))}
                className="capacity-slider w-full"
              />
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Kapasitas Mingguan:</span>
                <span className="font-mono-tabular text-on-surface font-medium">
                  {weeklyCapacityHours.toFixed(1).replace(".", ",")}j / minggu
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular text-[11px]">
              <div className="py-1.5 rounded-lg bg-secondary/10 border border-secondary/20">
                <span className="block text-secondary font-medium">&lt;10j</span>
                <span className="text-on-surface-variant text-[10px]">Aman</span>
              </div>
              <div className="py-1.5 rounded-lg bg-tertiary/15 border border-tertiary/25">
                <span className="block text-tertiary font-medium">10–20j</span>
                <span className="text-on-surface-variant text-[10px]">Padat</span>
              </div>
              <div className="py-1.5 rounded-lg bg-primary-container/15 border border-primary-container/25">
                <span className="block text-primary-container font-medium">&gt;20j</span>
                <span className="text-on-surface-variant text-[10px]">Kritis</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[12px] font-medium text-on-surface-variant block">
                Blok Rutin Organisasi
              </span>
              <div className="divide-y divide-outline-variant/15">
                {orgBlocks.map((block) => (
                  <label
                    key={block.id}
                    className="flex items-center justify-between py-2 first:pt-0 last:pb-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {block.icon === "users" ? (
                        <Users className="w-4 h-4 text-primary-container shrink-0" />
                      ) : (
                        <CalendarClock className="w-4 h-4 text-tertiary shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[13px] text-on-surface font-medium truncate">
                          {block.name}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-on-surface-variant">
                          {block.schedule}
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={block.enabled}
                      onChange={() => toggleOrgBlock(block.id)}
                      className="w-4 h-4 rounded accent-[#f9946e] bg-surface-container-high border-outline-variant shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
          </TiltCard3D>
        </ScrollParallax>
      </section>

      {/* Active Search Bar Indicator */}
      {q && (
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-primary-container/10 border border-primary-container/25 text-[12px]">
          <span className="text-on-surface">
            Filter tabel ekstraksi aktif untuk{" "}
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

      {/* Lower Full-Width Table */}
      <ScrollParallax offsetPx={14} tiltDeg={0.7}>
        <section className="bento-card overflow-hidden animate-stagger animate-delay-3">
        <div className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-outline-variant/15">
          <div>
            <h2 className="font-headline text-[15px] font-semibold text-on-surface">
              Tinjau Hasil Ekstraksi Sebelum Disimpan
            </h2>
            <p className="text-[11px] text-on-surface-variant">
              Konfirmasi tanggal ambigu dan sesuaikan estimasi jam
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-0.5 bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/20 self-start md:self-auto">
            {(
              [
                { id: "all", label: `Semua (${extractedItems.length})` },
                { id: "ambiguous", label: `Ambigu (${ambiguousCount})` },
                { id: "ready", label: `Siap (${readyCount})` },
              ] as const
            ).map((pill) => {
              const active = tableFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setTableFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-surface-container-highest text-on-surface"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-surface-container-high/50 text-[12px] font-medium text-on-surface-variant border-b border-outline-variant/15">
                <th className="py-2.5 px-5 font-medium whitespace-nowrap">Mata Kuliah</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Tugas / Evaluasi</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Kategori</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Tenggat Waktu</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Estimasi</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">Bobot</th>
                <th className="py-2.5 px-5 font-medium text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-[13px]">
              {visibleItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-5 text-center text-[12px] text-on-surface-variant">
                    {tableFilter === "ambiguous"
                      ? "Semua tanggal sudah terkonfirmasi!"
                      : "Belum ada item pada filter ini."}
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      item.isAmbiguous
                        ? "bg-primary-container/[0.04] hover:bg-primary-container/[0.08]"
                        : "hover:bg-surface-container-high/25"
                    }`}
                  >
                    <td className="py-3 px-5 font-mono-tabular text-[12px] text-on-surface whitespace-nowrap">
                      {item.courseCode} · {item.courseName}
                    </td>
                    <td className="py-3 px-3 text-on-surface font-medium min-w-[180px]">
                      {item.title}
                    </td>
                    <td className="py-3 px-3 text-[12px] text-on-surface-variant whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3 px-3 min-w-[240px]">
                      {editingId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editDateDraft}
                            onChange={(e) => setEditDateDraft(e.target.value)}
                            className="rounded-lg bg-surface-container-lowest border border-primary-container/50 px-2 py-1 text-[12px] text-on-surface w-44 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateExtractedItem(item.id, {
                                deadlineText: editDateDraft,
                                isAmbiguous: false,
                              });
                              setEditingId(null);
                            }}
                            className="px-2 py-1 rounded-md bg-secondary/20 text-secondary text-[11px] font-medium whitespace-nowrap"
                          >
                            Simpan
                          </button>
                        </div>
                      ) : item.isAmbiguous ? (
                        <div className="flex items-center gap-2 flex-nowrap">
                          <span className="inline-flex items-center gap-1 text-primary-container text-[12px] font-medium whitespace-nowrap">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{item.deadlineText}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => resolveExtractedDate(item.id)}
                            className="px-2 py-0.5 rounded-md bg-surface-container-high hover:bg-primary-container hover:text-on-primary-fixed text-[11px] text-on-surface transition-colors border border-outline-variant/25 whitespace-nowrap"
                          >
                            Konfirmasi
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-secondary font-mono-tabular text-[12px] whitespace-nowrap">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          {item.deadlineText}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 bg-surface-container-high rounded-md px-1.5 py-0.5 border border-outline-variant/20">
                        <button
                          type="button"
                          onClick={() => stepExtractedHours(item.id, -0.5)}
                          className="w-4 h-4 rounded hover:bg-surface-bright flex items-center justify-center text-on-surface-variant"
                        >
                          -
                        </button>
                        <span className="font-mono-tabular text-[11px] text-on-surface w-8 text-center">
                          {item.estimatedHours.toFixed(1).replace(".", ",")}j
                        </span>
                        <button
                          type="button"
                          onClick={() => stepExtractedHours(item.id, 0.5)}
                          className="w-4 h-4 rounded hover:bg-surface-bright flex items-center justify-center text-on-surface-variant"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono-tabular text-[12px] ${
                          item.weightPercent >= 15
                            ? "text-primary-container"
                            : item.weightPercent >= 10
                            ? "text-secondary"
                            : "text-tertiary"
                        }`}
                      >
                        {item.weightNote || `${item.weightPercent}%`}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Edit"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditDateDraft(item.suggestedDateText || item.deadlineText);
                          }}
                          className="p-1 rounded-md hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete"
                          onClick={() => deleteExtractedItem(item.id)}
                          className="p-1 rounded-md hover:bg-error-container/40 text-on-surface-variant hover:text-error transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 sm:px-5 bg-surface-container-high/35 border-t border-outline-variant/15 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setInputMode("manual")}
            className="w-full sm:w-auto px-3.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-bright border border-outline-variant/25 text-[12px] font-medium text-on-surface transition-colors flex items-center justify-center gap-1.5 active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Baris Manual</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const count = commitExtractedToRadar();
              showToast(`${count} jadwal siap disimpan & memperbarui Peta Kepadatan!`);
              setActiveTab("radar");
            }}
            className="w-full sm:w-auto px-4 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-1.5 active:scale-95 whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Simpan &amp; Perbarui Radar</span>
          </button>
        </div>
        </section>
      </ScrollParallax>
    </main>
  );
}
