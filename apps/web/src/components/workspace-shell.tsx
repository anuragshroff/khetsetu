"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { signOut, useKs } from "@/lib/api";
import { cn } from "@/lib/format";
import type { Me, WorkspaceKey } from "@/lib/types";
import { workspaces } from "@/lib/workspaces";
import { Button, Card } from "./ui";

export function useMe() {
  return useKs<Me>("auth/me", { staleTime: 5 * 60_000 });
}

function isActive(pathname: string, href: string, home: string) {
  return href === home ? pathname === home : pathname === href || pathname.startsWith(`${href}/`);
}

/** Wraps a portal: checks the session can open this workspace, then renders the design's sidebar (buyer) or top nav (FPO, logistics, ops). */
export function WorkspaceShell({ workspace, children }: { workspace: WorkspaceKey; children: ReactNode }) {
  const ws = workspaces[workspace];
  const pathname = usePathname();
  const me = useMe();

  if (me.isError) {
    return (
      <Centered>
        <p className="font-heading text-h3">We couldn&apos;t open your workspace</p>
        <p className="text-body-sm text-muted">{me.error.message}</p>
        <Button onClick={() => me.refetch()}>Try again</Button>
      </Centered>
    );
  }

  // Render the chrome and page straight away (instant navigation); only the account card waits for /auth/me.
  const card = me.data?.workspaces.find((w) => w.key === workspace) ?? null;
  if (me.data && !card) {
    const other = me.data.workspaces[0];
    return (
      <Centered>
        <p className="font-heading text-h3">This account can&apos;t open the {ws.title.toLowerCase()}</p>
        <p className="text-body-sm text-muted">You are signed in as {me.data.email ?? me.data.name}.</p>
        <div className="flex gap-3">
          {other ? <Link href={workspaces[other.key].home}><Button>Go to {workspaces[other.key].title.toLowerCase()}</Button></Link> : null}
          <Button variant="secondary" onClick={signOut}>Sign out</Button>
        </div>
      </Centered>
    );
  }

  const others = me.data?.workspaces.filter((w) => w.key !== workspace) ?? [];

  if (ws.layout === "sidebar") {
    return (
      <div className="flex min-h-screen bg-background">
        <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-[#1a3a27] bg-gradient-to-b from-[#0f291a] to-[#0a1d12] p-4 text-white">
          <Link href={ws.home} className="mb-8 flex items-center gap-3 px-2 pt-2">
            <Image src="/logo-mark.svg" alt="" width={36} height={36} />
            <div>
              <p className="font-heading text-h3 font-semibold leading-none text-white">{ws.brand}</p>
              <p className="mt-1 text-caption text-[#8da897]">{ws.title}</p>
            </div>
          </Link>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
            {ws.nav.map(({ href, label, icon: Icon }) => {
              const active = isActive(pathname, href, ws.home);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "sidebar-glass-tab group flex h-10 items-center gap-3 rounded-lg border px-3 text-body-sm",
                    active
                      ? "border-[#2a6241] bg-[#1b462d]/90 font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.18)] backdrop-blur-md hover:border-[#3b8459] hover:bg-[#1f5134]"
                      : "border-transparent text-[#bdd0c3] hover:border-white/15 hover:bg-white/10 hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_14px_rgba(0,0,0,0.22)] hover:backdrop-blur-md",
                  )}
                >
                  <Icon
                    size={18}
                    strokeWidth={1.6}
                    className={cn(
                      "shrink-0 transition-colors duration-200",
                      active ? "text-[#4ade80]" : "text-[#84a290] group-hover:text-[#6ee799]",
                    )}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
            {others.map((o) => (
              <Link
                key={o.key}
                href={workspaces[o.key].home}
                className="sidebar-glass-tab mt-2 flex h-9 items-center rounded-lg border border-transparent px-3 text-caption text-[#8da897] hover:border-white/15 hover:bg-white/10 hover:text-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:backdrop-blur-md"
              >
                Switch to {workspaces[o.key].title.toLowerCase()}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 rounded-xl border border-[#20452f] bg-[#12301f] p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#1c4b2e] text-body-sm font-medium text-[#6ee799]">{card?.initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body-sm font-medium text-white">{card?.name ?? <span className="inline-block h-3 w-24 animate-pulse rounded-s bg-white/15" />}</p>
              <p className="truncate text-caption text-[#8da897]">{card?.meta ?? "\u00a0"}</p>
            </div>
            <button type="button" onClick={signOut} className="rounded-lg p-2 text-[#8da897] transition-colors hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
              <LogOut size={18} strokeWidth={1.5} />
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-8 py-8 lg:px-10">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-[#1a3a27] bg-[#0f291a] text-white">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-8 px-8">
          <Link href={ws.home} className="flex items-center gap-2.5">
            <Image src="/logo-mark.svg" alt="" width={30} height={30} />
            <span className="font-heading text-body-lg font-semibold text-white">{ws.brand}</span>
          </Link>
          <nav className="flex flex-1 items-center gap-1">
            {ws.nav.map(({ href, label }) => {
              const active = isActive(pathname, href, ws.home);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-body-sm transition-colors",
                    active
                      ? "border-[#2a6241] bg-[#1b462d] font-medium text-white"
                      : "border-transparent text-[#bdd0c3] hover:bg-white/6 hover:text-white",
                  )}
                >
                  {label}
                </Link>
              );
            })}
            {others.map((o) => (
              <Link key={o.key} href={workspaces[o.key].home} className="rounded-lg px-3 py-2 text-caption text-[#8da897] transition-colors hover:bg-white/6 hover:text-white">
                {workspaces[o.key].title}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-body-sm font-medium text-white">{card?.name ?? <span className="inline-block h-3 w-24 animate-pulse rounded-s bg-white/15" />}</p>
              <p className="text-caption text-[#8da897]">{card?.meta ?? "\u00a0"}</p>
            </div>
            <span className="flex size-9 items-center justify-center rounded-lg bg-[#1c4b2e] text-body-sm font-medium text-[#6ee799]">{card?.initials}</span>
            <button type="button" onClick={signOut} className="rounded-lg p-2 text-[#8da897] transition-colors hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out">
              <LogOut size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] px-8 py-8">{children}</main>
    </div>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="flex max-w-md flex-col items-center gap-3 p-8 text-center">{children}</Card>
    </div>
  );
}
