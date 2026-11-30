"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navbar, Footer } from "@/components/chrome";
import RequireAuth from "@/components/require-auth";
import { NextStepFooter } from "@/components/journey-stepper";
import {
  Badge,
  Btn,
  BtnLink,
  Callout,
  Container,
  PageHeader,
  PercentBar,
  Select,
  StatusDot,
  Textarea,
  Toggle,
  cx,
} from "@/components/ui";
import { AccuracyBarChart, DonutMetricChart, ScoreLineChart } from "@/components/analytics-charts";
import {
  IconArrow,
  IconAward,
  IconChart,
  IconCheck,
  IconDownload,
  IconInfo,
  IconPulse,
  IconShield,
  IconWarning,
} from "@/components/icons";
import { useAuth, useLearningAnalytics, useProg } from "@/lib/store";
import {
  buildSampleStudentAnalytics,
  computeAnalytics,
  formatDuration,
  SAMPLE_CLASS_COHORT,
  type ConceptDiagnostic,
} from "@/lib/analytics";
import {
  loadStudentRoster,
  summarizeClassRoster,
  type StudentRosterRecord,
} from "@/lib/teacher-roster";
import { CONCEPT_META, TOPOLOGI, type ConceptKey } from "@/lib/data";
import { TOPO_KEYS, topoPercent } from "@/lib/progression";
import { toast } from "@/lib/toast";

const SAMPLE_PROGRESS_DONE: Record<string, boolean> = {
  "materi-bus": true,
  "praktik-bus": true,
  "simulasi-bus": true,
  "materi-ring": true,
  "praktik-ring": true,
  "simulasi-ring": true,
  "materi-star": true,
  "praktik-star": true,
  "simulasi-star": true,
};

function interpretConcept(c: ConceptDiagnostic): {
  status: string;
  tone: "green" | "amber" | "red" | "neutral";
  explanation: string;
  actionLabel: string;
  href: string;
} {
  const meta = CONCEPT_META[c.concept];
  if (c.accuracy === null && c.practiceRejects === 0) {
    return {
      status: "Belum diuji",
      tone: "neutral",
      explanation: `Belum ada data evaluasi atau praktik untuk ${meta.label}.`,
      actionLabel: `Buka materi ${meta.short}`,
      href: meta.materiHref,
    };
  }
  if (c.accuracy !== null && c.accuracy < 60) {
    return {
      status: "Perlu penguatan",
      tone: "red",
      explanation:
        c.practiceRejects > 0
          ? `Akurasi kuis ${c.accuracy}% disertai ${c.practiceRejects}× tolakan kabel — menunjukkan miskonsepsi aturan arsitektur ${meta.short}.`
          : `Akurasi kuis baru ${c.accuracy}% (${c.correct}/${c.answered} soal benar). Disarankan latihan adaptif terfokus.`,
      actionLabel: `Latihan adaptif ${meta.short}`,
      href: `/kuis?mode=adaptive&focus=${c.concept}`,
    };
  }
  if (c.accuracy !== null && c.accuracy < 80) {
    return {
      status: "Berkembang",
      tone: "amber",
      explanation: `Pemahaman ${meta.short} mulai terbentuk (${c.accuracy}%), tetapi masih ada celah pada skenario gangguan atau perbandingan.`,
      actionLabel: `Uji di Sandbox ${meta.short}`,
      href: meta.sandboxHref,
    };
  }
  if (c.practiceRejects >= 3) {
    return {
      status: "Cek praktik fisik",
      tone: "amber",
      explanation: `Teori baik, namun tercatat ${c.practiceRejects}× tolakan sambungan saat praktik kabel ${meta.short}.`,
      actionLabel: `Ulang praktik ${meta.short}`,
      href: meta.sandboxHref,
    };
  }
  return {
    status: "Menguasai",
    tone: "green",
    explanation: `Konsep ${meta.short} sudah dikuasai dengan konsisten (${c.accuracy ?? 100}% akurasi).`,
    actionLabel: `Tinjau ${meta.short}`,
    href: meta.materiHref,
  };
}

