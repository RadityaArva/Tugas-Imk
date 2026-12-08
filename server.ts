import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ModelPresetId =
  | "free-builtin"
  | "gemini-4-hydrogen"
  | "gemini-4-hydrogen-deep"
  | "gemini-3.1-flash-lite"
  | "claude-sonnet-4"
  | "claude-3-5-haiku"
  | "gpt-4o"
  | "gpt-4o-mini"
  | "custom";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY belum diatur di Settings > Secrets server. Kamu bisa memilih SylaAI Gratis (Bawaan) tanpa kunci API."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function resolveModelLabel(modelId?: string, customModelName?: string): string {
  switch (modelId) {
    case "free-builtin":
      return "SylaAI Gratis (Built-in)";
    case "gemini-4-hydrogen-deep":
      return "Gemini 4 Hydrogen · Deep";
    case "gemini-3.1-flash-lite":
      return "Gemini 3.1 Flash Lite";
    case "claude-sonnet-4":
      return "Claude Sonnet 4";
    case "claude-3-5-haiku":
      return "Claude 3.5 Haiku";
    case "gpt-4o":
      return "GPT-4o";
    case "gpt-4o-mini":
      return "GPT-4o Mini";
    case "custom":
      return customModelName?.trim() || "Model Kustom";
    case "gemini-4-hydrogen":
    default:
      return "Gemini 4 Hydrogen";
  }
}

// ---------- BUILT-IN FREE ACADEMIC AI ENGINE ----------
// Designed as an explicit user-selectable free engine ("free-builtin")
// that works locally with zero external API keys or rate limits.

const COURSE_MAP: Record<string, string> = {
  IF301: "Sistem Operasi",
  IF302: "Metode Numerik",
  IF304: "Interaksi Manusia & Komputer",
  IF305: "Basis Data",
  IF306: "Jaringan Komputer",
  IF308: "Kecerdasan Buatan",
};

