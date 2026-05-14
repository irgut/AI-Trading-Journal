"use client";

import { useSupabase } from "@/components/supabase-provider";
import {
  BookOpenCheck,
  CirclePlus,
  LayoutDashboard,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/trades", label: "Trades", Icon: BookOpenCheck },
  { href: "/add-trade", label: "Add Trade", Icon: CirclePlus },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { supabase } = useSupabase();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="journal-shell">
      <aside className="journal-sidebar">
        <div className="journal-brand">
          AI <span className="text-accent">Trading</span> Journal
        </div>
        <nav className="journal-nav-links" aria-label="Primary">
          {links.map(({ href, label, Icon }) => {
            const active =
              pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`journal-nav-link${active ? " journal-nav-link--active" : ""}`}
              >
                <Icon size={18} aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="journal-sidebar-footer">
          <button
            type="button"
            className="btn btn-danger-ghost"
            style={{ width: "100%" }}
            onClick={handleSignOut}
          >
            <LogOut size={18} aria-hidden />
            Sign out
          </button>
        </div>
      </aside>

      <main className="journal-main">
        <header className="journal-topbar">
          <span className="journal-mobile-brand">
            AI <span className="text-accent">Journal</span>
          </span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleSignOut}
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        </header>
        {children}
      </main>

      <nav className="journal-bottom-nav" aria-label="Mobile primary">
        {links.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`journal-bottom-link${active ? " journal-bottom-link--active" : ""}`}
            >
              <Icon size={22} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
