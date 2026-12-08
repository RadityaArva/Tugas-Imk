import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  CalendarClock,
  Check,
  ChevronDown,
  Cpu,
  Loader2,
  Mic,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useSyla } from "../context/SylaContext";
import { AgentActionChange, AiModelId } from "../types/syla";

const QUICK_PROMPTS = [
  "Negosiasi Pekan ke-6",
  "Pecah Tugas IMK",
  "Parse Pengumuman WA",
  "Evaluasi Malam Ini",
];

const MODEL_OPTIONS: {
  id: AiModelId;
  label: string;
  tag: string;
  desc: string;
}[] = [
  {
    id: "free-builtin",
    label: "SylaAI Gratis (Bawaan)",
    tag: "Gratis",
    desc: "Mesin penjadwalan & parser lokal tanpa batas kuota",
  },
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen · Cepat",
    tag: "Gemini",
    desc: "Respons cepat & seimbang untuk jadwal dan PDF/gambar",
  },
  {
    id: "gemini-4-hydrogen-deep",
    label: "Gemini 4 Hydrogen · Deep",
    tag: "Thinking",
    desc: "Penalaran mendalam untuk negosiasi pekan padat",
  },
  {
    id: "gemini-3.1-flash-lite",
    label: "Gemini 3.1 Flash Lite",
    tag: "Gemini",
    desc: "Model ringan berlatensi rendah untuk aksi cepat",
  },
  {
    id: "claude-sonnet-4",
    label: "Claude Sonnet 4",
    tag: "Claude",
    desc: "Model Anthropic cerdas untuk analisis silabus & jadwal",
  },
  {
    id: "claude-3-5-haiku",
    label: "Claude 3.5 Haiku",
    tag: "Claude",
    desc: "Model Anthropic cepat untuk parsing & tanya-jawab ringkas",
  },
  {
    id: "gpt-4o",
    label: "GPT-4o",
    tag: "OpenAI",
    desc: "Model multimodal OpenAI serbaguna untuk tugas & gambar",
  },
  {
    id: "gpt-4o-mini",
    label: "GPT-4o Mini",
    tag: "OpenAI",
    desc: "Model OpenAI efisien & cepat untuk asisten akademik harian",
  },
  {
    id: "custom",
    label: "Model Kustom (Nama Model)",
    tag: "Kustom",
    desc: "ID model Gemini, Claude, GPT, atau endpoint server kustom",
  },
];

function getModelTagTone(id: AiModelId): string {
  if (id === "free-builtin") return "bg-secondary/15 text-secondary";
  if (id === "claude-sonnet-4" || id === "claude-3-5-haiku") {
    return "bg-tertiary/15 text-tertiary";
  }
  if (id === "gpt-4o" || id === "gpt-4o-mini") {
    return "bg-secondary/15 text-secondary";
  }
  if (id === "custom") return "bg-surface-container-highest text-on-surface-variant";
  return "bg-primary-container/15 text-primary";
}

function getModelTextTone(id: AiModelId): string {
  if (id === "free-builtin" || id === "gpt-4o" || id === "gpt-4o-mini") return "text-secondary";
  if (id === "claude-sonnet-4" || id === "claude-3-5-haiku") return "text-tertiary";
  if (id === "custom") return "text-on-surface-variant";
  return "text-primary";
}

