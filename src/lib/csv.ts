import type { AttendanceRecord } from "@/types";

export function exportAttendanceCsv(records: AttendanceRecord[]): void {
  const headers = [
    "Employee",
    "Hospital",
    "Punch In Time",
    "Punch Out Time",
    "Type",
    "Status",
    "Latitude",
    "Longitude",
    "Photo",
  ];

  const rows = records.map((record) => [
    record.user?.name || "Unknown",
    record.hospital?.name || "Unknown",
    record.punchInTime
      ? new Date(record.punchInTime).toLocaleString()
      : record.type === "check-in"
        ? new Date(record.time).toLocaleString()
        : "-",
    record.punchOutTime
      ? new Date(record.punchOutTime).toLocaleString()
      : record.type === "check-out"
        ? new Date(record.time).toLocaleString()
        : "-",
    record.type,
    record.status,
    String(record.lat),
    String(record.lng),
    record.photo,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `attendance-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
