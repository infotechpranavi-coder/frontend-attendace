"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardCharts } from "@/components/charts/DashboardCharts";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";
import type { AttendanceRecord, User } from "@/types";

export default function DashboardPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [fetchedUsers, fetchedAttendance] = await Promise.all([
          api.getUsers(),
          api.getAttendance(),
        ]);
        setUsers(fetchedUsers);
        setAttendance(fetchedAttendance);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const stats = useMemo(() => {
    const employees = users.filter((user) => user.role === "employee");
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayAccepted = attendance.filter((record) => {
      const ts = new Date(record.time).getTime();
      return record.status === "accepted" && ts >= todayStart.getTime();
    });

    const presentUsers = new Set(todayAccepted.map((record) => record.userId));
    const present = presentUsers.size;
    const totalEmployees = employees.length;
    const absent = Math.max(totalEmployees - present, 0);

    const trendMap = new Map<string, number>();
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      const key = day.toISOString().slice(0, 10);
      trendMap.set(key, 0);
    }

    for (const record of attendance) {
      if (record.status !== "accepted") {
        continue;
      }
      const key = new Date(record.time).toISOString().slice(0, 10);
      if (trendMap.has(key)) {
        trendMap.set(key, (trendMap.get(key) || 0) + 1);
      }
    }

    const trendLabels = [...trendMap.keys()].map((day) => day.slice(5));
    const trendValues = [...trendMap.values()];

    return {
      totalEmployees,
      present,
      absent,
      totalLogs: attendance.length,
      trendLabels,
      trendValues,
    };
  }, [attendance, users]);

  if (loading) {
    return <p className="text-sm text-slate-600">Loading dashboard...</p>;
  }

  if (error) {
    return <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Employees" value={stats.totalEmployees} accent="bg-sky-500" />
        <StatCard label="Present Today" value={stats.present} accent="bg-emerald-500" />
        <StatCard label="Absent Today" value={stats.absent} accent="bg-rose-500" />
        <StatCard label="Attendance Logs" value={stats.totalLogs} accent="bg-amber-500" />
      </section>

      <DashboardCharts
        trendLabels={stats.trendLabels}
        trendValues={stats.trendValues}
        present={stats.present}
        absent={stats.absent}
      />
    </div>
  );
}
