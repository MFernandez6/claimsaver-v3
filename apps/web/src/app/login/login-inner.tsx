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
import { isAdminPath, safeNextPath } from "@/lib/auth/next-path";
import { resolvePostLoginPath } from "@/lib/auth/signed-in-home";
import { normalizeEmail } from "@/lib/auth/email";
import { defaultSignInMethod } from "@/lib/auth/email-callback";
import { requestEmailSignIn } from "@/lib/auth/email-sign-in";
import { webApi } from "@/lib/api/client";
import { identifyUser } from "@/lib/analytics/heycatch";
import { siteUrl } from "@/lib/utils";

export default function LoginInner() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const linkError = params.get("error");
  return <LoginForm key={JSON.stringify([next, linkError])} next={next} linkError={linkError} />;
}

function LoginForm({ next, linkError }: { next: string; linkError: string | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const staff = isAdminPath(next);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dismissedLinkError, setDismissedLinkError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState(() => defaultSignInMethod(next, linkError));
  const [linkRequested, setLinkRequested] = useState(false);
  const message = error ?? (!dismissedLinkError && linkError === "link" ? t("auth.emailLinkExpired")
    : !dismissedLinkError && linkError === "confirm" ? t("auth.confirmFailed") : null);

  function changeMethod(nextMethod: typeof method) {
    if (method === nextMethod) return;
    setMethod(nextMethod);
    setPassword("");
    setError(null);
    setDismissedLinkError(true);
    setLinkRequested(false);
  }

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
    if (method === "email") {
      try {
        await requestEmailSignIn(getBrowserSupabase().auth, email, siteUrl(), next);
        setLinkRequested(true);
      } catch {
        setError(t("auth.emailLinkFailed"));
      } finally {
        setLoading(false);
      }
      return;
    }

    const result = await getBrowserSupabase().auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    }).catch(() => null);
    if (!result) {
      setLoading(false);
      setError(t("auth.signInFailed"));
      return;
    }
    const { data, error: err } = result;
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
    <div className="mx-auto max-w-md px-4 py-10 sm:py-24">
      <h1 className="text-3xl font-bold text-slate-900">{t(staff ? "auth.staffSignIn" : "auth.signInTitle")}</h1>
      <p className="mt-2 text-sm text-slate-600">{t(staff ? "auth.staffSignInSubtitle" : "auth.signInSubtitle")}</p>
      <div className="mt-6 grid grid-cols-2 gap-2" role="group" aria-label={t("auth.signInMethod")}>
        <Button type="button" variant={method === "email" ? "secondary" : "outline"} className="whitespace-normal px-2" aria-pressed={method === "email"} disabled={loading} onClick={() => changeMethod("email")}>
          {t("auth.emailLinkMethod")}
        </Button>
        <Button type="button" variant={method === "password" ? "secondary" : "outline"} className="whitespace-normal px-2" aria-pressed={method === "password"} disabled={loading} onClick={() => changeMethod("password")}>
          {t("auth.passwordMethod")}
        </Button>
      </div>
      {message && <p role="alert" className="mt-4 text-sm text-red-600">{message}</p>}
      {linkRequested ? (
        <div className="mt-4 space-y-3">
          <div role="status" className="space-y-2 text-sm text-slate-600">
            <p>{t("auth.emailLinkSent")}</p>
            <p>{t("auth.emailLinkBrowser")}</p>
          </div>
          <Button type="button" variant="outline" className="w-full whitespace-normal text-center" onClick={() => setLinkRequested(false)}>
            {t("auth.useAnotherEmail")}
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <label className="block space-y-1 text-sm">
            <span>{t("common.email")}</span>
            <Input type="email" required autoComplete="email" className="h-11" disabled={loading} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {method === "password" && (
            <label className="block space-y-1 text-sm">
              <span>{t("common.password")}</span>
              <Input type="password" required autoComplete="current-password" className="h-11" disabled={loading} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
          )}
          <Button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-emerald-600 to-teal-800">
            {method === "email"
              ? t(loading ? "auth.sendingEmailLink" : "auth.sendEmailLink")
              : t(loading ? "auth.signingIn" : "auth.signInTitle")}
          </Button>
        </form>
      )}
      {method === "password" && (
        <p className="mt-4 text-sm">
          <Link href={`/forgot-password?next=${encodeURIComponent(next)}`} className="text-teal-800 underline">{t("auth.forgotPassword")}</Link>
        </p>
      )}
      {staff ? (
        <p className="mt-4 text-sm"><Link href="/contact" className="text-teal-800 underline">{t("auth.signInSupport")}</Link></p>
      ) : (
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <p>
            {t("auth.newHere")}{" "}
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-teal-800 underline">
              {t("auth.createAccount")}
            </Link>
          </p>
          {next === "/dashboard" && <Link href="/login?next=%2Fadmin" className="inline-flex min-h-11 items-center text-teal-800 underline">{t("auth.staffSignIn")}</Link>}
        </div>
      )}
    </div>
  );
}
