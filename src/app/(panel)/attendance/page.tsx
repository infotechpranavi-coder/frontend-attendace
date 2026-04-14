"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AttendanceRecord, Hospital } from "@/types";

interface AggregatedAttendanceRow {
  id: string;
  userId: string;
  dateKey: string;
  employeeName: string;
  hospitalId: string;
  hospitalName: string;
  punchInTime: string | null;
  punchInPhoto: string | null;
  punchOutTime: string | null;
  punchOutPhoto: string | null;
  lat: number;
  lng: number;
  status: "accepted" | "rejected";
  latestEventTime: string;
}

type QuickRangeFilter = "all" | "today" | "week" | "month";

function getLocalDateKey(input: string): string {
  const date = new Date(input);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hospitalFilter, setHospitalFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [quickRange, setQuickRange] = useState<QuickRangeFilter>("all");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [attendanceData, hospitalData] = await Promise.all([
          api.getAttendance(),
          api.getHospitals(),
        ]);
        setRecords(attendanceData);
        setHospitals(hospitalData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load attendance");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const mergedRows = useMemo(() => {
    const map = new Map<string, AggregatedAttendanceRow>();

    for (const record of records) {
      const dateKey = getLocalDateKey(record.time);
      const key = `${record.userId}-${dateKey}`;
      const recordTime = new Date(record.time).toISOString();

      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          id: key,
          userId: record.userId,
          dateKey,
          employeeName: record.user?.name || "Unknown",
          hospitalId: record.hospitalId,
          hospitalName: record.hospital?.name || "Unknown",
          punchInTime:
            record.punchInTime || (record.type === "check-in" ? record.time : null),
          punchInPhoto:
            record.punchInPhoto || (record.type === "check-in" ? record.photo : null),
          punchOutTime:
            record.punchOutTime || (record.type === "check-out" ? record.time : null),
          punchOutPhoto:
            record.punchOutPhoto || (record.type === "check-out" ? record.photo : null),
          lat: record.lat,
          lng: record.lng,
          status: record.status,
          latestEventTime: recordTime,
        });
        continue;
      }

      if (
        (record.punchInTime || record.type === "check-in") &&
        (!existing.punchInTime ||
          new Date(record.punchInTime || record.time).getTime() >
            new Date(existing.punchInTime).getTime())
      ) {
        existing.punchInTime = record.punchInTime || record.time;
        existing.punchInPhoto =
          record.punchInPhoto ||
          (record.type === "check-in" ? record.photo : existing.punchInPhoto);
      }

      if (
        (record.punchOutTime || record.type === "check-out") &&
        (!existing.punchOutTime ||
          new Date(record.punchOutTime || record.time).getTime() >
            new Date(existing.punchOutTime).getTime())
      ) {
        existing.punchOutTime = record.punchOutTime || record.time;
        existing.punchOutPhoto =
          record.punchOutPhoto ||
          (record.type === "check-out" ? record.photo : existing.punchOutPhoto);
      }

      if (new Date(recordTime).getTime() > new Date(existing.latestEventTime).getTime()) {
        existing.latestEventTime = recordTime;
        existing.lat = record.lat;
        existing.lng = record.lng;
        existing.hospitalId = record.hospitalId;
        existing.hospitalName = record.hospital?.name || existing.hospitalName;
      }

      if (record.status === "rejected") {
        existing.status = "rejected";
      }
    }

    return [...map.values()].sort(
      (a, b) => new Date(b.latestEventTime).getTime() - new Date(a.latestEventTime).getTime(),
    );
  }, [records]);

  const filtered = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - (startOfToday.getDay() + 6) % 7);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    return mergedRows.filter((row) => {
      const hospitalOk =
        hospitalFilter === "all" ||
        row.hospitalId === hospitalFilter;

      const rowDate = new Date(row.latestEventTime);
      const dateOk = dateFilter
        ? row.dateKey === dateFilter
        : quickRange === "all"
          ? true
          : quickRange === "today"
            ? rowDate >= startOfToday && rowDate <= endOfToday
            : quickRange === "week"
              ? rowDate >= startOfWeek && rowDate <= endOfWeek
              : rowDate >= startOfMonth && rowDate <= endOfMonth;

      return hospitalOk && dateOk;
    });
  }, [mergedRows, hospitalFilter, dateFilter, quickRange]);

  function exportMergedCsv() {
    const headers = [
      "Employee",
      "Hospital",
      "Date",
      "Punch In Time",
      "Punch In Photo",
      "Punch Out Time",
      "Punch Out Photo",
      "Status",
      "Latitude",
      "Longitude",
    ];

    const rows = filtered.map((row) => [
      row.employeeName,
      row.hospitalName,
      row.dateKey,
      row.punchInTime ? formatDate(row.punchInTime) : "-",
      row.punchInPhoto || "-",
      row.punchOutTime ? formatDate(row.punchOutTime) : "-",
      row.punchOutPhoto || "-",
      row.status,
      String(row.lat),
      String(row.lng),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `attendance-merged-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <p className="text-sm text-slate-600">Loading attendance...</p>;
  }

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex w-full flex-wrap gap-2">
          {[
            { key: "all", label: "All" },
            { key: "today", label: "Today" },
            { key: "week", label: "This Week" },
            { key: "month", label: "This Month" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setQuickRange(item.key as QuickRangeFilter);
                setDateFilter("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                quickRange === item.key
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Hospital</span>
          <select
            value={hospitalFilter}
            onChange={(e) => setHospitalFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="all">All hospitals</option>
            {hospitals.map((hospital) => (
              <option key={hospital.id} value={hospital.id}>
                {hospital.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Date</span>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setQuickRange("all");
            }}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <button
          type="button"
          onClick={exportMergedCsv}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Export CSV
        </button>
      </section>

      <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Hospital</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Punch In Time</th>
              <th className="px-4 py-3">Punch In Photo</th>
              <th className="px-4 py-3">Punch Out Time</th>
              <th className="px-4 py-3">Punch Out Photo</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id} className="border-t border-slate-100 align-top">
                <td className="px-4 py-3 font-medium text-slate-900">{row.employeeName}</td>
                <td className="px-4 py-3 text-slate-600">{row.hospitalName}</td>
                <td className="px-4 py-3 text-slate-600">{row.dateKey}</td>
                <td className="px-4 py-3 text-slate-600">
                  {row.punchInTime ? formatDate(row.punchInTime) : "-"}
                </td>
                <td className="px-4 py-3">
                  {row.punchInPhoto && row.punchInPhoto.startsWith("http") ? (
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(row.punchInPhoto)}
                      className="rounded-lg bg-sky-100 px-2.5 py-1 text-sky-700 hover:bg-sky-200"
                    >
                      Preview
                    </button>
                  ) : (
                    <span className="text-slate-400">N/A</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {row.punchOutTime ? formatDate(row.punchOutTime) : "-"}
                </td>
                <td className="px-4 py-3">
                  {row.punchOutPhoto && row.punchOutPhoto.startsWith("http") ? (
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(row.punchOutPhoto)}
                      className="rounded-lg bg-sky-100 px-2.5 py-1 text-sky-700 hover:bg-sky-200"
                    >
                      Preview
                    </button>
                  ) : (
                    <span className="text-slate-400">N/A</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {row.lat}, {row.lng}
                </td>
                <td className="px-4 py-3">
                  <Badge label={row.status} tone={row.status === "accepted" ? "success" : "danger"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {photoPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-6">
          <div className="relative w-full max-w-2xl rounded-2xl bg-white p-4">
            <button
              type="button"
              onClick={() => setPhotoPreview(null)}
              className="absolute right-3 top-3 rounded-md bg-slate-100 px-2 py-1 text-sm"
            >
              Close
            </button>
            <div className="relative mt-6 h-[70vh] w-full">
              <Image
                src={photoPreview}
                alt="Attendance preview"
                fill
                sizes="(max-width: 1024px) 100vw, 800px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
