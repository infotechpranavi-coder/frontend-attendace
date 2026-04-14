"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { getToken } from "@/lib/storage";

const titleByPath: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/users": "User Management",
  "/hospitals": "Hospital Management",
  "/attendance": "Attendance Monitoring",
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const token = useSyncExternalStore(
    (callback) => {
      if (typeof window === "undefined") {
        return () => {};
      }
      window.addEventListener("storage", callback);
      return () => window.removeEventListener("storage", callback);
    },
    () => getToken(),
    () => null,
  );

  useEffect(() => {
    if (!token) {
      router.replace("/login");
    }
  }, [router, token]);

  const title = useMemo(() => titleByPath[pathname] ?? "Admin Panel", [pathname]);

  if (!token) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-600">Loading secure dashboard...</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <TopBar title={title} />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
