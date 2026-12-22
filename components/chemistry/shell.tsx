"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { PublicAccount } from "@/lib/chemistry/types";
import { cn } from "cn";

const links = [
  ["materials", chemPaths.materials],
  ["lessons", chemPaths.lessons],
  ["practice", chemPaths.practice],
  ["tests", chemPaths.tests],
  ["final", chemPaths.final],
  ["results", chemPaths.results],
  ["banks", chemPaths.banks],
  ["teacher", chemPaths.teacher],
  ["account", chemPaths.account],
] as const;

export function ChemistryShell({ children }: { children: React.ReactNode }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const pathname = usePathname();
  const [account, setAccount] = useState<PublicAccount | null>(null);

  useEffect(() => {
    function loadAccount() {
      fetch("/api/chemistry/auth")
        .then((response) => response.json())
        .then((data) => setAccount(data.account ?? null))
        .catch(() => setAccount(null));
    }
    loadAccount();
    window.addEventListener("chemistry-auth-changed", loadAccount);
    return () => window.removeEventListener("chemistry-auth-changed", loadAccount);
  }, [pathname]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:py-12">
      <header>
        <p className="text-sm font-medium text-primary">{t.eyebrow}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              <Link href={chemPaths.home}>{t.title}</Link>
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{t.lead}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            {account ? `${account.name} · ${account.role === "teacher" ? t.roleTeacher : t.roleStudent}` : t.signInNeeded}
          </p>
        </div>
      </header>
      <nav className="flex flex-wrap gap-2 pb-1">
        {links.map(([key, href]) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-sm ring-1 ring-foreground/10",
              pathname === href || pathname.startsWith(`${href}/`) ? "bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {t[key]}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
