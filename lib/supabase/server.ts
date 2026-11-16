import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublicConfig } from "./env";

export async function supabaseServer() {
  const config = supabasePublicConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll(items) {
        try {
          for (const item of items) jar.set(item.name, item.value, item.options);
        } catch {
          // Server Components cannot always write cookies. The route handler can.
        }
      },
    },
  });
}