export default function AnalitikPage() {
  const { user, isGuru } = useAuth();
  const prog = useProg();
  const { data, setTrackingConsent, resetAnalytics, addReflection, certification } =
    useLearningAnalytics();

  const [useSamplePreview, setUseSamplePreview] = useState(false);
  const [sectionTab, setSectionTab] = useState<"ringkasan" | "grafik" | "interpretasi" | "jejak">(
    "ringkasan",
  );
  const [traceFilter, setTraceFilter] = useState<"all" | "aktivitas" | "assessment" | "interaksi">(
    "all",
  );

  // Form refleksi mandiri langsung di Dashboard Analitik
  const [refTopic, setRefTopic] = useState<ConceptKey>("star");
  const [refText, setRefText] = useState("");
  const refleksiRef = useRef<HTMLDivElement | null>(null);

  function goToRefleksi() {
    setSectionTab("ringkasan");
    setTimeout(() => {
      refleksiRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("ref-text")?.focus();
    }, 60);
  }

  // Data kelas nyata untuk Mode Guru
  const [roster, setRoster] = useState<StudentRosterRecord[]>([]);
  const [rosterSource, setRosterSource] = useState<"demo" | "firebase">("demo");
  const [rosterLoading, setRosterLoading] = useState(false);
  const [guruTab, setGuruTab] = useState<"real" | "simulasi">("real");

  useEffect(() => {
    if (!isGuru) return;
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setRosterLoading(true);
      const res = await loadStudentRoster();
      if (!active) return;
      setRosterSource(res.source);
      if (res.ok) setRoster(res.records);
      setRosterLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isGuru]);

  const effectiveView: "siswa" | "guru" = isGuru ? "guru" : "siswa";

  const sampleData = useMemo(() => buildSampleStudentAnalytics(), []);
  const activeAnalytics = useSamplePreview ? sampleData : data;
  const activeProgress = useMemo(
    () =>
      useSamplePreview
        ? {
            activity: prog.activity,
            done: SAMPLE_PROGRESS_DONE,
            quizBest: 8,
            quizAttempts: 3,
          }
        : {
            activity: prog.activity,
            done: prog.done,
            quizBest: prog.quizBest,
            quizAttempts: prog.quizAttempts,
          },
    [useSamplePreview, prog.activity, prog.done, prog.quizBest, prog.quizAttempts],
  );

  const summary = useMemo(
    () => computeAnalytics(activeProgress, activeAnalytics),
    [activeProgress, activeAnalytics],
  );

  const classSummary = useMemo(() => summarizeClassRoster(roster), [roster]);

  const classConceptAccuracy = useMemo(() => {
    const concepts: ConceptKey[] = ["bus", "ring", "star", "troubleshooting"];
    return concepts.map((key) => {
      let answered = 0;
      let correct = 0;
      let rejects = 0;
      for (const r of roster) {
        const c = r.summary.concepts.find((x) => x.concept === key);
        if (c) {
          answered += c.answered;
          correct += c.correct;
          rejects += c.practiceRejects;
        }
      }
      return {
        concept: key,
        label: CONCEPT_META[key].label,
        value: answered > 0 ? Math.round((correct / answered) * 100) : null,
        meta:
          answered > 0
            ? `${correct}/${answered} jawaban${rejects > 0 ? ` · ${rejects} tolakan` : ""}`
            : rejects > 0
              ? `${rejects} tolakan praktik`
              : "Belum diuji",
      };
    });
  }, [roster]);

  const totalClassTimeSec = useMemo(
    () => roster.reduce((s, r) => s + r.summary.totalTimeOnTaskSec, 0),
    [roster],
  );

  const totalPracticeCorrect = useMemo(
    () =>
      TOPO_KEYS.reduce((s, t) => s + activeAnalytics.praktik[t].correctConnections, 0),
    [activeAnalytics],
  );

  const totalPracticeRejects = useMemo(
    () =>
      TOPO_KEYS.reduce((s, t) => s + activeAnalytics.praktik[t].rejectedConnections, 0),
    [activeAnalytics],
  );

  const totalPings = useMemo(
    () => TOPO_KEYS.reduce((s, t) => s + activeAnalytics.simulasi[t].pingRuns, 0),
    [activeAnalytics],
  );

  const filteredTraces = useMemo(() => {
    if (traceFilter === "all") return activeAnalytics.traces;
    return activeAnalytics.traces.filter((t) => t.category === traceFilter);
  }, [activeAnalytics.traces, traceFilter]);

  function handleSaveReflection() {
    if (refText.trim().length < 15) {
      toast("Tulis refleksi pemahaman minimal 15 karakter agar bermakna.", "error");
      return;
    }
    addReflection({
      context: `Refleksi Dashboard Analitik · ${CONCEPT_META[refTopic].short}`,
      topo: refTopic === "troubleshooting" ? undefined : refTopic,
      text: refText,
      source: "kuis-refleksi",
    });
    setRefText("");
    toast("Refleksi tersimpan & terekam di Log Aktivitas Learning Analytics!", "ok");
  }

  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      student: { name: user?.name ?? "Siswa", kelas: user?.kelas ?? "XI" },
      progress: activeProgress,
      analytics: activeAnalytics,
      summary: {
        completionRate: summary.completionRate,
        masteryRate: summary.masteryRate,
        averageQuizScore: summary.averageQuizScore,
        scoreGain: summary.scoreGain,
        weakestConcept: summary.weakestConcept?.label ?? null,
        predictiveLevel: summary.predictive.level,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `learning-analytics-${(user?.name ?? "siswa").toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Data Learning Analytics berhasil diunduh (JSON).", "ok");
  }

  return (
    <RequireAuth>
      <div className="bg-canvas">
        <Navbar />
        <main id="konten-utama">
          <Container width="page" className="py-10">
            <PageHeader
              chapter={
                isGuru
                  ? "Analitik Kelas · Merekam, Menampilkan & Menginterpretasikan"
                  : "Learning Analytics · Merekam, Menampilkan & Menginterpretasikan"
              }
              title={isGuru ? "Analitik Kelas & Diagnosis Soal" : "Dashboard Learning Analytics"}
              lead={
                isGuru
                  ? "Pantau rekaman aktivitas belajar seluruh murid, visualisasikan penguasaan konsep dan soal tersulit, serta interpretasikan pola belajar untuk keputusan pendampingan."
                  : "Sistem merekam aktivitas belajarmu secara otomatis, menampilkannya dalam grafik yang mudah dibaca, dan menginterpretasikan langkah perbaikan terbaik."
              }
              meta={
                isGuru ? (
                  <span className="inline-flex items-center gap-3">
                    <StatusDot
                      tone="green"
                      label={
                        rosterSource === "firebase"
                          ? `Firestore Live (${roster.length} murid)`
                          : `Mode Demo (${roster.length} murid)`
                      }
                    />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-3">
                    <StatusDot
                      tone={data.trackingConsent ? "green" : "amber"}
                      label={data.trackingConsent ? "Perekaman aktif" : "Perekaman dijeda"}
                    />
                    <span className="text-signal-bright">
                      {activeAnalytics.traces.length} aktivitas terekam
                    </span>
                  </span>
                )
              }
            >
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {isGuru ? (
                    <>
                      <Badge tone="amber">Konsol Analitik Pendidik</Badge>
                      <BtnLink href="/guru" tone="primary" size="sm">
                        Buka Dashboard &amp; Feedback Murid <IconArrow size={13} />
                      </BtnLink>
                    </>
                  ) : (
                    <Badge tone="neutral">
                      <IconShield size={12} /> Privasi: Hanya data belajarmu sendiri
                    </Badge>
                  )}
                </div>

                {effectiveView === "siswa" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Btn
                      tone={useSamplePreview ? "signal" : "primary"}
                      size="sm"
                      onClick={() => setUseSamplePreview((v) => !v)}
                    >
                      <IconPulse size={14} />
                      {useSamplePreview ? "Kembali ke data aslimu" : "Coba Pratinjau Data Contoh"}
                    </Btn>
                    <Btn tone="ghost" size="sm" onClick={exportJson}>
                      <IconDownload size={14} /> Ekspor JSON
                    </Btn>
                  </div>
                )}
              </div>
            </PageHeader>

            {effectiveView === "siswa" ? (
              <div className="mt-6 space-y-6">
                {useSamplePreview ? (
                  <Callout tone="warn" label="Mode pratinjau contoh aktif">
                    Kamu sedang melihat simulasi jejak belajar lengkap (Pre-Test → Praktik Kabel →
                    Sandbox → Refleksi → Post-Test) untuk mendemonstrasikan perekaman, visualisasi,
                    dan interpretasi Learning Analytics. Data aslimu tidak berubah.
                  </Callout>
                ) : summary.totalQuizAttempts === 0 ? (
                  <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-signal/40 bg-signal-tint/50 p-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-display text-body font-semibold text-ink">
                        Belum ada data kuis — mau langsung lihat dashboard analitik terisi penuh?
                      </p>
                      <p className="mt-1 text-caption text-ink-2">
                        Klik <strong>Lihat Contoh Data Lengkap</strong> untuk langsung melihat
                        rekaman aktivitas, 5 grafik visualisasi, dan interpretasi 4 tingkat.
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Btn tone="primary" size="sm" onClick={() => setUseSamplePreview(true)}>
                        <IconPulse size={14} /> Lihat Contoh Data Lengkap
                      </Btn>
                      <BtnLink href="/kuis?mode=pretest" tone="ghost" size="sm">
                        Mulai Pre-Test
                      </BtnLink>
                    </div>
                  </div>
                ) : null}

                {/* ========================================================= */}
                {/* 3 PILAR FUNGSI: MEREKAM · MENAMPILKAN · MENGINTERPRETASI  */}
                {/* ========================================================= */}
                <section
                  aria-label="Tiga fungsi utama Learning Analytics"
                  className="grid gap-3 md:grid-cols-3"
                >
                  {(
                    [
                      [
                        "1. Merekam Aktivitas",
                        `${activeAnalytics.traces.length} jejak · ${formatDuration(summary.totalTimeOnTaskSec)}`,
                        "Otomatis mencatat sesi, waktu baca materi, sambungan kabel, uji Sandbox, kuis, & refleksi.",
                        "jejak",
                      ],
                      [
                        "2. Menampilkan Visual",
                        `Progres ${summary.completionRate}% · Mastery ${summary.masteryRate ?? 0}%`,
                        "Menyajikan tren Pre→Post, akurasi 4 konsep, dan analisis 10 butir soal secara visual.",
                        "grafik",
                      ],
                    [
                      "3. Menginterpretasikan",
                      summary.weakestConcept
                        ? `Fokus: ${summary.weakestConcept.label}`
                        : summary.predictive.label,
                      "Mengubah data menjadi diagnosis kesalahan, peringatan dini etis, & saran langkah belajar.",
                      "interpretasi",
                    ],
                  ] as const).map(([title, stat, desc, targetTab]) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => setSectionTab(targetTab)}
                      className={cx(
                        "cursor-pointer rounded-lg border p-4 text-left transition-colors",
                        sectionTab === targetTab
                          ? "border-signal bg-signal-tint/50"
                          : "border-border bg-surface hover:border-border-2",
                      )}
                    >
                      <p className="font-display text-caption font-semibold text-signal-bright">
                        {title}
                      </p>
                      <p className="mt-1 font-mono text-caption font-semibold text-ink">{stat}</p>
                      <p className="mt-1 text-micro leading-relaxed text-ink-3">{desc}</p>
                    </button>
                  ))}
                </section>

                {/* ========================================================= */}
                {/* KARTU FEEDBACK & INTERPRETASI UTAMA (LANGSUNG TERLIHAT)   */}
                {/* ========================================================= */}
                <section
                  aria-label="Feedback dan interpretasi utama"
                  className="rounded-lg border-2 border-signal/45 bg-surface p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="blue">Feedback &amp; Interpretasi Otomatis</Badge>
                        <Badge
                          tone={
                            summary.predictive.level === "rendah"
                              ? "green"
                              : summary.predictive.level === "sedang"
                                ? "amber"
                                : "red"
                          }
                        >
                          {summary.predictive.label}
                        </Badge>
                        {summary.weakestConcept && (
                          <Badge tone="amber">
                            Konsep terlemah: {summary.weakestConcept.label}
                          </Badge>
                        )}
                      </div>
                      <h2 className="font-display text-title text-ink">
                        {summary.recommendations[0]?.title ??
                          "Pertahankan ritme belajarmu hingga tuntas"}
                      </h2>
                      <p className="max-w-3xl text-caption leading-relaxed text-ink-2">
                        {summary.recommendations[0]?.reason ?? summary.decisionPipeline.action}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {summary.recommendations[0] &&
                        (summary.recommendations[0].href === "/analitik" ||
                        summary.recommendations[0].id === "rec-refleksi" ? (
                          <Btn type="button" tone="primary" size="sm" onClick={goToRefleksi}>
                            {summary.recommendations[0].actionLabel} <IconArrow size={13} />
                          </Btn>
                        ) : (
                          <BtnLink href={summary.recommendations[0].href} tone="primary" size="sm">
                            {summary.recommendations[0].actionLabel} <IconArrow size={13} />
                          </BtnLink>
                        ))}
                      <Btn
                        type="button"
                        tone="signal"
                        size="sm"
                        onClick={() => setSectionTab("interpretasi")}
                      >
                        Lihat Diagnosis Lengkap
                      </Btn>
                    </div>
                  </div>
                </section>

                {/* ========================================================= */}
                {/* NAVIGASI 4 TAB ANALITIK                                   */}
                {/* ========================================================= */}
                <div
                  role="tablist"
                  aria-label="Bagian Dashboard Learning Analytics"
                  className="flex flex-wrap gap-2 border-b border-border pb-4"
                >
                  {(
                    [
                      ["ringkasan", "1. Ringkasan & Sumber Data"],
                      ["grafik", "2. Grafik & Analisis Soal"],
                      ["interpretasi", "3. Interpretasi & Rekomendasi"],
                      ["jejak", `4. Log Aktivitas (${activeAnalytics.traces.length}) & Privasi`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={sectionTab === key}
                      onClick={() => setSectionTab(key)}
                      className={cx(
                        "cursor-pointer rounded-md border px-3.5 py-2 text-caption font-medium transition-colors",
                        sectionTab === key
                          ? "border-signal bg-signal-tint text-signal-bright"
                          : "border-border bg-surface text-ink-2 hover:border-border-2 hover:text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* ========================================================= */}
                {/* TAB 1: RINGKASAN DESCRIPTIVE + 6 SUMBER REKAM + REFLEKSI  */}
                {/* ========================================================= */}
                {sectionTab === "ringkasan" && (
                  <section aria-labelledby="sec-descriptive" className="space-y-6">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 id="sec-descriptive" className="font-display text-head">
                          Ringkasan Progres &amp; Penguasaan (Descriptive)
                        </h2>
                        <p className="mt-1 text-caption text-ink-3">
                          Memisahkan tahap yang sudah dibuka (Progress) dengan penguasaan konsep
                          nyata (Mastery) agar bebas dari vanity metrics.
                        </p>
                      </div>
                      <Badge tone="blue">Metric relevan tujuan belajar</Badge>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-2">
                      <div className="rounded-lg border border-border bg-surface p-5">
                        <DonutMetricChart
                          value={summary.completionRate}
                          label="Progress Penyelesaian Tahap"
                          sublabel="Persentase modul, praktik kabel, dan simulasi yang sudah dituntaskan."
                          tone="signal"
                        />
                      </div>
                      <div className="rounded-lg border border-border bg-surface p-5">
                        <DonutMetricChart
                          value={summary.masteryRate ?? 0}
                          label="Indeks Penguasaan Konsep (Mastery)"
                          sublabel={
                            summary.masteryRate === null
                              ? "Belum terukur — selesaikan Pre-Test, praktik, atau kuis akhir."
                              : "Gabungan skor evaluasi studi kasus (70%) dan akurasi praktik kabel (30%)."
                          }
                          tone={
                            summary.masteryRate === null
                              ? "signal"
                              : summary.masteryRate >= 80
                                ? "ok"
                                : summary.masteryRate >= 60
                                  ? "caution"
                                  : "fault"
                          }
                        />
                      </div>
                    </div>

                    {summary.progressMasteryGap && (
                      <Callout
                        tone="warn"
                        label="Progress 100% belum tentu berarti memahami 100%"
                      >
                        Penyelesaian tahapmu sudah{" "}
                        <span className="font-mono text-ink">{summary.completionRate}%</span>, namun
                        indeks penguasaan konsep masih{" "}
                        <span className="font-mono text-ink">{summary.masteryRate}%</span>. Buka tab{" "}
                        <strong>Interpretasi &amp; Rekomendasi</strong> untuk melihat konsep mana
                        yang perlu diperkuat.
                      </Callout>
                    )}

                    {/* 4 KPI Bermakna */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        [
                          "Rata-rata skor kuis",
                          summary.averageQuizScore === null ? "—" : `${summary.averageQuizScore}%`,
                          summary.scoreGain !== null
                            ? `Gain ${summary.scoreGain >= 0 ? "+" : ""}${summary.scoreGain} poin`
                            : `${summary.totalQuizAttempts} percobaan`,
                        ],
                        [
                          "Akurasi praktik kabel",
                          summary.practiceAccuracy === null ? "—" : `${summary.practiceAccuracy}%`,
                          `${totalPracticeCorrect} benar · ${totalPracticeRejects} ditolak`,
                        ],
                        [
                          "Waktu belajar (Time on Task)",
                          formatDuration(summary.totalTimeOnTaskSec),
                          `${summary.loginCount} sesi masuk tercatat`,
                        ],
                        [
                          "Eksperimen & refleksi",
                          `${summary.totalFaultTests + summary.reflectionCount}`,
                          `${summary.totalFaultTests} uji cabut kabel · ${summary.reflectionCount} refleksi`,
                        ],
                      ].map(([label, val, sub]) => (
                        <div key={label} className="rounded-lg border border-border bg-surface p-5">
                          <p className="text-micro font-medium text-ink-3">{label}</p>
                          <p className="mt-2 font-display text-head leading-none text-ink">{val}</p>
                          <p className="mt-2 text-micro text-ink-3">{sub}</p>
                        </div>
                      ))}
                    </div>

                    {/* 6 Sumber Aktivitas yang Direkam Sistem */}
                    <div className="rounded-lg border border-border bg-surface p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-title">
                            6 Sumber Data Aktivitas yang Direkam Otomatis
                          </h3>
                          <p className="mt-1 text-caption text-ink-3">
                            Setiap interaksi bermakna direkam sebagai dasar analisis dan
                            interpretasi — tanpa menghitung klik acak (vanity metrics).
                          </p>
                        </div>
                        <Badge tone={data.trackingConsent ? "green" : "amber"}>
                          {data.trackingConsent ? "Perekaman Aktif" : "Perekaman Dijeda"}
                        </Badge>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                          [
                            "Frekuensi Sesi & Login",
                            `${summary.loginCount} sesi`,
                            "Memantau keterlibatan berkala",
                          ],
                          [
                            "Akses Materi & Time on Task",
                            formatDuration(summary.totalTimeOnTaskSec),
                            "Durasi baca, diagram, audio & video",
                          ],
                          [
                            "Akurasi Praktik Kabel",
                            `${totalPracticeCorrect} benar / ${totalPracticeRejects} tolakan`,
                            "Mendeteksi miskonsepsi aturan fisik",
                          ],
                          [
                            "Eksperimen Sandbox",
                            `${totalPings} ping · ${summary.totalFaultTests} cabut kabel`,
                            "Validasi pemahaman single point of failure",
                          ],
                          [
                            "Riwayat Evaluasi (Pre/Post)",
                            `${activeAnalytics.quizHistory.length} percobaan`,
                            "Mengukur kenaikan skor & soal tersulit",
                          ],
                          [
                            "Refleksi Pemahaman Mandiri",
                            `${activeAnalytics.reflections.length} catatan`,
                            "Bukti proses pemahaman bahasa sendiri",
                          ],
                        ].map(([name, metric, note]) => (
                          <div
                            key={name}
                            className="rounded-md border border-border-3 bg-canvas/60 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-caption font-semibold text-ink">{name}</p>
                              <IconCheck size={14} className="shrink-0 text-ok" />
                            </div>
                            <p className="mt-1 font-mono text-caption text-signal-bright">
                              {metric}
                            </p>
                            <p className="mt-1 text-micro text-ink-3">{note}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Form Catat Refleksi Pemahaman (Langsung di Dashboard Analitik) */}
                    <div
                      id="refleksi-mandiri"
                      ref={refleksiRef}
                      className="rounded-lg border border-border bg-surface p-5 scroll-mt-24"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-title">
                            Catat Refleksi Pemahaman Mandiri
                          </h3>
                          <p className="mt-1 text-caption text-ink-3">
                            Tuliskan apa yang sudah kamu pahami atau masih membingungkan. Refleksi
                            ini otomatis direkam sebagai bukti proses belajar untuk Sertifikat.
                          </p>
                        </div>
                        <Badge tone={summary.reflectionCount > 0 ? "green" : "amber"}>
                          {summary.reflectionCount} refleksi tercatat
                        </Badge>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
                        <div>
                          <label
                            htmlFor="ref-topic"
                            className="mb-1 block text-micro font-medium text-ink-2"
                          >
                            Topik refleksi
                          </label>
                          <Select
                            id="ref-topic"
                            value={refTopic}
                            onChange={(e) => setRefTopic(e.target.value as ConceptKey)}
                          >
                            {(Object.keys(CONCEPT_META) as ConceptKey[]).map((k) => (
                              <option key={k} value={k}>
                                {CONCEPT_META[k].label}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label
                            htmlFor="ref-text"
                            className="mb-1 block text-micro font-medium text-ink-2"
                          >
                            Kesimpulan / refleksimu sendiri
                          </label>
                          <Textarea
                            id="ref-text"
                            value={refText}
                            onChange={(e) => setRefText(e.target.value)}
                            placeholder="Contoh: Dari eksperimen Sandbox, saya memahami bahwa pada Star putusnya satu kabel PC tidak mematikan PC lain, kecuali Switch pusat yang mati."
                            className="min-h-20"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-micro text-ink-4">
                          Tersimpan ke rapor belajar &amp; dapat dilihat guru di Dashboard Murid.
                        </span>
                        <Btn type="button" size="sm" onClick={handleSaveReflection}>
                          Simpan Refleksi ke Analitik
                        </Btn>
                      </div>
                    </div>
                  </section>
                )}

                {/* ========================================================= */}
                {/* TAB 2: VISUALISASI GRAFIK & ANALISIS 10 BUTIR SOAL        */}
                {/* ========================================================= */}
                {sectionTab === "grafik" && (
                  <div className="space-y-6">
                    <section aria-labelledby="sec-viz" className="grid gap-6 lg:grid-cols-2">
                      <div className="rounded-lg border border-border bg-surface p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 id="sec-viz" className="font-display text-title">
                              Tren Perubahan Nilai (Pre-Test → Post-Test)
                            </h3>
                            <p className="mt-1 text-caption text-ink-3">
                              Memantau kenaikan pemahaman dari percobaan awal hingga terbaru.
                            </p>
                          </div>
                          {summary.pretestPercent !== null && summary.posttestPercent !== null && (
                            <Badge
                              tone={
                                summary.scoreGain !== null && summary.scoreGain >= 0
                                  ? "green"
                                  : "amber"
                              }
                            >
                              Pre {summary.pretestPercent}% → Post {summary.posttestPercent}%
                            </Badge>
                          )}
                        </div>
                        <div className="mt-4">
                          <ScoreLineChart
                            points={summary.scoreTimeline.map((p) => ({
                              label: p.label,
                              value: p.percent,
                            }))}
                          />
                        </div>
                      </div>

                      <div className="rounded-lg border border-border bg-surface p-5">
                        <h3 className="font-display text-title">
                          Akurasi Penguasaan per Konsep
                        </h3>
                        <p className="mt-1 text-caption text-ink-3">
                          Merah (&lt;60%) perlu penguatan · Kuning (60–79%) berkembang · Hijau
                          (≥80%) menguasai.
                        </p>
                        <div className="mt-4">
                          <AccuracyBarChart
                            items={summary.concepts.map((c) => ({
                              label: c.label,
                              value: c.accuracy,
                              meta:
                                c.answered > 0
                                  ? `${c.correct}/${c.answered} soal${c.practiceRejects > 0 ? ` · ${c.practiceRejects} tolakan` : ""}`
                                  : c.practiceRejects > 0
                                    ? `${c.practiceRejects} tolakan praktik`
                                    : "Belum diuji",
                            }))}
                            emptyText="Kerjakan Pre-Test atau Kuis Akhir (atau klik Pratinjau Data Contoh) untuk melihat grafik akurasi per konsep."
                          />
                        </div>
                      </div>
                    </section>

                    {/* Matriks Keterlibatan per Topologi */}
                    <section className="rounded-lg border border-border bg-surface p-5">
                      <h3 className="font-display text-title">
                        Rekaman Aktivitas &amp; Penyelesaian per Topologi
                      </h3>
                      <div className="mt-4 grid gap-4 md:grid-cols-3">
                        {TOPO_KEYS.map((key) => {
                          const pct = topoPercent(activeProgress, key);
                          const m = activeAnalytics.materi[key];
                          const p = activeAnalytics.praktik[key];
                          const s = activeAnalytics.simulasi[key];
                          return (
                            <div
                              key={key}
                              className="rounded-md border border-border bg-canvas/60 p-4"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-display text-body font-semibold text-ink">
                                  {TOPOLOGI[key].title}
                                </p>
                                <span className="font-mono text-micro text-ink-3">
                                  {formatDuration(m.timeSec)}
                                </span>
                              </div>
                              <div className="mt-2.5">
                                <PercentBar value={pct} label={`Kemajuan ${TOPOLOGI[key].title}`} />
                              </div>
                              <dl className="mt-3 grid grid-cols-2 gap-2 text-micro text-ink-3">
                                <div>
                                  Video:{" "}
                                  <span className={m.videoOpened ? "text-ok" : "text-ink-4"}>
                                    {m.videoOpened ? "Sudah" : "Belum"}
                                  </span>
                                </div>
                                <div>
                                  Cek paham:{" "}
                                  <span className={m.cekAnswered ? "text-ok" : "text-ink-4"}>
                                    {m.cekAnswered ? "Tertulis" : "Belum"}
                                  </span>
                                </div>
                                <div>
                                  Kabel benar/tolak:{" "}
                                  <span className="font-mono text-ink">
                                    {p.correctConnections}/{p.rejectedConnections}
                                  </span>
                                </div>
                                <div>
                                  Uji gangguan:{" "}
                                  <span className="font-mono text-ink">{s.faultTests}×</span>
                                </div>
                              </dl>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* Tabel Analisis 10 Butir Soal */}
                    <section className="overflow-hidden rounded-lg border border-border bg-surface">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-5 py-3">
                        <h3 className="font-display text-body font-semibold text-ink">
                          Tabel Analisis Butir Soal (10 Studi Kasus)
                        </h3>
                        {summary.mostDifficultQuestion && (
                          <Badge tone="red">
                            Soal Tersulit: #{summary.mostDifficultQuestion.id} (
                            {summary.mostDifficultQuestion.accuracy}%)
                          </Badge>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="tech-table min-w-[40rem]">
                          <thead>
                            <tr>
                              <th scope="col" className="w-16">
                                No
                              </th>
                              <th scope="col">Konsep</th>
                              <th scope="col">Pertanyaan</th>
                              <th scope="col" className="w-28">
                                Benar
                              </th>
                              <th scope="col" className="w-32">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {summary.itemAnalysis.map((item) => (
                              <tr key={item.id}>
                                <td className="font-mono text-ink-3">
                                  {String(item.id).padStart(2, "0")}
                                </td>
                                <td className="font-mono text-micro text-signal-bright">
                                  {CONCEPT_META[item.concept].short}
                                </td>
                                <td className="text-ink">{item.question}</td>
                                <td className="font-mono">
                                  {item.accuracy === null
                                    ? "—"
                                    : `${item.accuracy}% (${item.correctCount}/${item.attempts})`}
                                </td>
                                <td>
                                  {item.accuracy === null ? (
                                    <Badge tone="neutral">Belum diuji</Badge>
                                  ) : item.needsAttention ? (
                                    <Badge tone="red">Perlu tinjau</Badge>
                                  ) : item.accuracy < 80 ? (
                                    <Badge tone="amber">Berkembang</Badge>
                                  ) : (
                                    <Badge tone="green">Tuntas</Badge>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                )}

                {/* ========================================================= */}
                {/* TAB 3: INTERPRETASI, DIAGNOSIS, PREDIKTIF & PRESKRIPTIF   */}
                {/* ========================================================= */}
                {sectionTab === "interpretasi" && (
                  <div className="space-y-6">
                    {/* Pipeline 4 Langkah */}
                    <section aria-labelledby="sec-pipeline" className="space-y-4">
                      <div>
                        <h2 id="sec-pipeline" className="font-display text-head">
                          Alur Interpretasi: Data → Informasi → Interpretasi → Keputusan
                        </h2>
                        <p className="mt-1 text-caption text-ink-3">
                          Menunjukkan bagaimana data mentah aktivitas diubah menjadi interpretasi
                          makna dan keputusan belajar konkret.
                        </p>
                      </div>
                      <div className="grid gap-4 md:grid-cols-4">
                        {(
                          [
                            ["1. Data Terekam", summary.decisionPipeline.data, "border-border-2"],
                            ["2. Informasi", summary.decisionPipeline.information, "border-signal/40"],
                            [
                              "3. Interpretasi",
                              summary.decisionPipeline.interpretation,
                              "border-caution/40",
                            ],
                            ["4. Keputusan", summary.decisionPipeline.action, "border-ok/40"],
                          ] as const
                        ).map(([step, text, borderCls]) => (
                          <div
                            key={step}
                            className={cx("rounded-lg border bg-surface p-4", borderCls)}
                          >
                            <p className="font-mono text-micro font-semibold text-signal-bright">
                              {step}
                            </p>
                            <p className="mt-2 text-caption leading-relaxed text-ink-2">{text}</p>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Matriks Diagnosis & Interpretasi per Konsep */}
                    <section className="rounded-lg border border-border bg-surface p-5">
                      <h3 className="font-display text-title">
                        Interpretasi Diagnostik per Konsep (Bus, Ring, Star &amp; Diagnostik)
                      </h3>
                      <p className="mt-1 text-caption text-ink-3">
                        Menggabungkan hasil evaluasi kuis dan jumlah kesalahan praktik kabel untuk
                        menjelaskan penyebab kesulitan tiap topik.
                      </p>
                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        {summary.concepts.map((c) => {
                          const diag = interpretConcept(c);
                          return (
                            <div
                              key={c.concept}
                              className="flex flex-col justify-between rounded-md border border-border bg-canvas/60 p-4"
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="font-display text-body font-semibold text-ink">
                                    {c.label}
                                  </p>
                                  <Badge tone={diag.tone}>{diag.status}</Badge>
                                </div>
                                <p className="mt-2 text-caption leading-relaxed text-ink-2">
                                  {diag.explanation}
                                </p>
                              </div>
                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-3 pt-3">
                                <span className="font-mono text-micro text-ink-4">
                                  {c.answered > 0 ? `Kuis ${c.accuracy}%` : "Belum diuji"} ·{" "}
                                  {c.practiceRejects} tolakan kabel
                                </span>
                                <BtnLink href={diag.href} tone="ghost" size="sm">
                                  {diag.actionLabel} <IconArrow size={12} />
                                </BtnLink>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* Predictive & Prescriptive */}
                    <section className="grid gap-6 lg:grid-cols-2">
                      <div className="rounded-lg border border-border bg-surface p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-title">
                            Predictive Analytics (Indikasi Dini Etis)
                          </h3>
                          <Badge
                            tone={
                              summary.predictive.level === "rendah"
                                ? "green"
                                : summary.predictive.level === "sedang"
                                  ? "amber"
                                  : "red"
                            }
                          >
                            {summary.predictive.label}
                          </Badge>
                        </div>

                        <ul className="mt-4 space-y-2">
                          {summary.predictive.indicators.map((ind) => (
                            <li key={ind} className="flex gap-2.5 text-caption text-ink-2">
                              <IconInfo
                                size={15}
                                className="mt-0.5 shrink-0 text-signal-bright"
                              />
                              <span>{ind}</span>
                            </li>
                          ))}
                        </ul>

                        <Callout
                          tone="note"
                          label="Prinsip Etika — Tanpa Pelabelan Negatif"
                          className="mt-5"
                        >
                          <p>{summary.predictive.ethicalNote}</p>
                          <p className="mt-2 font-medium text-ink">
                            Faktor konteks lain yang selalu perlu dipertimbangkan guru:
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-4">
                            {summary.predictive.contextualAlternatives.map((alt) => (
                              <li key={alt}>{alt}</li>
                            ))}
                          </ul>
                        </Callout>
                      </div>

                      <div className="rounded-lg border border-border bg-surface p-6">
                        <h3 className="font-display text-title">
                          Prescriptive Analytics (Rekomendasi Adaptif)
                        </h3>
                        <p className="mt-1 text-caption text-ink-3">
                          Langkah konkret yang disusun otomatis dari hasil diagnosis aktivitasmu.
                        </p>

                        <div className="mt-4 space-y-3">
                          {summary.recommendations.map((rec) => (
                            <div
                              key={rec.id}
                              className="rounded-md border border-border-2 bg-canvas/60 p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-medium text-ink">{rec.title}</p>
                                <Badge
                                  tone={
                                    rec.priority === "tinggi"
                                      ? "red"
                                      : rec.priority === "sedang"
                                        ? "amber"
                                        : "blue"
                                  }
                                >
                                  Prioritas {rec.priority}
                                </Badge>
                              </div>
                              <p className="mt-1.5 text-caption text-ink-2">{rec.reason}</p>
                              <div className="mt-3">
                                {rec.href === "/analitik" || rec.id === "rec-refleksi" ? (
                                  <Btn
                                    type="button"
                                    tone="signal"
                                    size="sm"
                                    onClick={goToRefleksi}
                                  >
                                    {rec.actionLabel} <IconArrow size={13} />
                                  </Btn>
                                ) : (
                                  <BtnLink href={rec.href} tone="signal" size="sm">
                                    {rec.actionLabel} <IconArrow size={13} />
                                  </BtnLink>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* ========================================================= */}
                {/* TAB 4: LOG AKTIVITAS REAL-TIME (FILTER) & PRIVASI         */}
                {/* ========================================================= */}
                {sectionTab === "jejak" && (
                  <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="overflow-hidden rounded-lg border border-border bg-surface">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2 px-5 py-3">
                        <div>
                          <h3 className="font-display text-body font-semibold text-ink">
                            Log Jejak Aktivitas Peserta Didik (Digital Traces)
                          </h3>
                          <p className="text-micro text-ink-3">
                            Menampilkan {filteredTraces.length} dari {activeAnalytics.traces.length}{" "}
                            aktivitas yang direkam.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              ["all", "Semua"],
                              ["aktivitas", "Aktivitas"],
                              ["assessment", "Asesmen"],
                              ["interaksi", "Refleksi"],
                            ] as const
                          ).map(([val, lbl]) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setTraceFilter(val)}
                              className={cx(
                                "cursor-pointer rounded-xs border px-2.5 py-1 text-micro font-medium transition-colors",
                                traceFilter === val
                                  ? "border-signal bg-signal-tint text-signal-bright"
                                  : "border-border bg-canvas text-ink-3 hover:text-ink",
                              )}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                      {filteredTraces.length === 0 ? (
                        <p className="p-5 text-caption text-ink-3">
                          Belum ada jejak pada kategori ini. Buka materi, praktik kabel, simulasi
                          Sandbox, kuis, atau tulis refleksi untuk merekam aktivitas baru.
                        </p>
                      ) : (
                        <div className="max-h-96 overflow-y-auto">
                          <table className="tech-table">
                            <thead>
                              <tr>
                                <th scope="col">Waktu</th>
                                <th scope="col">Kategori</th>
                                <th scope="col">Aktivitas</th>
                                <th scope="col">Rincian</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredTraces.slice(0, 30).map((t) => (
                                <tr key={t.id}>
                                  <td className="whitespace-nowrap font-mono text-micro text-ink-4">
                                    {new Date(t.at).toLocaleDateString("id-ID", {
                                      day: "2-digit",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </td>
                                  <td>
                                    <Badge
                                      tone={
                                        t.category === "assessment"
                                          ? "green"
                                          : t.category === "interaksi"
                                            ? "blue"
                                            : "neutral"
                                      }
                                    >
                                      {t.category}
                                    </Badge>
                                  </td>
                                  <td className="font-medium text-ink">{t.action}</td>
                                  <td className="text-ink-2">{t.detail}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <aside className="space-y-5">
                      <div className="rounded-lg border border-border bg-surface p-5">
                        <div className="flex items-center gap-2 text-signal-bright">
                          <IconAward size={18} />
                          <p className="text-caption font-semibold text-ink">Status Sertifikasi</p>
                        </div>
                        <p className="mt-2 font-mono text-caption text-ok">
                          {certification.completedCount}/{certification.totalChecks} syarat
                          terpenuhi
                        </p>
                        <p className="mt-1 text-caption text-ink-3">
                          {certification.eligible
                            ? "Sertifikat Kompetensi Digital & Rapor Proses siap dicetak!"
                            : "Selesaikan seluruh tahap, kuis ≥80%, dan minimal 1 refleksi pemahaman untuk membuka sertifikat."}
                        </p>
                        <BtnLink href="/cetak" tone="primary" size="sm" className="mt-4 w-full">
                          Buka Sertifikat &amp; Rapor <IconArrow size={13} />
                        </BtnLink>
                      </div>

                      <div className="rounded-lg border border-border bg-surface p-5">
                        <div className="flex items-center gap-2 text-signal-bright">
                          <IconShield size={18} />
                          <p className="text-caption font-semibold text-ink">
                            Privasi &amp; Kendali Data
                          </p>
                        </div>
                        <p className="mt-2 text-micro leading-relaxed text-ink-3">
                          Data pembelajaran adalah milik pengguna (Privacy, Security, Transparency,
                          Access Control, Responsible Use).
                        </p>
                        <div className="mt-4 border-t border-border-3 pt-4">
                          <Toggle
                            id="tracking-consent"
                            label="Rekam jejak belajar"
                            description="Izinkan pencatatan waktu, praktik, dan analisis soal untuk rekomendasi personal."
                            checked={data.trackingConsent}
                            onChange={(v) => {
                              setTrackingConsent(v);
                              toast(
                                v
                                  ? "Perekaman Learning Analytics diaktifkan."
                                  : "Perekaman Learning Analytics dijeda.",
                              );
                            }}
                          />
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Btn
                            tone="danger"
                            size="sm"
                            onClick={() => {
                              resetAnalytics();
                              toast("Seluruh jejak Learning Analytics telah dibersihkan.");
                            }}
                          >
                            Hapus jejak analitik
                          </Btn>
                          <Link
                            href="/privasi"
                            className="inline-flex items-center px-2 py-1.5 text-micro font-medium text-signal-bright hover:underline"
                          >
                            Kebijakan privasi
                          </Link>
                        </div>
                      </div>
                    </aside>
                  </section>
                )}
              </div>
            ) : (
              /* =========================================================== */
              /* MODE GURU: DATA KELAS NYATA (FIRESTORE) + STUDI KASUS 32    */
              /* =========================================================== */
              <div className="mt-8 space-y-6">
                {/* Switcher Data Kelas Nyata vs Studi Kasus Simulasi 32 Siswa */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
                  <div className="flex flex-wrap gap-2">
                    <Btn
                      type="button"
                      size="sm"
                      tone={guruTab === "real" ? "signal" : "ghost"}
                      onClick={() => setGuruTab("real")}
                    >
                      Data Kelas Nyata ({roster.length} Murid)
                    </Btn>
                    <Btn
                      type="button"
                      size="sm"
                      tone={guruTab === "simulasi" ? "signal" : "ghost"}
                      onClick={() => setGuruTab("simulasi")}
                    >
                      Studi Kasus Simulasi ({SAMPLE_CLASS_COHORT.students} Siswa)
                    </Btn>
                  </div>
                  <span className="font-mono text-micro text-ink-3">
                    {rosterLoading
                      ? "Memuat data murid dari cloud…"
                      : `Sumber aktif: ${rosterSource === "firebase" ? "Cloud Firestore" : "Mode Demo Lokal"}`}
                  </span>
                </div>

                {guruTab === "real" ? (
                  <div className="space-y-6">
                    {/* KPI Kelas Nyata */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {[
                        ["Total Murid", String(classSummary.totalStudents), "Terdaftar di kelas"],
                        [
                          "Tuntas / Selesai",
                          String(classSummary.completedCount),
                          classSummary.totalStudents > 0
                            ? `${Math.round((classSummary.completedCount / classSummary.totalStudents) * 100)}% dari kelas`
                            : "Belum ada data",
                        ],
                        [
                          "Rata-rata Progres",
                          `${classSummary.averageProgressPercent}%`,
                          `${classSummary.inProgressCount} sedang jalan`,
                        ],
                        [
                          "Rata-rata Kuis",
                          classSummary.averageQuizPercent === null
                            ? "—"
                            : `${classSummary.averageQuizPercent}%`,
                          `Total waktu ${formatDuration(totalClassTimeSec)}`,
                        ],
                        [
                          "Perlu Pendampingan",
                          String(classSummary.needsAttentionCount),
                          classSummary.mostDifficultQuestion
                            ? `Tersulit: Soal #${classSummary.mostDifficultQuestion.id}`
                            : "Menunggu data kuis",
                        ],
                      ].map(([label, val, sub]) => (
                        <div
                          key={label}
                          className="rounded-lg border border-border bg-surface p-4"
                        >
                          <p className="text-micro font-medium text-ink-3">{label}</p>
                          <p className="mt-1.5 font-display text-head leading-none text-ink">
                            {val}
                          </p>
                          <p className="mt-2 text-micro text-ink-3">{sub}</p>
                        </div>
                      ))}
                    </div>

                    {/* Grafik Kelas Nyata: Penguasaan per Konsep + Akurasi 10 Butir Soal */}
                    <div className="grid gap-6 lg:grid-cols-2">
                      <div className="rounded-lg border border-border bg-surface p-5">
                        <h2 className="font-display text-title">
                          Penguasaan Konsep Kelas Nyata (Bus, Ring, Star &amp; Diagnostik)
                        </h2>
                        <p className="mt-1 text-caption text-ink-3">
                          Agregasi seluruh jawaban kuis dan kesalahan praktik kabel murid terdaftar.
                        </p>
                        <div className="mt-4">
                          <AccuracyBarChart
                            items={classConceptAccuracy.map((c) => ({
                              label: c.label,
                              value: c.value,
                              meta: c.meta,
                            }))}
                            emptyText="Belum ada jawaban kuis dari murid nyata. Klik tombol Studi Kasus Simulasi untuk melihat contoh analisis 32 siswa."
                          />
                        </div>
                      </div>

                      <div className="rounded-lg border border-border bg-surface p-5">
                        <h2 className="font-display text-title">
                          Akurasi 10 Butir Soal (Seluruh Murid Nyata)
                        </h2>
                        <p className="mt-1 text-caption text-ink-3">
                          Menyorot butir soal dengan tingkat kebenaran terendah di kelas.
                        </p>
                        <div className="mt-4">
                          <AccuracyBarChart
                            items={classSummary.itemAccuracy.map((it) => ({
                              label: it.label,
                              value: it.correctPct,
                              meta:
                                it.attempts > 0 ? `${it.correct}/${it.attempts}` : "Belum diuji",
                            }))}
                            emptyText="Belum ada murid yang menyelesaikan kuis studi kasus."
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <Callout tone="note" label="Studi Kasus Simulasi Kelas (32 Siswa · XI-IPA 1)">
                      Visualisasi referensi kelas berisi{" "}
                      <span className="font-mono text-ink">
                        {SAMPLE_CLASS_COHORT.students} siswa
                      </span>{" "}
                      untuk mendemonstrasikan tren mingguan, analisis 10 butir soal, dan interpretasi
                      intervensi pedagogis tanpa pelabelan negatif.
                    </Callout>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {[
                        ["Total Siswa", String(SAMPLE_CLASS_COHORT.students), "Kelas XI-IPA 1"],
                        [
                          "Completed",
                          String(SAMPLE_CLASS_COHORT.completed),
                          `${Math.round((SAMPLE_CLASS_COHORT.completed / SAMPLE_CLASS_COHORT.students) * 100)}% tuntas modul`,
                        ],
                        ["Average Score", `${SAMPLE_CLASS_COHORT.averageScore}`, "Skala 0–100"],
                        [
                          "Not Submitted",
                          String(SAMPLE_CLASS_COHORT.notSubmitted),
                          "Perlu konfirmasi akses",
                        ],
                        [
                          "Most Difficult",
                          `Soal #${SAMPLE_CLASS_COHORT.mostDifficultQuestionId}`,
                          "38% benar (Collision Bus)",
                        ],
                      ].map(([label, val, sub]) => (
                        <div
                          key={label}
                          className="rounded-lg border border-border bg-surface p-4"
                        >
                          <p className="text-micro font-medium text-ink-3">{label}</p>
                          <p className="mt-1.5 font-display text-head leading-none text-ink">
                            {val}
                          </p>
                          <p className="mt-2 text-micro text-ink-3">{sub}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                      <div className="rounded-lg border border-border bg-surface p-5">
                        <h2 className="font-display text-title">
                          Tren Rata-Rata Nilai Kelas (4 Minggu)
                        </h2>
                        <div className="mt-4">
                          <ScoreLineChart
                            points={SAMPLE_CLASS_COHORT.weeklyAvg.map((w) => ({
                              label: w.week.replace("Minggu ", "M"),
                              value: w.score,
                            }))}
                          />
                        </div>
                      </div>

                      <div className="rounded-lg border border-border bg-surface p-5">
                        <h2 className="font-display text-title">
                          Analisis 10 Butir Soal Kelas (Simulasi)
                        </h2>
                        <div className="mt-4">
                          <AccuracyBarChart
                            items={SAMPLE_CLASS_COHORT.itemAccuracy.map((it) => ({
                              label: it.label,
                              value: it.correctPct,
                            }))}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-border bg-surface">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-5 py-3">
                        <h2 className="font-display text-body font-semibold text-ink">
                          Indikasi Kontekstual Siswa (Tanpa Label Negatif)
                        </h2>
                        <BtnLink href="/guru" tone="ghost" size="sm">
                          Buka Dashboard Murid &amp; Feedback <IconArrow size={13} />
                        </BtnLink>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="tech-table min-w-[40rem]">
                          <thead>
                            <tr>
                              <th scope="col">Peserta (Anonim)</th>
                              <th scope="col">Progress</th>
                              <th scope="col">Skor Terakhir</th>
                              <th scope="col">Terakhir Aktif</th>
                              <th scope="col">Catatan Interpretasi &amp; Tindak Lanjut Guru</th>
                            </tr>
                          </thead>
                          <tbody>
                            {SAMPLE_CLASS_COHORT.flaggedContexts.map((row) => (
                              <tr key={row.studentAlias}>
                                <td className="font-medium text-ink">{row.studentAlias}</td>
                                <td className="font-mono">{row.progressPct}%</td>
                                <td className="font-mono text-caution">{row.lastScore}</td>
                                <td className="font-mono text-ink-3">
                                  {row.inactiveDays} hari lalu
                                </td>
                                <td className="text-ink-2">{row.note}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Blok Interpretasi Intervensi Berbasis Data (selalu tampil untuk Guru) */}
                <div className="rounded-lg border border-fault/35 bg-surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <IconWarning size={18} className="text-fault" />
                      <h2 className="font-display text-title">
                        Keputusan Berbasis Data: Fokus Intervensi Soal #5 (Collision pada Bus)
                      </h2>
                    </div>
                    <Badge tone="amber">Alur Data → Keputusan Guru</Badge>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-4">
                    {[
                      ["1. Data", "Hanya 38% (12/32 siswa) menjawab benar Soal #5."],
                      [
                        "2. Informasi",
                        "Kesalahan terkonsentrasi pada konsep media bersama & tabrakan paket (collision).",
                      ],
                      [
                        "3. Interpretasi",
                        "Apakah redaksi soal membingungkan, atau konsep prasyarat media bersama Bus vs Token Ring belum dipahami?",
                      ],
                      [
                        "4. Keputusan Guru",
                        "Jelaskan ulang perbedaan media bersama vs full-duplex, demonstrasikan di Sandbox, lalu beri latihan adaptif.",
                      ],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-md border border-border bg-canvas/60 p-3.5">
                        <p className="font-mono text-micro text-signal-bright">{k}</p>
                        <p className="mt-1.5 text-caption text-ink-2">{v}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <Callout tone="ok" label="Prinsip Utama: Data Tidak Menggantikan Guru">
                  Dashboard merekam dan menginterpretasikan pola, tetapi sistem tidak mengetahui
                  apakah siswa sakit, terkendala perangkat, atau belajar dari sumber lain.{" "}
                  <em>Professional judgment</em> guru tetap menjadi penentu utama setiap keputusan
                  pembelajaran.
                </Callout>
              </div>
            )}

            {isGuru ? (
              <NextStepFooter
                prev={{ label: "Dashboard Murid & Feedback", href: "/guru" }}
                next={{
                  label: "Kembali ke Dashboard Murid untuk Catat Feedback Kelas",
                  href: "/guru",
                  description:
                    "Gunakan temuan konsep lemah dan soal tersulit untuk menulis catatan pendampingan per murid dan mencetak laporan kelas PDF/CSV.",
                }}
                hint="ALUR KERJA PENDIDIK · ANALITIK KELAS → FEEDBACK & PENDAMPINGAN"
              />
            ) : (
              <NextStepFooter
                prev={{ label: "Kuis Akhir", href: "/kuis" }}
                next={
                  certification.eligible
                    ? {
                        label: "Lanjut ke Tahap Akhir: Cetak Sertifikat Kompetensi",
                        href: "/cetak",
                        description:
                          "Seluruh syarat kelulusan telah terpenuhi. Cetak Sertifikat Kompetensi & Rapor Prosesmu.",
                      }
                    : {
                        label: "Kerjakan Latihan Adaptif sesuai Hasil Analitik",
                        href: `/kuis?mode=adaptive&focus=${summary.weakestConcept?.concept ?? "ring"}`,
                        description:
                          "Fokus perbaiki konsep terlemah lewat 3 soal adaptif, lalu cetak Sertifikat & Rapor Belajar.",
                      }
                }
                hint="LEARNING ANALYTICS → PENGUATAN ADAPTIF & KELULUSAN"
              />
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-micro text-ink-3">
              <span className="inline-flex items-center gap-2">
                <IconChart size={14} className="text-signal-bright" />
                Merekam Aktivitas → Menampilkan Visual → Menginterpretasikan Keputusan
              </span>
              <div className="flex flex-wrap gap-4">
                <Link href="/asisten" className="text-signal-bright hover:underline">
                  Asisten Belajar AI
                </Link>
                <Link href="/misi" className="text-signal-bright hover:underline">
                  Peta Misi Belajar
                </Link>
                <Link href="/progres" className="text-signal-bright hover:underline">
                  Ringkasan Progres
                </Link>
              </div>
            </div>
          </Container>
        </main>
        <Footer help />
      </div>
    </RequireAuth>
  );
}
