import { clsx } from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

const NAV = [
  { href: "/", label: "ホーム" },
  { href: "/chat", label: "フルページ" },
  { href: "/workspace", label: "サイドバー" },
  { href: "/notes", label: "エクストリームノート" },
] as const;

export function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="grid size-6 grid-cols-2 gap-0.5 rounded-md bg-ink p-1" aria-hidden>
        <span className="rounded-[2px] bg-bg" />
        <span className="rounded-[2px] bg-bg/40" />
        <span className="rounded-[2px] bg-bg/40" />
        <span className="rounded-[2px] bg-bg" />
      </span>
      <span className="text-sm font-bold tracking-tight">
        GenUI <span className="font-normal text-ink-3">Finance Sandbox</span>
      </span>
    </Link>
  );
}

export function AppHeader({ active, right }: { active: (typeof NAV)[number]["href"]; right?: ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4">
      <div className="flex items-center gap-6">
        <Brand />
        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                "rounded-md px-2.5 py-1 text-[13px]",
                active === n.href ? "bg-surface-2 font-medium text-ink" : "text-ink-3 hover:text-ink",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-2">{right}</div>
    </header>
  );
}
