import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicConfig } from "@/lib/supabase/env";

function hasSupabaseAuthCookie(request: NextRequest) {
  return request.cookies.getAll().some((cookie) => cookie.name.includes("-auth-token"));
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = supabasePublicConfig();
  if (!config || !hasSupabaseAuthCookie(request)) return response;

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(items) {
        for (const item of items) request.cookies.set(item.name, item.value);
        response = NextResponse.next({ request });
        for (const item of items) response.cookies.set(item.name, item.value, item.options);
      },
    },
  });

  try {
    await supabase.auth.getUser();
  } catch {
    // Keep the request moving if Supabase Auth cannot be reached.
  }
  return response;
}

export const config = {
  matcher: [
    "/grade-6/cambridge-science/chemistry/:path*",
    "/api/chemistry/:path*",
    "/join/:path*",
    "/admin/:path*",
  ],
};
