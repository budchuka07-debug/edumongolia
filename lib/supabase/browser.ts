"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabasePublicConfig } from "./env";

export function supabaseBrowser() {
  const config = supabasePublicConfig();
  if (!config) return null;
  return createBrowserClient(config.url, config.anonKey);
}
