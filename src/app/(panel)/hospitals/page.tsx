"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { Hospital } from "@/types";
import { HospitalMapPreview } from "@/components/ui/HospitalMapPreview";

const initialForm = {
  name: "",
  lat: "",
  lng: "",
  radius: "100",
};

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const parsedLat = useMemo(() => {
    const value = Number(form.lat);
    return Number.isFinite(value) ? value : null;
  }, [form.lat]);

  const parsedLng = useMemo(() => {
    const value = Number(form.lng);
    return Number.isFinite(value) ? value : null;
  }, [form.lng]);

  const parsedRadius = useMemo(() => {
    const value = Number(form.radius);
    return Number.isFinite(value) && value > 0 ? value : 100;
  }, [form.radius]);

  async function loadHospitals() {
    try {
      setLoading(true);
      const data = await api.getHospitals();
      setHospitals(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch hospitals");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHospitals();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      name: form.name,
      lat: Number(form.lat),
      lng: Number(form.lng),
      radius: Number(form.radius || 100),
    };

    try {
      if (editingId) {
        await api.editHospital(editingId, payload);
        setMessage("Hospital updated successfully.");
      } else {
        await api.createHospital(payload);
        setMessage("Hospital created successfully.");
      }

      setForm(initialForm);
      setEditingId(null);
      setDrawerOpen(false);
      await loadHospitals();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    }
  }

  function openCreateDrawer() {
    setEditingId(null);
    setForm(initialForm);
    setDrawerOpen(true);
    setError(null);
  }

  function startEdit(hospital: Hospital) {
    setEditingId(hospital.id);
    setForm({
      name: hospital.name,
      lat: String(hospital.lat),
      lng: String(hospital.lng),
      radius: String(hospital.radius),
    });
    setDrawerOpen(true);
    setError(null);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditingId(null);
    setForm(initialForm);
  }

  function onMapPick(lat: number, lng: number) {
    setForm((prev) => ({
      ...prev,
      lat: lat.toString(),
      lng: lng.toString(),
    }));
  }

  async function onDeleteHospital(hospital: Hospital) {
    const confirmed = window.confirm(
      `Delete hospital "${hospital.name}"? Assigned users will be unassigned and related attendance records removed.`,
    );
    if (!confirmed) {
      return;
    }

    try {
      await api.deleteHospital(hospital.id);
      setMessage("Hospital deleted successfully.");
      await loadHospitals();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-600">Loading hospitals...</p>;
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Hospitals</h3>
            <p className="text-sm text-slate-500">Create hospital geo-fences and manage locations.</p>
          </div>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Add Hospital
          </button>
        </div>

        {message && <p className="rounded-xl bg-emerald-50 p-2 text-sm text-emerald-700">{message}</p>}
        {error && <p className="rounded-xl bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Lat</th>
                <th className="px-4 py-3">Lng</th>
                <th className="px-4 py-3">Radius</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {hospitals.map((hospital) => (
                <tr key={hospital.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">{hospital.name}</td>
                  <td className="px-4 py-3 text-slate-600">{hospital.lat}</td>
                  <td className="px-4 py-3 text-slate-600">{hospital.lng}</td>
                  <td className="px-4 py-3 text-slate-600">{hospital.radius} m</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(hospital)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHospital(hospital)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">
                  {editingId ? "Edit Hospital" : "Add Hospital"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Click on map to pin location, or type latitude/longitude manually.
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <form className="space-y-3" onSubmit={onSubmit}>
              <input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Hospital name"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="any"
                  value={form.lat}
                  onChange={(e) => setForm((prev) => ({ ...prev, lat: e.target.value }))}
                  placeholder="Latitude"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
                <input
                  type="number"
                  step="any"
                  value={form.lng}
                  onChange={(e) => setForm((prev) => ({ ...prev, lng: e.target.value }))}
                  placeholder="Longitude"
                  required
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <input
                type="number"
                value={form.radius}
                onChange={(e) => setForm((prev) => ({ ...prev, radius: e.target.value }))}
                placeholder="Radius (meters)"
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />

              <div className="rounded-xl border border-slate-200 p-3">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Map Preview (No Google API)
                </p>
                <HospitalMapPreview
                  latitude={parsedLat}
                  longitude={parsedLng}
                  radiusMeters={parsedRadius}
                  onPickLocation={onMapPick}
                />
                <p className="mt-2 text-xs text-slate-500">
                  Pin by clicking map. Blue circle shows configured radius.
                </p>
                <p className="mt-1 text-xs font-medium text-sky-700">
                  Current radius preview: {Math.round(parsedRadius)} meters
                </p>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  {editingId ? "Update Hospital" : "Create Hospital"}
                </button>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
