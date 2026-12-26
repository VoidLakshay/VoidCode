"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import ThemeToggle from "@/components/ThemeToggle";

const LINKS = [
  { href: "/problems", label: "Problems" },
  { href: "/submissions", label: "Submissions" },
];

export default function Navbar() {
  const pathname = usePathname();
  const home = pathname === "/"; // the page itself carries the name
  const { user, loading, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-ink/15 bg-paper">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-2 px-3 sm:gap-6 sm:px-4">
        {!home && (
          <Link href="/" className="shrink-0 font-semibold tracking-tight">
            VoidCode
          </Link>
        )}

        <nav className="flex items-center gap-1 text-sm">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-2 py-1.5 transition max-[429px]:px-1.5 sm:px-3 ${
                  active ? "bg-slate-800 text-ink" : "text-ink/60 hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3 text-sm">
          <ThemeToggle />
          {loading ? (
            <span className="h-7 w-24 animate-pulse rounded-md bg-slate-800" />
          ) : user ? (
            <>
              <span className="flex items-center gap-2 text-slate-300 max-[429px]:hidden">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-700 text-xs font-semibold uppercase">
                  {user.userName.charAt(0)}
                </span>
                <span className="hidden sm:inline">{user.userName}</span>
              </span>
              <button onClick={() => void logout()} className="btn-ghost px-3 py-1.5">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-ink/80 transition-colors hover:text-ink">
                Login
              </Link>
              <Link
                href="/register"
                className="btn-primary whitespace-nowrap px-3 py-1.5 max-[429px]:hidden"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
