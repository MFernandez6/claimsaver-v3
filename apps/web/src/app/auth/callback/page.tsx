"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import type { EmailOtpType } from "@supabase/supabase-js";
import type { Me } from "@claimsaver/shared";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/env-public";
import { emailCallbackContext, emailCallbackFailurePath, emailCallbackSuccessPath } from "@/lib/auth/email-callback";
import { resolvePostLoginPath } from "@/lib/auth/signed-in-home";
import { flushPendingLegalConsent } from "@/lib/legal-consent";
import { webApi } from "@/lib/api/client";
import { consumePendingSignup, identifyUser, trackSignupCompleted } from "@/lib/analytics/heycatch";

const OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function isOtpType(value: string | null): value is EmailOtpType {
  return Boolean(value && OTP_TYPES.has(value as EmailOtpType));
}

function AuthCallbackInner() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useSearchParams();
  const [initialParams] = useState(params);
  const attempt = useRef<Promise<string> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const { next, type, kind } = emailCallbackContext(initialParams, hash, window.location.origin);
      const fail = emailCallbackFailurePath(kind, next);
      if (!isSupabaseBrowserConfigured() || initialParams.get("error") || hash.get("error")) return fail;

      try {
        const { auth } = getBrowserSupabase();
        const tokenHash = initialParams.get("token_hash");
        const code = initialParams.get("code");
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");

        if (tokenHash && isOtpType(type)) {
          if ((await auth.verifyOtp({ token_hash: tokenHash, type })).error) return fail;
        } else if (code) {
          // The browser client exchanges a URL code during initialization.
          // Reuse that session if it removed the consumed code.
          if ((await auth.initialize()).error) return fail;
          if (new URL(window.location.href).searchParams.has("code")) {
            if ((await auth.exchangeCodeForSession(code)).error) return fail;
          }
        } else if (accessToken && refreshToken) {
          if ((await auth.setSession({ access_token: accessToken, refresh_token: refreshToken })).error) return fail;
        } else {
          return fail;
        }

        const { data: { user }, error } = await auth.getUser();
        if (error || !user) return fail;
        if (type === "signup" || consumePendingSignup()) {
          trackSignupCompleted(user);
        } else {
          identifyUser(user);
        }

        try {
          await flushPendingLegalConsent();
        } catch {
          /* Dashboard re-accept collects a record if this insert failed. */
        }
        const dest = emailCallbackSuccessPath(kind, next);
        if (kind === "recovery") return dest;
        try {
          const me = await webApi.get<Me>("/api/v1/me");
          return resolvePostLoginPath(dest, me.staffRole);
        } catch {
          return dest;
        }
      } catch {
        return fail;
      }
    }

    // Effects can re-run in development; only redeem the one-time token once.
    attempt.current ??= run();
    void attempt.current.then((dest) => {
      if (cancelled) return;
      router.replace(dest);
      router.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, [initialParams, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center sm:py-24">
      <p className="text-slate-600" role="status">{t("auth.checkingEmailLink")}</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <AuthCallbackInner />
    </Suspense>
  );
}
