export type ChemistryAuthError =
  | "invalid"
  | "exists"
  | "confirm"
  | "credentials"
  | "weak"
  | "disabled"
  | "rate"
  | "auth";

export type ChemistryAuthFailure = {
  ok: false;
  error: ChemistryAuthError;
  detail?: string;
};

function includesAny(text: string, parts: string[]) {
  return parts.some((part) => text.includes(part));
}

export function mapChemistryAuthError(error: { message?: string; code?: string } | null | undefined): ChemistryAuthFailure {
  const code = (error?.code ?? "").trim();
  const message = (error?.message ?? "").trim();
  const lower = message.toLowerCase();
  const detail = message || undefined;

  if (code === "email_exists" || code === "user_already_exists" || includesAny(lower, ["already registered", "already been registered", "user already exists"])) {
    return { ok: false, error: "exists", detail };
  }
  if (code === "email_not_confirmed" || lower.includes("email not confirmed")) {
    return { ok: false, error: "confirm", detail };
  }
  if (code === "invalid_credentials" || includesAny(lower, ["invalid login credentials", "invalid credentials"])) {
    return { ok: false, error: "credentials", detail };
  }
  if (code === "weak_password" || (lower.includes("password") && includesAny(lower, ["at least", "weak", "should be", "least"]))) {
    return { ok: false, error: "weak", detail };
  }
  if (code === "signup_disabled" || lower.includes("signups not allowed") || lower.includes("signup is disabled")) {
    return { ok: false, error: "disabled", detail };
  }
  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    includesAny(lower, ["rate limit", "too many requests", "email rate limit"])
  ) {
    return { ok: false, error: "rate", detail };
  }
  if (code === "email_address_invalid" || code === "validation_failed" || includesAny(lower, ["unable to validate email", "invalid email"])) {
    return { ok: false, error: "invalid", detail };
  }
  if (includesAny(lower, ["fetch failed", "network", "econnrefused", "enotfound", "etimedout", "certificate"])) {
    return { ok: false, error: "auth", detail: "The classroom could not reach Supabase Auth." };
  }
  return { ok: false, error: "auth", detail };
}

export function chemistryAuthMessage(
  error: string | undefined,
  detail: string | undefined,
  copy: {
    authInvalid: string;
    authExists: string;
    authConfirm: string;
    authCredentials: string;
    authWeak: string;
    authDisabled: string;
    authRate: string;
    authFailed: string;
  },
) {
  if (error === "invalid") return copy.authInvalid;
  if (error === "exists") return copy.authExists;
  if (error === "confirm") return copy.authConfirm;
  if (error === "credentials") return copy.authCredentials;
  if (error === "weak") return copy.authWeak;
  if (error === "disabled") return copy.authDisabled;
  if (error === "rate") return copy.authRate;
  if (detail) return detail;
  return copy.authFailed;
}
