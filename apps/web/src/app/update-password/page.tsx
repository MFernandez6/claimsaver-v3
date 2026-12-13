"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import type { Factor } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { needsPasswordResetMfa, passwordResetFactors } from "@/lib/auth/password-reset-mfa";
import { MIN_PASSWORD_LENGTH } from "@claimsaver/shared";

export default function UpdatePasswordPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<"checking" | "password" | "mfa" | "unavailable">("checking");
  const [factors, setFactors] = useState<Factor[]>([]);
  const [factorId, setFactorId] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const factor = factors.find((item) => item.id === factorId);
  const phoneFactor = factor?.factor_type === "phone";

  function showFactors(nextFactors: Factor[]) {
    setFactors(nextFactors);
    setFactorId(nextFactors[0]?.id ?? "");
    setStage(nextFactors.length > 0 ? "mfa" : "unavailable");
  }

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const nextFactors = await passwordResetFactors(getBrowserSupabase().auth.mfa);
        if (!active) return;
        if (nextFactors === null) setStage("password");
        else showFactors(nextFactors);
      } catch {
        if (active) setStage("unavailable");
      }
    }
    void check();
    return () => { active = false; };
  }, []);

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t("auth.passwordHint"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const { auth } = getBrowserSupabase();
      const { error: err } = await auth.updateUser({ password });
      if (err && needsPasswordResetMfa(err)) {
        setPassword("");
        showFactors((await passwordResetFactors(auth.mfa, true)) ?? []);
      } else if (err) {
        setError(err.message);
      } else {
        setPassword("");
        router.replace("/dashboard");
        router.refresh();
      }
    } catch {
      setError(t("auth.resetRequestFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function sendCode() {
    if (!phoneFactor || busy) return;
    setError(null);
    setChallengeId("");
    setCode("");
    setBusy(true);
    try {
      const { data, error: err } = await getBrowserSupabase().auth.mfa.challenge({ factorId });
      if (err) setError(err.message);
      else setChallengeId(data.id);
    } catch {
      setError(t("auth.resetRequestFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function verifyFactor(e: React.FormEvent) {
    e.preventDefault();
    if (!factor || !/^\d{6}$/.test(code) || (phoneFactor && !challengeId)) return;
    setError(null);
    setBusy(true);
    try {
      const { mfa } = getBrowserSupabase().auth;
      const { error: err } = phoneFactor
        ? await mfa.verify({ factorId, challengeId, code })
        : await mfa.challengeAndVerify({ factorId, code });
      if (err) setError(err.message);
      else {
        setCode("");
        setChallengeId("");
        setStage("password");
      }
    } catch {
      setError(t("auth.resetRequestFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-3xl font-bold">{t("auth.newPasswordTitle")}</h1>
      {stage === "checking" && <p className="mt-4 text-slate-600" role="status">{t("auth.resetChecking")}</p>}
      {stage === "unavailable" && (
        <div className="mt-4 space-y-3 text-slate-600">
          <p>{t("auth.resetUnavailable")}</p>
          <Link className="text-teal-800 underline" href="/forgot-password">{t("auth.forgotPassword")}</Link>
        </div>
      )}
      {stage === "mfa" && <form onSubmit={verifyFactor} className="mt-8 space-y-4">
        <p>{t("auth.resetMfaIntro")}</p>
        {factors.length > 1 && <label className="block space-y-1">
          <span>{t("auth.resetFactor")}</span>
          <select className="w-full rounded-md border p-2" value={factorId} disabled={busy} onChange={(e) => {
            setFactorId(e.target.value);
            setChallengeId("");
            setCode("");
            setError(null);
          }}>
            {factors.map((item, index) => (
              <option key={item.id} value={item.id}>
                {item.friendly_name || `${t(item.factor_type === "phone" ? "auth.resetFactorPhone" : "auth.resetFactorApp")} (${index + 1})`}
              </option>
            ))}
          </select>
        </label>}
        {phoneFactor && <Button type="button" variant="outline" disabled={busy} onClick={sendCode}>
          {t(challengeId ? "auth.resetResendCode" : "auth.resetSendCode")}
        </Button>}
        {(!phoneFactor || challengeId) && <>
          <label className="block space-y-1">
            <span>{t(phoneFactor ? "auth.resetPhoneCode" : "auth.resetAppCode")}</span>
            <Input required type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} disabled={busy} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </label>
          <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>{t("auth.resetVerifyCode")}</Button>
        </>}
        <Link className="block text-sm text-teal-800 underline" href="/contact">{t("auth.resetLostFactor")}</Link>
      </form>}
      {stage === "password" && <form onSubmit={updatePassword} className="mt-8 space-y-4">
        <label className="block space-y-1">
          <span>{t("auth.newPasswordTitle")}</span>
          <Input type="password" required autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} placeholder={t("auth.passwordHint")} value={password} disabled={busy} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <Button type="submit" className="w-full" disabled={busy}>{t("auth.updatePassword")}</Button>
      </form>}
      {error && <p className="mt-4 text-sm text-red-600" role="alert">{error}</p>}
    </div>
  );
}