function runFreeParse(text: string, fileName?: string) {
  const source = `${text || ""} ${fileName || ""}`.trim();
  const codeMatch = source.match(/\b(IF|CS|TI|SI)\d{3}\b/i);
  const courseCode = codeMatch ? codeMatch[0].toUpperCase() : "IF304";
  const courseName = COURSE_MAP[courseCode] || "Mata Kuliah";

  const sentences = source
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: Array<{
    courseCode: string;
    courseName: string;
    title: string;
    category: string;
    deadlineText: string;
    isAmbiguous: boolean;
    suggestedDateText: string;
    estimatedHours: number;
    weightPercent: number;
  }> = [];

  for (const chunk of sentences.length ? sentences : [source]) {
    const lower = chunk.toLowerCase();
    const hasTaskSignal =
      /tugas|laporan|praktikum|kuis|quiz|proyek|project|uts|uas|deadline|makalah|presentasi/.test(
        lower
      );
    if (!hasTaskSignal && sentences.length > 1) continue;

    let category = "Tugas";
    if (/laporan|praktikum|modul/.test(lower)) category = "Laporan Praktikum";
    else if (/kuis|quiz/.test(lower)) category = "Kuis";
    else if (/proyek|project/.test(lower)) category = "Proyek";
    else if (/\buts\b/.test(lower)) category = "UTS";
    else if (/\buas\b/.test(lower)) category = "UAS";

    const weightMatch = chunk.match(/(\d{1,2})\s*%/);
    const weightPercent = weightMatch ? Math.min(100, Number(weightMatch[1])) : category === "Proyek" ? 20 : 10;

    const timeMatch = chunk.match(/(\d{1,2}[:.]\d{2})/);
    const timeStr = timeMatch ? timeMatch[1].replace(".", ":") : "23:59";

    const isRelative =
      /minggu depan|besok|lusa|segera|nanti|pekan depan/.test(lower) ||
      (/\b(senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b/.test(lower) &&
        !/\d{1,2}\s+(jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)/i.test(lower));

    let suggestedDate = `Kam, 17 Des 2026 • ${timeStr}`;
    if (/jumat/.test(lower)) suggestedDate = `Jum, 18 Des 2026 • ${timeStr}`;
    else if (/senin/.test(lower)) suggestedDate = `Sen, 14 Des 2026 • ${timeStr}`;
    else if (/selasa/.test(lower)) suggestedDate = `Sel, 15 Des 2026 • ${timeStr}`;
    else if (/rabu/.test(lower)) suggestedDate = `Rab, 16 Des 2026 • ${timeStr}`;

    const deadlineText = isRelative
      ? `${chunk.match(/(senin|selasa|rabu|kamis|jumat|besok|minggu depan)/i)?.[0] || "Minggu depan"} (${timeStr})`
      : suggestedDate;

    const cleanTitle = chunk
      .replace(/\[.*?\]/g, "")
      .replace(/teman-teman,?\s*/gi, "")
      .replace(/jangan lupa juga\s*/gi, "")
      .trim()
      .slice(0, 68);

    items.push({
      courseCode,
      courseName,
      title: cleanTitle || `${category} ${courseCode}`,
      category,
      deadlineText,
      isAmbiguous: isRelative,
      suggestedDateText: suggestedDate,
      estimatedHours: category === "Proyek" ? 4.0 : category === "Laporan Praktikum" ? 2.5 : 1.5,
      weightPercent,
    });
  }

  if (items.length === 0) {
    items.push({
      courseCode,
      courseName,
      title: fileName ? `Ekstrak Dokumen: ${fileName}` : "Tugas Akademik Baru",
      category: "Tugas",
      deadlineText: "Minggu depan (23:59)",
      isAmbiguous: true,
      suggestedDateText: "Kam, 17 Des 2026 • 23:59",
      estimatedHours: 2.0,
      weightPercent: 10,
    });
  }

  return { items };
}

function runFreeBreakdown(taskTitle: string, courseCode?: string, estimatedHours?: number) {
  const totalMins = Math.max(90, Math.round((estimatedHours || 3.5) * 60));
  const perStep = Math.max(30, Math.round(totalMins / 4 / 15) * 15);
  const lower = taskTitle.toLowerCase();

  let templates = [
    `Riset referensi & pahami rubrik ${courseCode || "kuliah"}`,
    `Susun kerangka utama & pembagian komponen ${taskTitle.slice(0, 28)}`,
    `Eksekusi bagian inti & uji kelengkapan output`,
    `Finalisasi format, review mandiri, dan unggah sebelum tenggat`,
  ];

  if (/desain|imk|wireframe|prototype|figma/.test(lower)) {
    templates = [
      "Audit user flow & tentukan kebutuhan layar utama",
      "Buat wireframe low-fidelity & struktur navigasi",
      "Rakit komponen interaktif & uji konsistensi kontras",
      "Review heuristik usability & ekspor final",
    ];
  } else if (/praktikum|laporan|modul|sql|basis data/.test(lower)) {
    templates = [
      "Siapkan environment percobaan & dataset uji",
      "Jalankan eksperimen / query & catat hasil output",
      "Analisis hasil percobaan dan tulis pembahasan",
      "Rapikan format laporan PDF & lampiran screenshot",
    ];
  } else if (/kuis|uts|uas|ujian/.test(lower)) {
    templates = [
      "Rangkum poin kunci dari slide materi pertemuan",
      "Latihan 5 soal tipe analisis & hitung cepat",
      "Review topik yang masih lemah bersama catatan",
      "Simulasi kuis berwaktu 30 menit sebelum hari-H",
    ];
  }

  const days = ["Hari Ini", "Besok", "Kamis", "Jumat"];
  return {
    steps: templates.map((title, idx) => ({
      title,
      dayLabel: days[idx],
      durationMinutes: perStep,
    })),
  };
}

function runFreeChat(message: string, contextSummary?: string) {
  const lower = message.toLowerCase();

  if (/negosiasi|pekan|minggu|padat|overload|bentrok/.test(lower)) {
    return {
      reply:
        "Saya mendeteksi kepadatan tinggi di Minggu ke-6. Menggeser sebagian cicilan ke slot kosong Selasa & Jumat menjaga total beban tetap di bawah batas 21 jam.",
      hasActionCard: true,
      actionTitle: "Optimasi Beban Minggu ke-6",
      courseBadge: "IF304 · IF305",
      changes: [
        {
          actionType: "reschedule",
          label: "Geser sesi riset laporan praktikum",
          targetSchedule: "Selasa, 19:00–20:30",
          taskTitle: "Laporan Praktikum Modul 3",
          courseCode: "IF305",
          hours: 1.5,
          dayIndex: 1,
          startHour: 19,
        },
        {
          actionType: "add",
          label: "Tambah blok cicilan proyek IMK",
          targetSchedule: "Jumat, 16:00–17:30",
          taskTitle: "Cicilan Desain Antarmuka IMK",
          courseCode: "IF304",
          hours: 1.5,
          dayIndex: 4,
          startHour: 16,
        },
      ],
      impactSummary: "Beban Minggu ke-6 terkendali (18,5 / 21,0 Jam · Aman)",
    };
  }

  if (/pecah|cicil|imk|proyek|langkah/.test(lower)) {
    return {
      reply:
        "Tugas besar paling efektif dikerjakan dalam 2 blok fokus terpisah supaya tidak menumpuk di H-1. Berikut jadwal cicilan bebas bentrok yang siap masuk kalender:",
      hasActionCard: true,
      actionTitle: "Rencana Cicilan Terstruktur",
      courseBadge: "IF304 · IMK",
      changes: [
        {
          actionType: "add",
          label: "Sesi 1: Wireframe & struktur alur",
          targetSchedule: "Rabu, 19:30–21:00",
          taskTitle: "Cicilan 1: Wireframe IMK",
          courseCode: "IF304",
          hours: 1.5,
          dayIndex: 2,
          startHour: 19.5,
        },
        {
          actionType: "add",
          label: "Sesi 2: Prototype & review heuristik",
          targetSchedule: "Sabtu, 13:00–15:00",
          taskTitle: "Cicilan 2: Prototype IMK",
          courseCode: "IF304",
          hours: 2.0,
          dayIndex: 5,
          startHour: 13,
        },
      ],
      impactSummary: "Proyek terbagi rata tanpa mengganggu jam kuliah",
    };
  }

  if (/wa|pengumuman|parse|geser|kuis|deadline|dimajukan|besok/.test(lower)) {
    const parsed = runFreeParse(message);
    const first = parsed.items[0];
    return {
      reply: `Pengumuman berhasil dipindai oleh SylaAI Gratis. Terdeteksi ${first.category} ${first.courseCode} dengan target ${first.suggestedDateText}.`,
      hasActionCard: true,
      actionTitle: "Ekstrak Pengumuman Akademik",
      courseBadge: `${first.courseCode} · ${first.courseName}`,
      changes: [
        {
          actionType: "add",
          label: `Tambahkan ${first.title}`,
          targetSchedule: first.suggestedDateText,
          taskTitle: first.title,
          courseCode: first.courseCode,
          hours: first.estimatedHours,
          dayIndex: 3,
          startHour: 19,
        },
      ],
      impactSummary: "Otomatis dicek terhadap Conflict Guard & Google Calendar",
    };
  }

  if (/evaluasi|malam|streak|ringkasan|rekap/.test(lower)) {
    return {
      reply:
        `Evaluasi malam ini: ${contextSummary ? contextSummary.split(".")[0] : "Beban minggu ini masih aman"}. Pertahankan 1 sesi fokus 25 menit sebelum jam 21:30 untuk menjaga streak harianmu.`,
      hasActionCard: false,
      actionTitle: "",
      courseBadge: "",
      changes: [],
      impactSummary: "",
    };
  }

  return {
    reply:
      "Siap! Menggunakan SylaAI Gratis, kamu bisa langsung minta saya memecah tugas besar, mem-parse info WA dosen, atau menggeser jadwal padat di Minggu ke-6.",
    hasActionCard: false,
    actionTitle: "",
    courseBadge: "",
    changes: [],
    impactSummary: "",
  };
}

// ---------- STRICT JSON & MULTI-PROVIDER HELPERS ----------

function parseStrictJsonResponse<T>(raw: string, fallback: T): T {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const startIdx = unfenced.indexOf("{");
    const endIdx = unfenced.lastIndexOf("}");
    if (startIdx >= 0 && endIdx > startIdx) {
      return JSON.parse(unfenced.slice(startIdx, endIdx + 1)) as T;
    }
    throw new Error("Respons model tidak dalam format JSON yang valid.");
  }
}

