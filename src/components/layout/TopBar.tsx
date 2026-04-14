"use client";

import { useRouter } from "next/navigation";
import { clearSession, getStoredUser } from "@/lib/storage";

export function TopBar({ title }: { title: string }) {
  const router = useRouter();
  const user = getStoredUser();

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">Manage attendance operations in real time</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
          {user?.name || "Admin"}
        </div>
        <button
          type="button"
          onClick={() => {
            clearSession();
            router.replace("/login");
          }}
          className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
