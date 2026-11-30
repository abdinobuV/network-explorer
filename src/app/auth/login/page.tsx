"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthShell from "@/components/auth-shell";
import { IconEye, IconWarning } from "@/components/icons";
import { Btn, Callout, Field, Input } from "@/components/ui";
import { getSession } from "@/lib/auth-session";
import { useAuth } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const {
    login,
    loginGoogle,
    isDemo,
    demoEmail,
    demoPassword,
    demoTeacherEmail,
    demoTeacherPassword,
  } = useAuth();
  const [email, setEmail] = useState(isDemo ? demoEmail : "");
  const [pass, setPass] = useState(isDemo ? demoPassword : "");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    const message = await login(email, pass);
    setBusy(false);
    if (message) {
      setErr(message);
      return;
    }
    const role = getSession()?.role;
    router.push(role === "guru" ? "/guru" : "/misi");
  }

  async function onGoogle() {
    if (busy) return;
    setBusy(true);
    setErr(null);
    const message = await loginGoogle();
    setBusy(false);
    if (message) {
      setErr(message);
      return;
    }
    const role = getSession()?.role;
    router.push(role === "guru" ? "/guru" : "/misi");
  }

  async function onQuickDemo(targetEmail: string, targetPass: string) {
    if (busy) return;
    setEmail(targetEmail);
    setPass(targetPass);
    setErr(null);
    setBusy(true);
    const message = await login(targetEmail, targetPass);
    setBusy(false);
    if (message) {
      setErr(message);
      return;
    }
    const role = getSession()?.role;
    router.push(role === "guru" ? "/guru" : "/misi");
  }

  return (
    <AuthShell
      chapter="Akses siswa & guru"
      title="Masuk ke Network Explorer"
      lead="Siswa masuk ke alur belajar pribadinya; Guru masuk langsung ke Dashboard Pemantauan Kelas."
      footer={
        <p className="text-caption text-ink-3">
          Belum punya akun?{" "}
          <Link href="/auth/signup" className="text-signal-bright hover:underline">
            Daftar sekarang
          </Link>
          {" · "}
          <Link href="/auth/lupa" className="text-signal-bright hover:underline">
            Lupa kata sandi
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {err && (
          <Callout tone="error">
            <span className="flex items-start gap-2">
              <IconWarning size={15} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </span>
          </Callout>
        )}

        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@sekolah.sch.id"
          />
        </Field>

        <Field label="Kata sandi" htmlFor="password">
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              aria-pressed={show}
              className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-ink-3 hover:text-ink"
            >
              <IconEye size={16} />
            </button>
          </div>
        </Field>

        <Btn type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Memproses…" : "Masuk"}
        </Btn>

        {!isDemo && (
          <>
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="text-micro text-ink-4">atau</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <Btn
              type="button"
              tone="ghost"
              size="lg"
              className="w-full"
              onClick={onGoogle}
              disabled={busy}
            >
              Masuk dengan Google
            </Btn>
          </>
        )}

        <div className="rounded-md border border-border-2 bg-canvas/70 p-4">
          <p className="text-micro font-semibold text-signal-bright">
            Akses Cepat Demo (1 Klik Langsung Masuk)
          </p>
          <p className="mt-1 text-micro text-ink-3">
            Ingin langsung mencoba alur belajar atau pemantauan kelas tanpa mengetik? Pilih peran:
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Btn
              type="button"
              size="sm"
              tone="ghost"
              disabled={busy}
              onClick={() => void onQuickDemo(demoEmail, demoPassword)}
              className="w-full"
            >
              Demo Siswa
            </Btn>
            <Btn
              type="button"
              size="sm"
              tone="signal"
              disabled={busy}
              onClick={() => void onQuickDemo(demoTeacherEmail, demoTeacherPassword)}
              className="w-full"
            >
              Demo Guru
            </Btn>
          </div>
        </div>
      </form>
    </AuthShell>
  );
}
