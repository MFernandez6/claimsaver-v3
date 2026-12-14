import { isAdminPath, safeNextPath, withQueryParam } from "./next-path";

type Query = Pick<URLSearchParams, "get">;
type EmailFlow = "sign-in" | "recovery" | "confirmation";

const LEGACY_ORIGINS = ["https://www.claimsaverplus.com", "https://claimsaverplus.com"];

function trustedRedirect(raw: string | null, origin: string) {
  if (!raw || (!raw.startsWith("/") && !/^https?:\/\//i.test(raw))) return null;
  try {
    const url = new URL(raw, origin);
    return url.origin === origin || LEGACY_ORIGINS.includes(url.origin) ? url : null;
  } catch {
    return null;
  }
}

export function emailCallbackContext(params: Query, fragment: Query, origin: string) {
  const direct = params.get("next");
  const redirect = trustedRedirect(direct || params.get("redirect_to"), origin);
  const continuation = redirect?.pathname === "/auth/callback" ? redirect.searchParams : null;
  const next = safeNextPath(
    (direct?.startsWith("/") ? direct : null) ??
      (continuation ? continuation.get("next") : redirect && `${redirect.pathname}${redirect.search}${redirect.hash}`),
  );
  const type = params.get("type") ?? fragment.get("type");
  const flow = params.get("flow") ?? continuation?.get("flow");
  const kind: EmailFlow = type === "recovery"
    ? "recovery"
    : type === "magiclink" || flow === "sign-in"
      ? "sign-in"
      : "confirmation";
  return { next, type, kind };
}

export function emailCallbackFailurePath(kind: EmailFlow, next: string) {
  if (kind === "recovery") return "/forgot-password?error=link";
  const code = kind === "sign-in" ? "link" : "confirm";
  return `/login?${new URLSearchParams({ error: code, next: safeNextPath(next) })}`;
}

export function emailCallbackSuccessPath(kind: EmailFlow, next: string) {
  if (kind === "recovery") return "/update-password";
  return kind === "confirmation" ? withQueryParam(next, "email_confirmed", "1") : next;
}

export function defaultSignInMethod(next: string, error: string | null) {
  return isAdminPath(next) || error === "link" ? "email" : "password";
}