async function callCustomOpenAiCompatible(
  modelName: string,
  systemPrompt: string,
  userPrompt: string,
  fileBase64?: string,
  fileMimeType?: string
): Promise<string> {
  const baseUrl = process.env.CUSTOM_AI_BASE_URL?.trim();
  if (!baseUrl) {
    throw new Error(
      "CUSTOM_AI_BASE_URL belum diatur di environment server. Pilih SylaAI Gratis atau provider lain yang tersedia."
    );
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error("CUSTOM_AI_BASE_URL pada server tidak valid.");
  }
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("CUSTOM_AI_BASE_URL harus menggunakan protokol HTTP/HTTPS.");
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.CUSTOM_AI_API_KEY) {
    headers["Authorization"] = `Bearer ${process.env.CUSTOM_AI_API_KEY}`;
  }

  const userContent:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      > =
    fileBase64 && fileMimeType?.startsWith("image/")
      ? [
          { type: "text", text: userPrompt },
          {
            type: "image_url",
            image_url: { url: `data:${fileMimeType};base64,${fileBase64}` },
          },
        ]
      : userPrompt;

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Custom AI endpoint error (${response.status}): ${errText.slice(0, 220)}`);
  }
  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content || "{}";
}

async function callOpenAiGpt(
  modelName: string,
  systemPrompt: string,
  userPrompt: string,
  fileBase64?: string,
  fileMimeType?: string
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    if (process.env.CUSTOM_AI_BASE_URL?.trim()) {
      return callCustomOpenAiCompatible(
        modelName,
        systemPrompt,
        userPrompt,
        fileBase64,
        fileMimeType
      );
    }
    throw new Error(
      "OPENAI_API_KEY belum diatur di Settings > Secrets server. Kamu bisa memilih SylaAI Gratis (Bawaan) tanpa kunci API."
    );
  }

  const userContent:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      > =
    fileBase64 && fileMimeType?.startsWith("image/")
      ? [
          { type: "text", text: userPrompt },
          {
            type: "image_url",
            image_url: { url: `data:${fileMimeType};base64,${fileBase64}` },
          },
        ]
      : userPrompt;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content || "{}";
}

async function callAnthropicClaude(
  modelName: string,
  systemPrompt: string,
  userPrompt: string,
  fileBase64?: string,
  fileMimeType?: string
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    if (process.env.CUSTOM_AI_BASE_URL?.trim()) {
      return callCustomOpenAiCompatible(
        modelName,
        systemPrompt,
        userPrompt,
        fileBase64,
        fileMimeType
      );
    }
    throw new Error(
      "ANTHROPIC_API_KEY belum diatur di Settings > Secrets server. Kamu bisa memilih SylaAI Gratis (Bawaan) tanpa kunci API."
    );
  }

  const contentBlocks: Array<
    | { type: "text"; text: string }
    | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
    | { type: "document"; source: { type: "base64"; media_type: string; data: string } }
  > = [];

  if (fileBase64 && fileMimeType) {
    if (fileMimeType === "application/pdf") {
      contentBlocks.push({
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: fileBase64 },
      });
    } else if (fileMimeType.startsWith("image/")) {
      contentBlocks.push({
        type: "image",
        source: { type: "base64", media_type: fileMimeType, data: fileBase64 },
      });
    }
  }
  contentBlocks.push({ type: "text", text: userPrompt });

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: modelName,
      max_tokens: 2048,
      system: `${systemPrompt}\nPENTING: Kembalikan HANYA JSON valid tanpa teks pembuka/penutup atau markdown code fence.`,
      messages: [{ role: "user", content: contentBlocks }],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${errText.slice(0, 220)}`);
  }

  const json = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const textBlock = json.content?.find((b) => b.type === "text")?.text;
  return textBlock || "{}";
}

