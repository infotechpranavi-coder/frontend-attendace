import type { AttendanceRecord, Hospital, LoginResponse, User } from "@/types";
import { apiClient } from "./axios";

type RawRecord = Record<string, unknown>;

function asRecord(input: unknown): RawRecord {
  if (input && typeof input === "object") {
    return input as RawRecord;
  }
  return {};
}

function mapUser(raw: unknown): User {
  const item = asRecord(raw);
  const hospital = asRecord(item.hospitalId);
  const hospitalId =
    (typeof item.hospitalId === "string" ? item.hospitalId : undefined) ||
    (hospital._id as string | undefined) ||
    (hospital.id as string | undefined) ||
    null;

  return {
    id: String(item.id || item._id || ""),
    name: String(item.name || ""),
    email: String(item.email || ""),
    role: item.role === "admin" ? "admin" : "employee",
    status: (item.status || "pending") as User["status"],
    hospitalId,
    createdAt: item.createdAt as string | undefined,
  };
}

function mapHospital(raw: unknown): Hospital {
  const item = asRecord(raw);
  return {
    id: String(item.id || item._id || ""),
    name: String(item.name || ""),
    lat: Number(item.lat || 0),
    lng: Number(item.lng || 0),
    radius: Number(item.radius || 100),
    createdAt: item.createdAt as string | undefined,
  };
}

function mapAttendance(raw: unknown): AttendanceRecord {
  const item = asRecord(raw);
  const userObj =
    item.userId && typeof item.userId === "object"
      ? asRecord(item.userId)
      : asRecord(item.user);
  const hospitalObj =
    item.hospitalId && typeof item.hospitalId === "object"
      ? asRecord(item.hospitalId)
      : asRecord(item.hospital);

  return {
    id: String(item.id || item._id || ""),
    userId: String((asRecord(item.userId)._id as string) || item.userId || ""),
    hospitalId: String((asRecord(item.hospitalId)._id as string) || item.hospitalId || ""),
    user:
      Object.keys(userObj).length > 0
        ? {
            name: userObj.name as string | undefined,
            email: userObj.email as string | undefined,
          }
        : undefined,
    hospital:
      Object.keys(hospitalObj).length > 0
        ? { name: hospitalObj.name as string | undefined }
        : undefined,
    photo: String(item.photo || ""),
    punchInPhoto: (item.punchInPhoto as string | undefined) || null,
    punchOutPhoto: (item.punchOutPhoto as string | undefined) || null,
    lat: Number(item.lat || item.latitude || 0),
    lng: Number(item.lng || item.longitude || 0),
    time: String(item.time || item.createdAt || new Date().toISOString()),
    punchInTime: (item.punchInTime as string | undefined) || null,
    punchOutTime: (item.punchOutTime as string | undefined) || null,
    type: (item.type || "check-in") as AttendanceRecord["type"],
    status: (item.status || "accepted") as AttendanceRecord["status"],
    reason: (item.reason as string | null | undefined) || null,
  };
}

export const api = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await apiClient.post("/auth/login", { email, password });
    return {
      token: String(data.token || ""),
      user: mapUser(data.user || {}),
      message: String(data.message || "Login successful"),
    };
  },

  async getUsers(): Promise<User[]> {
    const { data } = await apiClient.get("/users");

    const usersRaw = Array.isArray(data?.users)
      ? data.users
      : Array.isArray(data?.data)
        ? data.data
        : [];

    return usersRaw.map(mapUser);
  },

  async createUser(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<void> {
    await apiClient.post("/users", payload);
  },

  async approveUser(userId: string): Promise<void> {
    await apiClient.put(`/users/${userId}/approve`);
  },

  async rejectUser(userId: string): Promise<void> {
    await apiClient.put(`/users/${userId}/reject`);
  },

  async deleteUser(userId: string): Promise<void> {
    await apiClient.delete(`/users/${userId}`);
  },

  async getHospitals(): Promise<Hospital[]> {
    const { data } = await apiClient.get("/hospitals");
    const hospitalsRaw = Array.isArray(data?.hospitals)
      ? data.hospitals
      : Array.isArray(data?.data)
        ? data.data
        : [];

    return hospitalsRaw.map(mapHospital);
  },

  async createHospital(payload: {
    name: string;
    lat: number;
    lng: number;
    radius: number;
  }): Promise<void> {
    await apiClient.post("/hospitals", payload);
  },

  async editHospital(
    hospitalId: string,
    payload: Partial<{ name: string; lat: number; lng: number; radius: number }>,
  ): Promise<void> {
    try {
      await apiClient.put(`/hospitals/${hospitalId}`, payload);
    } catch {
      await apiClient.patch(`/hospitals/${hospitalId}`, payload);
    }
  },

  async deleteHospital(hospitalId: string): Promise<void> {
    try {
      await apiClient.delete(`/hospitals/${hospitalId}`);
    } catch (error) {
      const message = error instanceof Error ? error.message.toLowerCase() : "";
      if (message.includes("route not found") || message.includes("404")) {
        await apiClient.delete(`/hospitals/${hospitalId}/delete`);
        return;
      }
      throw error;
    }
  },

  async assignHospital(userId: string, hospitalId: string): Promise<void> {
    await apiClient.put(`/users/${userId}/assign-hospital`, { hospitalId });
  },

  async getAttendance(): Promise<AttendanceRecord[]> {
    const { data } = await apiClient.get("/attendance");

    const records = Array.isArray(data?.records)
      ? data.records
      : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
          ? data
          : [];

    return records.map(mapAttendance);
  },
};
