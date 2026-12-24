"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const LINKS = [
  { href: "/problems", label: "Problems" },
  { href: "/submissions", label: "Submissions" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-800 bg-[#090d12]/90 backdrop-blur">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-emerald-500 font-mono text-sm font-bold text-slate-950">
            V
          </span>
          VoidCode
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-1.5 transition ${
                  active ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {loading ? (
            <span className="h-7 w-24 animate-pulse rounded-md bg-slate-800" />
          ) : user ? (
            <>
              <span className="flex items-center gap-2 text-slate-300">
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
              <Link href="/login" className="text-slate-300 hover:text-white">
                Login
              </Link>
              <Link href="/register" className="btn-primary px-3 py-1.5">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