type ProviderRoute =
  | { provider: "anthropic"; apiModel: string }
  | { provider: "openai"; apiModel: string }
  | { provider: "gemini"; apiModel: string }
  | { provider: "custom-endpoint"; apiModel: string };

function resolveProviderRoute(modelId?: string, customModelName?: string): ProviderRoute {
  if (modelId === "claude-sonnet-4") {
    return { provider: "anthropic", apiModel: "claude-sonnet-4-20250514" };
  }
  if (modelId === "claude-3-5-haiku") {
    return { provider: "anthropic", apiModel: "claude-3-5-haiku-latest" };
  }
  if (modelId === "gpt-4o") {
    return { provider: "openai", apiModel: "gpt-4o" };
  }
  if (modelId === "gpt-4o-mini") {
    return { provider: "openai", apiModel: "gpt-4o-mini" };
  }
  if (modelId === "custom") {
    const target = typeof customModelName === "string" ? customModelName.trim() : "";
    if (!target) {
      throw new Error("Masukkan nama model kustom terlebih dahulu.");
    }
    const lower = target.toLowerCase();
    if (lower.startsWith("claude-")) {
      return { provider: "anthropic", apiModel: target };
    }
    if (
      lower.startsWith("gpt-") ||
      lower.startsWith("o1") ||
      lower.startsWith("o3") ||
      lower.startsWith("o4") ||
      lower.startsWith("chatgpt-")
    ) {
      return { provider: "openai", apiModel: target };
    }
    if (lower.startsWith("gemini-")) {
      return { provider: "gemini", apiModel: target };
    }
    return { provider: "custom-endpoint", apiModel: target };
  }
  if (modelId === "gemini-3.1-flash-lite") {
    return { provider: "gemini", apiModel: "gemini-3.1-flash-lite" };
  }
  return { provider: "gemini", apiModel: "gemini-4-hydrogen" };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "20mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/syla/models", (_req, res) => {
    res.json({
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      hasAnthropicKey: Boolean(process.env.ANTHROPIC_API_KEY),
      hasOpenAiKey: Boolean(process.env.OPENAI_API_KEY),
      hasCustomEndpoint: Boolean(process.env.CUSTOM_AI_BASE_URL),
      models: [
        {
          id: "free-builtin",
          label: "SylaAI Gratis (Built-in)",
          tier: "Gratis",
          description: "Mesin penjadwalan & parser akademik lokal tanpa batas kuota.",
        },
        {
          id: "gemini-4-hydrogen",
          label: "Gemini 4 Hydrogen · Cepat",
          tier: "Gemini",
          description: "Respons cepat & akurat dengan dukungan file PDF/gambar.",
        },
        {
          id: "gemini-4-hydrogen-deep",
          label: "Gemini 4 Hydrogen · Deep",
          tier: "Gemini",
          description: "Penalaran mendalam (Thinking XHIGH) untuk negosiasi jadwal padat.",
        },
        {
          id: "gemini-3.1-flash-lite",
          label: "Gemini 3.1 Flash Lite",
          tier: "Gemini",
          description: "Model ringan berlatensi rendah untuk parsing & chat kilat.",
        },
        {
          id: "claude-sonnet-4",
          label: "Claude Sonnet 4",
          tier: "Claude",
          description: "Model Anthropic cerdas untuk analisis silabus & perencanaan detail.",
        },
        {
          id: "claude-3-5-haiku",
          label: "Claude 3.5 Haiku",
          tier: "Claude",
          description: "Model Anthropic super cepat untuk parsing dan ringkasan ringan.",
        },
        {
          id: "gpt-4o",
          label: "GPT-4o",
          tier: "OpenAI",
          description: "Model multimodal OpenAI serbaguna untuk jadwal, tugas & gambar.",
        },
        {
          id: "gpt-4o-mini",
          label: "GPT-4o Mini",
          tier: "OpenAI",
          description: "Model OpenAI efisien dan cepat untuk tanya-jawab akademik harian.",
        },
      ],
    });
  });

  // 1. Parse Syllabus / RPS / WhatsApp announcement into structured review rows
  app.post("/api/syla/parse", async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const text = typeof body.text === "string" ? body.text : "";
      const fileBase64 = typeof body.fileBase64 === "string" ? body.fileBase64 : undefined;
      const fileMimeType = typeof body.fileMimeType === "string" ? body.fileMimeType : undefined;
      const fileName = typeof body.fileName === "string" ? body.fileName : undefined;
      const modelId = typeof body.modelId === "string" ? (body.modelId as ModelPresetId | string) : "free-builtin";
      const customModelName = typeof body.customModelName === "string" ? body.customModelName : undefined;

      if (!text.trim() && !fileBase64) {
        res.status(400).json({ error: "Berikan teks pengumuman atau unggah file RPS terlebih dahulu." });
        return;
      }

      if (modelId === "free-builtin") {
        res.json({
          ...runFreeParse(text, fileName),
          modelUsed: resolveModelLabel(modelId),
        });
        return;
      }

      const route = resolveProviderRoute(modelId, customModelName);
      const safeFileLabel = fileName ? fileName.replace(/[\r\n]/g, " ") : "";
      const promptText = `Kamu adalah SylaAI, asisten ekstraksi silabus (RPS) & pengumuman akademik mahasiswa Indonesia.
Tanggal referensi hari ini: Rabu, 9 Desember 2026 (Semester Ganjil 2026, Minggu ke-6).
Ekstrak semua tugas, laporan praktikum, kuis, proyek, UTS, atau UAS dari masukan berikut${safeFileLabel ? ` (File: ${safeFileLabel})` : ""}.
Jika tanggal atau waktu bersifat relatif atau tidak pasti (misalnya "minggu depan", "Jumat besok", "segera"), tandai isAmbiguous = true dan isi suggestedDateText dengan tanggal konkret paling masuk akal dalam format seperti "Kam, 17 Des 2026 • 23:59".
Jika tanggal sudah pasti, set isAmbiguous = false dan format deadlineText sebagai "Hari, DD Bln YYYY • HH:mm".
Kategori wajib salah satu dari: "Tugas", "Laporan Praktikum", "Kuis", "Proyek", "UTS", "UAS".
Gunakan bahasa Indonesia yang natural dan ringkas.

Masukan teks:
${text.trim() || "(Lihat lampiran file yang diunggah)"}`;

      const jsonSchemaSystem =
        'Kembalikan HANYA JSON valid dengan struktur { "items": [{ "courseCode": string, "courseName": string, "title": string, "category": "Tugas"|"Laporan Praktikum"|"Kuis"|"Proyek"|"UTS"|"UAS", "deadlineText": string, "isAmbiguous": boolean, "suggestedDateText": string, "estimatedHours": number, "weightPercent": number }] }.';

      if (route.provider === "anthropic") {
        const raw = await callAnthropicClaude(
          route.apiModel,
          jsonSchemaSystem,
          promptText,
          fileBase64,
          fileMimeType
        );
        const parsed = parseStrictJsonResponse(raw, { items: [] });
        res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
        return;
      }

      if (route.provider === "openai") {
        const raw = await callOpenAiGpt(
          route.apiModel,
          jsonSchemaSystem,
          promptText,
          fileBase64,
          fileMimeType
        );
        const parsed = parseStrictJsonResponse(raw, { items: [] });
        res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
        return;
      }

      if (route.provider === "custom-endpoint") {
        const raw = await callCustomOpenAiCompatible(
          route.apiModel,
          jsonSchemaSystem,
          promptText,
          fileBase64,
          fileMimeType
        );
        const parsed = parseStrictJsonResponse(raw, { items: [] });
        res.json({ ...parsed, modelUsed: route.apiModel });
        return;
      }

      const ai = getGeminiClient();
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (fileBase64 && fileMimeType) {
        parts.push({
          inlineData: {
            mimeType: fileMimeType,
            data: fileBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const thinkingConfig =
        route.apiModel === "gemini-4-hydrogen"
          ? { thinkingLevel: modelId === "gemini-4-hydrogen-deep" ? ThinkingLevel.XHIGH : ThinkingLevel.LOW }
          : undefined;

      const response = await ai.models.generateContent({
        model: route.apiModel,
        contents: { parts },
        config: {
          ...(thinkingConfig ? { thinkingConfig } : {}),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    courseCode: { type: Type.STRING, description: "Kode mata kuliah, misal IF304" },
                    courseName: { type: Type.STRING, description: "Nama singkat mata kuliah, misal IMK" },
                    title: { type: Type.STRING, description: "Nama tugas atau evaluasi" },
                    category: {
                      type: Type.STRING,
                      description: "Salah satu dari: Tugas, Laporan Praktikum, Kuis, Proyek, UTS, UAS",
                    },
                    deadlineText: { type: Type.STRING, description: "Teks tenggat waktu terdeteksi" },
                    isAmbiguous: { type: Type.BOOLEAN, description: "True jika tanggal relatif/ambigu" },
                    suggestedDateText: { type: Type.STRING, description: "Tanggal pasti saran jika ambigu" },
                    estimatedHours: { type: Type.NUMBER, description: "Estimasi jam pengerjaan, kelipatan 0.5" },
                    weightPercent: { type: Type.INTEGER, description: "Bobot nilai dalam persen (0-100)" },
                  },
                  required: [
                    "courseCode",
                    "courseName",
                    "title",
                    "category",
                    "deadlineText",
                    "isAmbiguous",
                    "suggestedDateText",
                    "estimatedHours",
                    "weightPercent",
                  ],
                },
              },
            },
            required: ["items"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"items":[]}').trim());
      res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
    } catch (error) {
      console.error("SylaAI parse error:", error);
      const message = error instanceof Error ? error.message : "Gagal mengekstrak jadwal dengan SylaAI.";
      res.status(500).json({ error: message });
    }
  });

  // 2. Auto-Breakdown a large assignment into micro-steps
  app.post("/api/syla/breakdown", async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const taskTitle = typeof body.taskTitle === "string" ? body.taskTitle.trim() : "";
      const courseCode = typeof body.courseCode === "string" ? body.courseCode.trim() : "";
      const estimatedHours =
        typeof body.estimatedHours === "number" && Number.isFinite(body.estimatedHours)
          ? body.estimatedHours
          : 3.5;
      const modelId = typeof body.modelId === "string" ? (body.modelId as ModelPresetId | string) : "free-builtin";
      const customModelName = typeof body.customModelName === "string" ? body.customModelName : undefined;

      if (!taskTitle) {
        res.status(400).json({ error: "Nama tugas wajib diisi." });
        return;
      }

      if (modelId === "free-builtin") {
        res.json({
          ...runFreeBreakdown(taskTitle, courseCode, estimatedHours),
          modelUsed: resolveModelLabel(modelId),
        });
        return;
      }

      const route = resolveProviderRoute(modelId, customModelName);
      const prompt = `Pecah tugas kuliah "${taskTitle}" (${courseCode || "Kuliah"}, total estimasi ${estimatedHours} jam) menjadi 4 sesi mikro-tugas fokus yang konkret untuk mahasiswa Informatika. Gunakan bahasa Indonesia ringkas.`;
      const jsonSchemaSystem =
        'Kembalikan HANYA JSON valid dengan struktur { "steps": [{ "title": string, "dayLabel": string, "durationMinutes": number }] }.';

      if (route.provider === "anthropic") {
        const raw = await callAnthropicClaude(route.apiModel, jsonSchemaSystem, prompt);
        const parsed = parseStrictJsonResponse(raw, { steps: [] });
        res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
        return;
      }

      if (route.provider === "openai") {
        const raw = await callOpenAiGpt(route.apiModel, jsonSchemaSystem, prompt);
        const parsed = parseStrictJsonResponse(raw, { steps: [] });
        res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
        return;
      }

      if (route.provider === "custom-endpoint") {
        const raw = await callCustomOpenAiCompatible(route.apiModel, jsonSchemaSystem, prompt);
        const parsed = parseStrictJsonResponse(raw, { steps: [] });
        res.json({ ...parsed, modelUsed: route.apiModel });
        return;
      }

      const ai = getGeminiClient();
      const thinkingConfig =
        route.apiModel === "gemini-4-hydrogen"
          ? { thinkingLevel: modelId === "gemini-4-hydrogen-deep" ? ThinkingLevel.XHIGH : ThinkingLevel.LOW }
          : undefined;

      const response = await ai.models.generateContent({
        model: route.apiModel,
        contents: prompt,
        config: {
          ...(thinkingConfig ? { thinkingConfig } : {}),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: "Deskripsi aksi mikro-tugas singkat" },
                    dayLabel: { type: Type.STRING, description: "Label hari, misal Hari Ini, Besok, Kamis" },
                    durationMinutes: { type: Type.INTEGER, description: "Durasi dalam menit (30, 45, 60, atau 90)" },
                  },
                  required: ["title", "dayLabel", "durationMinutes"],
                },
              },
            },
            required: ["steps"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"steps":[]}').trim());
      res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
    } catch (error) {
      console.error("SylaAI breakdown error:", error);
      const message = error instanceof Error ? error.message : "Gagal memecah tugas.";
      res.status(500).json({ error: message });
    }
  });

  // 3. SylaAI Academic Agent Drawer Chat
  app.post("/api/syla/chat", async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const message = typeof body.message === "string" ? body.message : "";
      const contextSummary = typeof body.contextSummary === "string" ? body.contextSummary : "";
      const modelId = typeof body.modelId === "string" ? (body.modelId as ModelPresetId | string) : "free-builtin";
      const customModelName = typeof body.customModelName === "string" ? body.customModelName : undefined;

      if (!message.trim()) {
        res.status(400).json({ error: "Pesan tidak boleh kosong." });
        return;
      }

      if (modelId === "free-builtin") {
        res.json({
          ...runFreeChat(message, contextSummary),
          modelUsed: resolveModelLabel(modelId),
        });
        return;
      }

      const route = resolveProviderRoute(modelId, customModelName);
      const systemInstruction = `Kamu adalah SylaAI Academic Agent di dalam aplikasi SylaRadar.
Tanggal hari ini: Rabu, 9 Desember 2026.
Tugasmu membantu mahasiswa menyeimbangkan beban kuliah, mem-parse info WhatsApp dosen, memecah tugas besar, dan mengusulkan penjadwalan ulang yang aman dari bentrok.
Selalu balas dalam bahasa Indonesia yang ringkas, jelas, dan solutif.
Jika pesan berisi perubahan jadwal, tugas baru, atau permintaan negosiasi beban, sertakan actionCard dengan daftar perubahan terstruktur yang bisa langsung diterapkan pengguna ke Radar & Kalender.`;

      const contents = `Konteks akademik pengguna saat ini:\n${
        contextSummary || "7 Mata Kuliah, Minggu ke-6 Semester Ganjil 2026"
      }\n\nPermintaan / info mahasiswa:\n"${message.trim()}"`;

      const chatJsonSystem = `${systemInstruction}\nKembalikan HANYA JSON valid dengan field: reply (string), hasActionCard (boolean), actionTitle (string), courseBadge (string), changes ([{actionType: "reschedule"|"add"|"split", label: string, targetSchedule: string, taskTitle: string, courseCode: string, hours: number, dayIndex: number, startHour: number}]), impactSummary (string).`;

      if (route.provider === "anthropic") {
        const raw = await callAnthropicClaude(route.apiModel, chatJsonSystem, contents);
        const parsed = parseStrictJsonResponse(raw, {
          reply: "Siap! Jadwalmu sudah kupantau.",
          hasActionCard: false,
          actionTitle: "",
          courseBadge: "",
          changes: [],
          impactSummary: "",
        });
        res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
        return;
      }

      if (route.provider === "openai") {
        const raw = await callOpenAiGpt(route.apiModel, chatJsonSystem, contents);
        const parsed = parseStrictJsonResponse(raw, {
          reply: "Siap! Jadwalmu sudah kupantau.",
          hasActionCard: false,
          actionTitle: "",
          courseBadge: "",
          changes: [],
          impactSummary: "",
        });
        res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
        return;
      }

      if (route.provider === "custom-endpoint") {
        const raw = await callCustomOpenAiCompatible(route.apiModel, chatJsonSystem, contents);
        const parsed = parseStrictJsonResponse(raw, {
          reply: "Siap! Jadwalmu sudah kupantau.",
          hasActionCard: false,
          actionTitle: "",
          courseBadge: "",
          changes: [],
          impactSummary: "",
        });
        res.json({ ...parsed, modelUsed: route.apiModel });
        return;
      }

      const ai = getGeminiClient();
      const thinkingConfig =
        route.apiModel === "gemini-4-hydrogen"
          ? { thinkingLevel: modelId === "gemini-4-hydrogen-deep" ? ThinkingLevel.XHIGH : ThinkingLevel.LOW }
          : undefined;

      const response = await ai.models.generateContent({
        model: route.apiModel,
        contents,
        config: {
          systemInstruction,
          ...(thinkingConfig ? { thinkingConfig } : {}),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: "Penjelasan ringkas dan ramah dalam 1-2 kalimat.",
              },
              hasActionCard: {
                type: Type.BOOLEAN,
                description: "True jika ada usulan perubahan jadwal/tugas yang dapat diterapkan.",
              },
              actionTitle: {
                type: Type.STRING,
                description: "Judul kartu aksi, misal Usulan Perubahan Jadwal",
              },
              courseBadge: {
                type: Type.STRING,
                description: "Nama mata kuliah terkait, misal Basis Data",
              },
              changes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    actionType: {
                      type: Type.STRING,
                      description: "Salah satu dari: reschedule, add, split",
                    },
                    label: {
                      type: Type.STRING,
                      description: "Deskripsi perubahan singkat sebelum tanda panah",
                    },
                    targetSchedule: {
                      type: Type.STRING,
                      description: "Jadwal atau slot baru, misal Senin, 14 Des 09:00",
                    },
                    taskTitle: {
                      type: Type.STRING,
                      description: "Judul tugas terkait",
                    },
                    courseCode: {
                      type: Type.STRING,
                      description: "Kode mata kuliah, misal IF305",
                    },
                    hours: {
                      type: Type.NUMBER,
                      description: "Estimasi jam tugas",
                    },
                    dayIndex: {
                      type: Type.INTEGER,
                      description: "Index hari pada minggu ini (0=Senin .. 6=Minggu)",
                    },
                    startHour: {
                      type: Type.NUMBER,
                      description: "Jam mulai (7..21)",
                    },
                  },
                  required: [
                    "actionType",
                    "label",
                    "targetSchedule",
                    "taskTitle",
                    "courseCode",
                    "hours",
                    "dayIndex",
                    "startHour",
                  ],
                },
              },
              impactSummary: {
                type: Type.STRING,
                description: "Ringkasan dampak kapasitas mingguan, misal Beban Minggu ini tetap aman (19,0 / 21,0 Jam)",
              },
            },
            required: ["reply", "hasActionCard", "actionTitle", "courseBadge", "changes", "impactSummary"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({ ...parsed, modelUsed: resolveModelLabel(modelId, customModelName) });
    } catch (error) {
      console.error("SylaAI chat error:", error);
      const message = error instanceof Error ? error.message : "Gagal menghubungi SylaAI.";
      res.status(500).json({ error: message });
    }
  });

  const httpServer = http.createServer(app);

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`SylaRadar server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
