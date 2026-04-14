"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import type { Hospital, User } from "@/types";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  async function loadData() {
    try {
      setLoading(true);
      const [fetchedUsers, fetchedHospitals] = await Promise.all([
        api.getUsers(),
        api.getHospitals(),
      ]);
      setUsers(fetchedUsers);
      setHospitals(fetchedHospitals);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function onApprove(userId: string) {
    try {
      await api.approveUser(userId);
      setMessage("User approved successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
    }
  }

  async function onReject(userId: string) {
    try {
      await api.rejectUser(userId);
      setMessage("User rejected successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reject action failed");
    }
  }

  async function onAssign(userId: string, hospitalId: string) {
    if (!hospitalId) {
      return;
    }

    try {
      await api.assignHospital(userId, hospitalId);
      setMessage("Hospital assigned successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assign failed");
    }
  }

  async function onDeleteUser(user: User) {
    const confirmed = window.confirm(`Delete user "${user.name}"? This will also remove attendance logs.`);
    if (!confirmed) {
      return;
    }

    try {
      await api.deleteUser(user.id);
      setMessage("User deleted successfully.");
      if (selectedUser?.id === user.id) {
        setSelectedUser(null);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function onCreateUser() {
    if (!createForm.name || !createForm.email || !createForm.password) {
      setError("Name, email and password are required.");
      return;
    }

    try {
      setIsCreating(true);
      await api.createUser({
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
      });
      setMessage("User created successfully.");
      setError(null);
      setShowCreateModal(false);
      setCreateForm({ name: "", email: "", password: "" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create user failed");
    } finally {
      setIsCreating(false);
    }
  }

  function getHospitalName(user: User): string {
    if (!user.hospitalId) {
      return "Not assigned";
    }
    const hospital = hospitals.find((item) => item.id === user.hospitalId);
    return hospital?.name || "Assigned";
  }

  if (loading) {
    return <p className="text-sm text-slate-600">Loading users...</p>;
  }

  return (
    <div className="space-y-4">
      {message && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Create User
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-left text-slate-600">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assign Hospital</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-900">{user.name}</td>
                <td className="px-4 py-3 text-slate-600">{user.email}</td>
                <td className="px-4 py-3">
                  <Badge
                    label={user.status}
                    tone={
                      user.status === "approved"
                        ? "success"
                        : user.status === "pending"
                          ? "warning"
                          : "danger"
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <select
                    defaultValue={user.hospitalId || ""}
                    onChange={(e) => onAssign(user.id, e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1"
                  >
                    <option value="">Select hospital</option>
                    {hospitals.map((hospital) => (
                      <option key={hospital.id} value={hospital.id}>
                        {hospital.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="space-x-2 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onApprove(user.id)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onReject(user.id)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700"
                  >
                    Reject
                  </button>
                  {user.status === "approved" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedUser(user)}
                        className="rounded-lg bg-sky-600 px-3 py-1.5 text-white hover:bg-sky-700"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteUser(user)}
                        className="rounded-lg bg-slate-800 px-3 py-1.5 text-white hover:bg-slate-900"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">User Details</h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p><span className="font-semibold text-slate-700">Name:</span> {selectedUser.name}</p>
              <p><span className="font-semibold text-slate-700">Email:</span> {selectedUser.email}</p>
              <p><span className="font-semibold text-slate-700">Status:</span> {selectedUser.status}</p>
              <p><span className="font-semibold text-slate-700">Hospital:</span> {getHospitalName(selectedUser)}</p>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Create Employee</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="mb-1 block text-slate-600">Name</span>
                <input
                  value={createForm.name}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Enter full name"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-slate-600">Email</span>
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Enter email"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-slate-600">Password</span>
                <input
                  type="password"
                  value={createForm.password}
                  onChange={(e) => setCreateForm((prev) => ({ ...prev, password: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Enter password"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onCreateUser}
                disabled={isCreating}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                {isCreating ? "Creating..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
