"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/env-public";
import { siteUrl } from "@/lib/utils";
import { requestPasswordReset } from "@/lib/auth/password-reset-request";
import { safeNextPath } from "@/lib/auth/next-path";

function ResetRequest() {
  const { t } = useTranslation();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedLinkError, setDismissedLinkError] = useState(false);
  const message = error ?? (!dismissedLinkError && params.get("error") === "link" ? t("auth.resetUnavailable") : null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setDismissedLinkError(true);
    if (!isSupabaseBrowserConfigured()) {
      setError(t("auth.authNotConfigured"));
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(getBrowserSupabase().auth, email, siteUrl());
      setSent(true);
    } catch {
      setError(t("auth.resetRequestFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-24">
      <h1 className="text-3xl font-bold">{t("auth.resetTitle")}</h1>
      {message && <p role="alert" className="mt-4 text-sm text-red-600">{message}</p>}
      {sent ? (
        <div className="mt-4 space-y-4">
          <div className="space-y-2 text-sm text-slate-600" role="status">
            <p>{t("auth.resetSent")}</p>
            <p>{t("auth.resetEmailHint")}</p>
          </div>
          <Button type="button" variant="outline" className="w-full whitespace-normal text-center" onClick={() => setSent(false)}>
            {t("auth.useAnotherEmail")}
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block space-y-1 text-sm">
            <span>{t("common.email")}</span>
            <Input type="email" required autoComplete="email" className="h-11" disabled={loading} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <Button type="submit" className="w-full" disabled={loading}>{t(loading ? "auth.sendingReset" : "auth.sendReset")}</Button>
        </form>
      )}
      <div className="mt-4 flex flex-wrap gap-x-4 text-sm">
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="inline-flex min-h-11 items-center text-teal-800 underline">{t("auth.backToSignIn")}</Link>
        <Link href="/contact" className="inline-flex min-h-11 items-center text-teal-800 underline">{t("auth.signInSupport")}</Link>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return <Suspense><ResetRequest /></Suspense>;
}