export function SylaAgentDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    agentMessages,
    addAgentMessage,
    applyAgentActionCard,
    rejectAgentActionCard,
    resolveCheckIn,
    tasks,
    week6TotalHours,
    weeklyCapacityHours,
    selectedAiModel,
    setSelectedAiModel,
    customAiModelName,
    setCustomAiModelName,
    setActiveTab,
    showToast,
  } = useSyla();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [serverCapabilities, setServerCapabilities] = useState<{
    hasGeminiKey: boolean;
    hasAnthropicKey: boolean;
    hasOpenAiKey: boolean;
    hasCustomEndpoint: boolean;
  }>({
    hasGeminiKey: true,
    hasAnthropicKey: false,
    hasOpenAiKey: false,
    hasCustomEndpoint: false,
  });
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    fetch("/api/syla/models")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.hasGeminiKey === "boolean") {
          setServerCapabilities({
            hasGeminiKey: d.hasGeminiKey,
            hasAnthropicKey: Boolean(d.hasAnthropicKey),
            hasOpenAiKey: Boolean(d.hasOpenAiKey),
            hasCustomEndpoint: Boolean(d.hasCustomEndpoint),
          });
        }
      })
      .catch(() => {
        // ignore network check
      });
  }, [drawerOpen]);

  if (!drawerOpen) return null;

  const activeModelOption =
    MODEL_OPTIONS.find((m) => m.id === selectedAiModel) || MODEL_OPTIONS[0];

  const sendMessage = async (textToSend: string, overrideModelId?: AiModelId) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const modelToUse = overrideModelId || selectedAiModel;

    addAgentMessage({
      id: `msg-u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    });
    setInput("");
    setSending(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, 50);

    try {
      const contextSummary = `Beban Minggu ke-6 saat ini ${week6TotalHours} jam dari batas ${weeklyCapacityHours} jam. Tugas aktif: ${tasks
        .filter((t) => t.status !== "Selesai")
        .map((t) => `${t.courseCode} ${t.title} (${t.deadlineLabel}, ${t.estimatedHours}j)`)
        .join("; ")}`;

      const res = await fetch("/api/syla/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          contextSummary,
          modelId: modelToUse,
          customModelName: customAiModelName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses pesan SylaAI.");
      }

      const usedLabel =
        data.modelUsed ||
        (modelToUse === "custom" ? customAiModelName || "Model Kustom" : activeModelOption.label);

      if (data.hasActionCard && Array.isArray(data.changes) && data.changes.length > 0) {
        addAgentMessage({
          id: `msg-ai-${Date.now()}`,
          sender: "syla",
          text: data.reply,
          modelLabel: usedLabel,
          actionCard: {
            title: data.actionTitle || "Usulan Perubahan Jadwal",
            courseBadge: data.courseBadge || "Akademik",
            changes: data.changes as AgentActionChange[],
            impactSummary:
              data.impactSummary ||
              `Beban Minggu ini tetap aman (${week6TotalHours} / ${weeklyCapacityHours} Jam)`,
          },
        });
      } else {
        addAgentMessage({
          id: `msg-ai-${Date.now()}`,
          sender: "syla",
          text: data.reply || "Siap! Jadwalmu sudah kupantau.",
          modelLabel: usedLabel,
        });
      }
    } catch (err) {
      addAgentMessage({
        id: `msg-err-${Date.now()}`,
        sender: "syla",
        modelLabel: "Error Model",
        text:
          err instanceof Error
            ? `Model belum merespons (${err.message}). Kamu bisa beralih ke "SylaAI Gratis (Bawaan)" di pemilih model.`
            : "Terjadi kesalahan saat menghubungi model AI.",
      });
    } finally {
      setSending(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      }, 80);
    }
  };

  const handleVoiceToTask = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setInput("Tolong geser kuis Basis Data ke Senin depan dan pecah tugas IMK jadi 4 sesi.");
      showToast("Voice-to-Task mengisi template suara ke kolom input");
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRec as any)();
      recognition.lang = "id-ID";
      recognition.interimResults = false;
      setIsListening(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setInput(transcript);
        }
        setIsListening(false);
      };
      recognition.onerror = () => {
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Dimming Overlay */}
      <div
        onClick={() => setDrawerOpen(false)}
        className="absolute inset-0 bg-surface-container-lowest/70 backdrop-blur-[2px]"
      />

      {/* RIGHT 400px SLIDE-OVER DRAWER */}
      <aside className="relative z-10 w-full sm:w-[400px] h-full bg-surface-container-low border-l border-outline-variant/30 flex flex-col justify-between animate-drawer-in shadow-2xl">
        {/* Drawer Header + Model Switcher */}
        <div className="px-4 pt-4 pb-3 border-b border-outline-variant/20 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary-container/15 border border-primary-container/30 flex items-center justify-center text-primary-container shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-headline text-[15px] font-semibold text-on-surface">
                  SylaAI Academic Agent
                </h2>
                <p className="font-mono-tabular text-[11px] text-on-surface-variant mt-0.5">
                  7 Mata Kuliah · Minggu ke-6
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Tutup drawer"
              onClick={() => setDrawerOpen(false)}
              className="w-7 h-7 rounded-lg bg-surface-container-high border border-outline-variant/25 flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Model AI Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setModelPickerOpen((o) => !o)}
              className="w-full px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 hover:border-primary-container/50 transition-colors flex items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Cpu className="w-3.5 h-3.5 text-primary-container shrink-0" />
                <span className="text-[12px] font-medium text-on-surface truncate">
                  {selectedAiModel === "custom" && customAiModelName.trim()
                    ? customAiModelName.trim()
                    : activeModelOption.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`font-mono-tabular text-[10px] px-1.5 py-0.5 rounded ${getModelTagTone(
                    selectedAiModel
                  )}`}
                >
                  {activeModelOption.tag}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-on-surface-variant transition-transform ${
                    modelPickerOpen ? "rotate-180" : ""
                  }`}
                />
              </div>
            </button>

            {modelPickerOpen && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-surface-container border border-outline-variant/35 shadow-2xl z-30 p-1.5 space-y-1 max-h-[340px] overflow-y-auto no-scrollbar">
                {MODEL_OPTIONS.map((opt) => {
                  const selected = selectedAiModel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedAiModel(opt.id);
                        if (opt.id !== "custom") {
                          setModelPickerOpen(false);
                          showToast(`Model AI diubah ke ${opt.label}`);
                        }
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-start justify-between gap-2 ${
                        selected
                          ? "bg-primary-container/12 border border-primary-container/35"
                          : "hover:bg-surface-container-high border border-transparent"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-medium text-on-surface">
                            {opt.label}
                          </span>
                          <span
                            className={`font-mono-tabular text-[10px] ${getModelTextTone(
                              opt.id
                            )}`}
                          >
                            {opt.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-on-surface-variant leading-snug mt-0.5">
                          {opt.desc}
                        </p>
                      </div>
                      {selected && <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />}
                    </button>
                  );
                })}

                {selectedAiModel === "custom" && (
                  <div className="p-2 pt-1.5 border-t border-outline-variant/20 space-y-1.5">
                    <label className="block text-[11px] text-on-surface-variant">
                      Nama Model (contoh: claude-sonnet-4-20250514, gpt-4o, gemini-4-hydrogen)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={customAiModelName}
                        onChange={(e) => setCustomAiModelName(e.target.value)}
                        placeholder="gpt-4o / claude-sonnet-4-20250514"
                        className="flex-1 min-w-0 rounded-lg bg-surface-container-lowest border border-outline-variant/30 px-2.5 py-1 text-[12px] text-on-surface focus:outline-none focus:border-primary-container"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setModelPickerOpen(false);
                          showToast(
                            `Model kustom disetel: ${customAiModelName.trim() || "default"}`
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-primary-container text-on-primary-fixed text-[11px] font-semibold shrink-0"
                      >
                        Pakai
                      </button>
                    </div>
                    {!serverCapabilities.hasCustomEndpoint && (
                      <p className="text-[10px] text-on-surface-variant/80 leading-snug">
                        Otomatis merutekan awalan <span className="font-mono-tabular">claude-</span>,{" "}
                        <span className="font-mono-tabular">gpt-</span>,{" "}
                        <span className="font-mono-tabular">gemini-</span>, atau endpoint{" "}
                        <span className="font-mono-tabular">CUSTOM_AI_BASE_URL</span> di server.
                      </p>
                    )}
                  </div>
                )}

                {(!serverCapabilities.hasGeminiKey ||
                  !serverCapabilities.hasAnthropicKey ||
                  !serverCapabilities.hasOpenAiKey) && (
                  <p className="px-2.5 py-1 text-[10px] text-on-surface-variant/80">
                    Mode <span className="text-secondary font-medium">SylaAI Gratis</span> aktif langsung; model eksternal memakai API key server di Secrets.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Quick Prompt Action Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {QUICK_PROMPTS.map((prompt, idx) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className={`shrink-0 px-2.5 py-1 rounded-lg bg-surface-container-high border border-outline-variant/25 text-[11px] font-medium transition-colors ${
                  idx === 0
                    ? "text-on-surface hover:border-primary-container/50"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation Stream */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto no-scrollbar px-4 py-3.5 space-y-3"
        >
          {agentMessages.map((msg) => {
            if (msg.sender === "user") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[88%] rounded-xl rounded-tr-xs bg-surface-container-high border border-outline-variant/25 px-3.5 py-2.5 text-[13px] text-on-surface">
                    {msg.text}
                  </div>
                </div>
              );
            }

            if (msg.sender === "checkin") {
              return (
                <div
                  key={msg.id}
                  className="rounded-2xl bg-surface-container border border-outline-variant/25 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-tertiary" />
                    <span className="font-mono-tabular text-[12px] text-tertiary">
                      {msg.timestamp || "Evening Check-In • 21:15"}
                    </span>
                  </div>
                  <p className="text-[13px] text-on-surface">{msg.text}</p>
                  {msg.checkInResolved ? (
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-mono-tabular text-secondary">
                      <Check className="w-3.5 h-3.5" />
                      {msg.checkInResolved === "scheduled"
                        ? "Dijadwalkan ke besok 19:00"
                        : "Dibiarkan sesuai jadwal"}
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => resolveCheckIn(msg.id, "scheduled")}
                        className="px-3.5 py-1.5 rounded-lg bg-surface-container-high border border-primary-container/40 text-primary text-[12px] font-medium hover:bg-primary-container/15 active:scale-95 transition-all"
                      >
                        Ya, Jadwalkan
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveCheckIn(msg.id, "dismissed")}
                        className="px-3.5 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-on-surface-variant text-[12px] font-medium hover:text-on-surface active:scale-95 transition-all"
                      >
                        Biarkan
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            const isErrorMsg = msg.id.startsWith("msg-err-");

            return (
              <div key={msg.id} className="space-y-2.5">
                {msg.text && (
                  <div className="rounded-xl rounded-tl-xs bg-surface-container border border-outline-variant/25 px-3.5 py-2.5 space-y-2">
                    <p className="text-[13px] text-on-surface">{msg.text}</p>
                    <div className="flex items-center justify-between gap-2">
                      {msg.modelLabel && (
                        <span className="font-mono-tabular text-[10px] text-on-surface-variant">
                          {msg.modelLabel}
                        </span>
                      )}
                      {isErrorMsg && selectedAiModel !== "free-builtin" && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAiModel("free-builtin");
                            showToast("Beralih ke SylaAI Gratis (Bawaan)");
                          }}
                          className="text-[11px] font-medium text-secondary hover:underline"
                        >
                          Pakai SylaAI Gratis →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {msg.actionCard && (
                  <div className="rounded-2xl bg-surface-container border border-primary-container/35 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-primary-container" />
                        <span className="font-mono-tabular text-[12px] text-primary">
                          {msg.actionCard.title}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-primary-container/15 text-primary font-mono-tabular text-[11px]">
                        {msg.actionCard.courseBadge}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {msg.actionCard.changes.map((ch, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20"
                        >
                          {ch.actionType === "add" ? (
                            <PlusCircle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
                          ) : (
                            <CalendarClock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          )}
                          <span className="text-[12px] text-on-surface">
                            {ch.label} →{" "}
                            <strong
                              className={`font-medium ${
                                ch.actionType === "add" ? "text-tertiary" : "text-primary"
                              }`}
                            >
                              {ch.targetSchedule}
                            </strong>
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-secondary/10 border border-secondary/25">
                      <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
                      <span className="text-[12px] text-secondary font-medium">
                        {msg.actionCard.impactSummary}
                      </span>
                    </div>

                    {msg.actionCard.applied ? (
                      <div className="flex items-center justify-between pt-1 text-[12px] font-mono-tabular text-secondary">
                        <span className="flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          Diterapkan ke Radar &amp; Kalender
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("kalender");
                            setDrawerOpen(false);
                          }}
                          className="text-primary hover:underline"
                        >
                          Lihat Kalender →
                        </button>
                      </div>
                    ) : msg.actionCard.rejected ? (
                      <div className="text-[12px] font-mono-tabular text-on-surface-variant pt-1">
                        Usulan ditolak.
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            applyAgentActionCard(msg.id, msg.actionCard!.changes)
                          }
                          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-fixed text-[12px] font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Terapkan ke Radar &amp; GCal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("input");
                            setDrawerOpen(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-on-surface text-[12px] font-medium hover:border-outline/40 active:scale-95 transition-all"
                        >
                          Edit Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => rejectAgentActionCard(msg.id)}
                          className="px-3 py-1.5 rounded-lg bg-surface-container-high border border-outline-variant/25 text-on-surface-variant text-[12px] font-medium hover:text-error active:scale-95 transition-all"
                        >
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2 text-[12px] font-mono-tabular text-primary px-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {selectedAiModel === "free-builtin"
                  ? "SylaAI Gratis sedang menyusun jadwal..."
                  : "Menghubungi model AI..."}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Multimodal Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3.5 border-t border-outline-variant/20 bg-surface-container-low"
        >
          <div className="flex items-center gap-2 p-1 rounded-xl bg-surface-container-high border border-outline-variant/30 focus-within:border-primary-container/60 transition-colors">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tempel info WA atau tanya SylaAI..."
              className="flex-1 min-w-0 bg-transparent border-none focus:outline-none text-[13px] text-on-surface placeholder:text-on-surface-variant/60 px-2.5 py-1.5"
            />
            <button
              type="button"
              aria-label="Voice to Task"
              onClick={handleVoiceToTask}
              className={`h-8 px-2.5 rounded-lg bg-surface-container border flex items-center gap-1.5 text-primary-container hover:bg-primary-container/10 transition-colors ${
                isListening ? "border-primary-container ring-2 ring-primary-container/40" : "border-primary-container/30"
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="flex items-center gap-0.5 h-3">
                <span className="w-0.5 h-full rounded-full bg-primary-container eq-bar" />
                <span className="w-0.5 h-full rounded-full bg-primary-container eq-bar" />
                <span className="w-0.5 h-full rounded-full bg-primary-container eq-bar" />
                <span className="w-0.5 h-full rounded-full bg-primary-container eq-bar" />
              </span>
            </button>
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Kirim pesan"
              className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-fixed flex items-center justify-center shrink-0 active:scale-95 disabled:opacity-50 transition-transform"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
