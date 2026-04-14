"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/users", label: "Users" },
  { href: "/hospitals", label: "Hospitals" },
  { href: "/attendance", label: "Attendance" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full border-r border-slate-200 bg-white lg:w-64">
      <div className="border-b border-slate-200 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">TMS Officer</p>
        <h1 className="mt-2 text-xl font-bold text-slate-900">Attendance Admin</h1>
      </div>
      <nav className="space-y-1 p-3">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={clsx(
              "block rounded-xl px-4 py-3 text-sm font-medium transition",
              pathname === link.href
                ? "bg-sky-600 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
