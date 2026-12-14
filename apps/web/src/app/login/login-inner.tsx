"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Me } from "@claimsaver/shared";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/env-public";
import { safeNextPath } from "@/lib/auth/next-path";
import { resolvePostLoginPath } from "@/lib/auth/signed-in-home";
import { normalizeEmail } from "@/lib/auth/email";
import { requestEmailSignIn } from "@/lib/auth/email-sign-in";
import { webApi } from "@/lib/api/client";
import { identifyUser } from "@/lib/analytics/heycatch";
import { siteUrl } from "@/lib/utils";

export default function LoginInner() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"), "/dashboard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("error") === "confirm" ? t("auth.confirmFailed") : null,
  );
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState<"password" | "email">("password");
  const [linkRequested, setLinkRequested] = useState(false);

  function changeMethod() {
    setMethod((current) => (current === "password" ? "email" : "password"));
    setPassword("");
    setError(null);
    setLinkRequested(false);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (!isSupabaseBrowserConfigured()) {
      setError(t("auth.authNotConfigured"));
      return;
    }
    setLoading(true);
    if (method === "email") {
      try {
        await requestEmailSignIn(getBrowserSupabase().auth, email, siteUrl());
        setLinkRequested(true);
      } catch {
        setError(t("auth.emailLinkFailed"));
      } finally {
        setLoading(false);
      }
      return;
    }

    const { data, error: err } = await getBrowserSupabase().auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    });
    if (err) {
      setLoading(false);
      if (err.code === "email_not_confirmed") {
        setError(t("auth.emailNotConfirmed"));
      } else if (err.code === "invalid_credentials" || /invalid login credentials/i.test(err.message)) {
        setError(t("auth.invalidLogin"));
      } else {
        setError(err.message);
      }
      return;
    }
    if (data.user) identifyUser(data.user);
    let dest = next;
    try {
      const me = await webApi.get<Me>("/api/v1/me");
      dest = resolvePostLoginPath(next, me.staffRole);
    } catch {
      /* Keep the requested path if profile lookup fails. */
    }
    router.push(dest);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-3xl font-bold text-slate-900">{t("auth.signInTitle")}</h1>
      <p className="mt-2 text-sm text-slate-500">{t("auth.signInSubtitle")}</p>
      {linkRequested ? (
        <p role="status" className="mt-8 text-sm text-slate-600">{t("auth.emailLinkSent")}</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <Input type="email" required aria-label={t("common.email")} autoComplete="email" placeholder={t("common.email")} value={email} onChange={(e) => setEmail(e.target.value)} />
          {method === "password" && (
            <Input type="password" required aria-label={t("common.password")} autoComplete="current-password" placeholder={t("common.password")} value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
          {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-emerald-600 to-teal-800">
            {method === "email"
              ? t(loading ? "auth.sendingEmailLink" : "auth.sendEmailLink")
              : t(loading ? "auth.signingIn" : "auth.signInTitle")}
          </Button>
        </form>
      )}
      <Button type="button" variant="outline" className="mt-4 w-full" disabled={loading} onClick={changeMethod}>
        {t(method === "password" ? "auth.useEmailLink" : "auth.usePassword")}
      </Button>
      {linkRequested && (
        <button type="button" className="mt-4 block text-sm text-teal-800 underline" onClick={() => setLinkRequested(false)}>
          {t("auth.useAnotherEmail")}
        </button>
      )}
      {method === "password" && (
        <p className="mt-4 text-sm">
          <Link href="/forgot-password" className="text-teal-800 underline">{t("auth.forgotPassword")}</Link>
        </p>
      )}
      <p className="mt-2 text-sm text-slate-600">
        {t("auth.newHere")}{" "}
        <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-teal-800 underline">
          {t("auth.createAccount")}
        </Link>
      </p>
    </div>
  );
}
