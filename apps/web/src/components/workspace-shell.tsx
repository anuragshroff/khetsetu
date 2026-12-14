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
      <div className="flex min-h-screen">
        <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-border bg-surface p-4">
          <Link href={ws.home} className="mb-8 flex items-center gap-3 px-2 pt-2">
            <Image src="/logo-mark.svg" alt="" width={36} height={36} />
            <div>
              <p className="font-heading text-h3 leading-none">{ws.brand}</p>
              <p className="mt-1 text-caption text-muted">{ws.title}</p>
            </div>
          </Link>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
            {ws.nav.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href, ws.home) ? "page" : undefined}
                className={cn("flex h-11 items-center gap-3 rounded-m px-3 text-body-sm", isActive(pathname, href, ws.home) ? "bg-primary-subtle text-primary" : "text-fg hover:bg-neutral-subtle")}
              >
                <Icon size={20} strokeWidth={1.5} />
                {label}
              </Link>
            ))}
            {others.map((o) => (
              <Link key={o.key} href={workspaces[o.key].home} className="mt-2 flex h-9 items-center rounded-m px-3 text-caption text-muted hover:bg-neutral-subtle">
                Switch to {workspaces[o.key].title.toLowerCase()}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 rounded-l border border-border bg-surface-raised p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning-subtle text-body-sm text-on-warning-subtle">{card?.initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-body-sm">{card?.name ?? <span className="inline-block h-3 w-24 animate-pulse rounded-s bg-neutral-subtle" />}</p>
              <p className="truncate text-caption text-muted">{card?.meta ?? "\u00a0"}</p>
            </div>
            <button type="button" onClick={signOut} className="rounded-m p-2 text-muted hover:bg-neutral-subtle hover:text-fg" aria-label="Sign out" title="Sign out">
              <LogOut size={18} strokeWidth={1.5} />
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-10 py-9">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 border-b border-border bg-surface-raised">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-8 px-8">
          <Link href={ws.home} className="flex items-center gap-2.5">
            <Image src="/logo-mark.svg" alt="" width={30} height={30} />
            <span className="font-heading text-body-lg">{ws.brand}</span>
          </Link>
          <nav className="flex flex-1 items-center gap-1">
            {ws.nav.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(pathname, href, ws.home) ? "page" : undefined}
                className={cn("rounded-m px-3 py-2 text-body-sm", isActive(pathname, href, ws.home) ? "bg-primary-subtle text-primary" : "text-fg hover:bg-neutral-subtle")}
              >
                {label}
              </Link>
            ))}
            {others.map((o) => (
              <Link key={o.key} href={workspaces[o.key].home} className="rounded-m px-3 py-2 text-caption text-muted hover:bg-neutral-subtle">
                {workspaces[o.key].title}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-body-sm">{card?.name ?? <span className="inline-block h-3 w-24 animate-pulse rounded-s bg-neutral-subtle" />}</p>
              <p className="text-caption text-muted">{card?.meta ?? "\u00a0"}</p>
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-warning-subtle text-body-sm text-on-warning-subtle">{card?.initials}</span>
            <button type="button" onClick={signOut} className="rounded-m p-2 text-muted hover:bg-neutral-subtle hover:text-fg" aria-label="Sign out" title="Sign out">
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
