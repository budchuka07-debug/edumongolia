import assert from "node:assert/strict";
import { chemistryAuthMessage, mapChemistryAuthError } from "./auth-errors.ts";

assert.equal(mapChemistryAuthError({ code: "invalid_credentials", message: "Invalid login credentials" }).error, "credentials");
assert.equal(mapChemistryAuthError({ code: "email_not_confirmed", message: "Email not confirmed" }).error, "confirm");
assert.equal(mapChemistryAuthError({ code: "user_already_exists", message: "User already registered" }).error, "exists");
assert.equal(mapChemistryAuthError({ message: "User already registered" }).error, "exists");
assert.equal(mapChemistryAuthError({ code: "weak_password", message: "Password should be at least 6 characters" }).error, "weak");
assert.equal(mapChemistryAuthError({ code: "signup_disabled", message: "Signups not allowed for this instance" }).error, "disabled");
assert.equal(mapChemistryAuthError({ code: "over_email_send_rate_limit", message: "Email rate limit exceeded" }).error, "rate");
assert.equal(mapChemistryAuthError({ code: "email_address_invalid", message: "Unable to validate email address: invalid format" }).error, "invalid");
assert.equal(mapChemistryAuthError({ message: "Something else" }).error, "auth");
assert.equal(mapChemistryAuthError({ message: "Something else" }).detail, "Something else");
assert.equal(mapChemistryAuthError({ message: "fetch failed" }).detail, "The classroom could not reach Supabase Auth.");

const copy = {
  authInvalid: "invalid",
  authExists: "exists",
  authConfirm: "confirm",
  authCredentials: "credentials",
  authWeak: "weak",
  authDisabled: "disabled",
  authRate: "rate",
  authFailed: "failed",
};

assert.equal(chemistryAuthMessage("credentials", "Invalid login credentials", copy), "credentials");
assert.equal(chemistryAuthMessage("auth", "Custom supabase reason", copy), "Custom supabase reason");
assert.equal(chemistryAuthMessage("auth", undefined, copy), "failed");
