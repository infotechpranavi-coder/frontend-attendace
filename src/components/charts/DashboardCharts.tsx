"use client";

import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
);

export function DashboardCharts({
  trendLabels,
  trendValues,
  present,
  absent,
}: {
  trendLabels: string[];
  trendValues: number[];
  present: number;
  absent: number;
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-2">
        <h3 className="text-base font-semibold text-slate-900">Attendance Trend</h3>
        <div className="mt-3 h-72">
          <Line
            data={{
              labels: trendLabels,
              datasets: [
                {
                  label: "Accepted Attendance",
                  data: trendValues,
                  borderColor: "#0284c7",
                  backgroundColor: "rgba(2,132,199,0.15)",
                  fill: true,
                  tension: 0.35,
                },
              ],
            }}
            options={{
              maintainAspectRatio: false,
              responsive: true,
              plugins: { legend: { display: true } },
            }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="text-base font-semibold text-slate-900">Today Split</h3>
        <div className="mt-3 h-72">
          <Doughnut
            data={{
              labels: ["Present", "Absent"],
              datasets: [
                {
                  data: [present, absent],
                  backgroundColor: ["#10b981", "#ef4444"],
                  borderWidth: 0,
                },
              ],
            }}
            options={{
              maintainAspectRatio: false,
              responsive: true,
              cutout: "68%",
              plugins: { legend: { position: "bottom" } },
            }}
          />
        </div>
      </div>
    </section>
  );
}
